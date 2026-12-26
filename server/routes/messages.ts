import { Router } from 'express';
import { db, parseJsonObject } from '../db/database.ts';
import { requireAuth } from '../middleware/auth.ts';
import { rateLimit } from '../middleware/rateLimit.ts';
import { newId } from '../utils/crypto.ts';
import { emitToConversation, getOnlineUserIds } from '../realtime.ts';
import { createNotification } from '../utils/notifications.ts';

export const messagesRouter = Router();

function hydrateMessage(row: Record<string, unknown>) {
  let replyTo = null;
  if (row.reply_to_id) {
    const parent = db
      .prepare(
        `SELECT m.id, m.content, p.full_name as sender_name
         FROM messages m JOIN profiles p ON p.id = m.sender_id WHERE m.id = ?`
      )
      .get(String(row.reply_to_id)) as { id: string; content: string; sender_name: string } | undefined;
    if (parent) replyTo = parent;
  }

  let sharedProject = null;
  if (row.shared_project_id) {
    const proj = db
      .prepare('SELECT id, title, tagline, category, stage FROM projects WHERE id = ?')
      .get(String(row.shared_project_id)) as Record<string, unknown> | undefined;
    if (proj) sharedProject = proj;
  }

  return {
    id: row.id,
    conversation_id: row.conversation_id,
    sender_id: row.sender_id,
    sender: {
      id: row.sender_id,
      username: row.sender_username,
      full_name: row.sender_full_name,
      avatar_url: row.sender_avatar_url || '',
      role: row.sender_role,
      is_demo: Boolean(row.sender_is_demo),
    },
    content: row.is_deleted ? '[Message removed by moderation]' : row.content,
    image_url: row.is_deleted ? '' : row.image_url || '',
    shared_project_id: row.shared_project_id || null,
    shared_project: sharedProject,
    reply_to_id: row.reply_to_id || null,
    reply_to: replyTo,
    reactions: parseJsonObject(row.reactions, {}),
    is_deleted: Boolean(row.is_deleted),
    created_at: row.created_at,
  };
}

messagesRouter.get('/conversations', requireAuth, (req, res) => {
  const userId = req.user!.id;
  const rows = db
    .prepare(
      `SELECT c.*, cm.last_read_at
       FROM conversations c
       LEFT JOIN conversation_members cm ON cm.conversation_id = c.id AND cm.user_id = ?
       WHERE c.type = 'world_room'
          OR cm.user_id = ?
       ORDER BY c.type = 'world_room' DESC, c.updated_at DESC`
    )
    .all(userId, userId) as Array<Record<string, unknown>>;

  const conversations = rows.map((c) => {
    const convId = String(c.id);
    const lastMsgRow = db
      .prepare(
        `SELECT m.*, p.username as sender_username, p.full_name as sender_full_name, p.avatar_url as sender_avatar_url, p.role as sender_role, p.is_demo as sender_is_demo
         FROM messages m
         JOIN profiles p ON p.id = m.sender_id
         WHERE m.conversation_id = ?
         ORDER BY m.created_at DESC LIMIT 1`
      )
      .get(convId) as Record<string, unknown> | undefined;

    let otherUser = undefined;
    if (c.type === 'direct') {
      const other = db
        .prepare(
          `SELECT p.id, p.username, p.full_name, p.avatar_url, p.headline, p.is_demo
           FROM conversation_members cm
           JOIN profiles p ON p.id = cm.user_id
           WHERE cm.conversation_id = ? AND cm.user_id != ? LIMIT 1`
        )
        .get(convId, userId) as Record<string, unknown> | undefined;
      if (other) {
        otherUser = {
          ...other,
          is_demo: Boolean(other.is_demo),
        };
      }
    }

    const unreadCount = c.last_read_at
      ? (
          db
            .prepare(
              `SELECT COUNT(*) as c FROM messages WHERE conversation_id = ? AND sender_id != ? AND created_at > ?`
            )
            .get(convId, userId, String(c.last_read_at)) as { c: number }
        ).c
      : 0;

    const membersCount = (
      db.prepare('SELECT COUNT(*) as c FROM conversation_members WHERE conversation_id = ?').get(convId) as { c: number }
    ).c;

    return {
      id: convId,
      type: c.type,
      name: c.type === 'direct' && otherUser ? String((otherUser as Record<string, unknown>).full_name) : c.name,
      slug: c.slug,
      description: c.description,
      project_id: c.project_id,
      other_user: otherUser,
      last_message: lastMsgRow ? hydrateMessage(lastMsgRow) : null,
      unread_count: unreadCount,
      members_count: membersCount,
      updated_at: lastMsgRow ? String(lastMsgRow.created_at) : String(c.updated_at),
    };
  });

  res.json({ conversations, online_user_ids: getOnlineUserIds() });
});

messagesRouter.post('/direct', requireAuth, (req, res) => {
  const targetUserId = String(req.body?.user_id || '');
  if (!targetUserId || targetUserId === req.user!.id) {
    res.status(400).json({ error: 'Valid recipient user_id is required.' });
    return;
  }

  const blocked = db
    .prepare('SELECT 1 FROM user_blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)')
    .get(req.user!.id, targetUserId, targetUserId, req.user!.id);
  if (blocked) {
    res.status(403).json({ error: 'Messaging is blocked between these accounts.' });
    return;
  }

  const target = db.prepare('SELECT id, full_name, who_can_message FROM profiles WHERE id = ? AND is_suspended = 0').get(targetUserId) as
    | { id: string; full_name: string; who_can_message: string }
    | undefined;
  if (!target) {
    res.status(404).json({ error: 'User not found.' });
    return;
  }

  if (target.who_can_message === 'none') {
    res.status(403).json({ error: 'This user has disabled incoming direct messages.' });
    return;
  }
  if (target.who_can_message === 'connections') {
    const conn = db
      .prepare(
        `SELECT 1 FROM connections WHERE status = 'accepted' AND ((requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?))`
      )
      .get(req.user!.id, targetUserId, targetUserId, req.user!.id);
    if (!conn) {
      res.status(403).json({ error: 'This user only accepts direct messages from accepted connections.' });
      return;
    }
  }

  const existing = db
    .prepare(
      `SELECT c.id FROM conversations c
       JOIN conversation_members m1 ON m1.conversation_id = c.id AND m1.user_id = ?
       JOIN conversation_members m2 ON m2.conversation_id = c.id AND m2.user_id = ?
       WHERE c.type = 'direct'
       LIMIT 1`
    )
    .get(req.user!.id, targetUserId) as { id: string } | undefined;

  if (existing) {
    res.json({ conversation_id: existing.id });
    return;
  }

  const convId = newId();
  db.prepare(`INSERT INTO conversations (id, type, name, created_by) VALUES (?, 'direct', '', ?)`).run(convId, req.user!.id);
  db.prepare(`INSERT INTO conversation_members (id, conversation_id, user_id, role) VALUES (?, ?, ?, 'member')`).run(
    newId(),
    convId,
    req.user!.id
  );
  db.prepare(`INSERT INTO conversation_members (id, conversation_id, user_id, role) VALUES (?, ?, ?, 'member')`).run(
    newId(),
    convId,
    targetUserId
  );

  res.status(201).json({ conversation_id: convId });
});

messagesRouter.get('/conversations/:id/messages', requireAuth, (req, res) => {
  const convId = req.params.id;
  const conv = db.prepare('SELECT * FROM conversations WHERE id = ?').get(convId) as Record<string, unknown> | undefined;
  if (!conv) {
    res.status(404).json({ error: 'Conversation not found.' });
    return;
  }

  if (conv.type !== 'world_room') {
    const member = db
      .prepare('SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?')
      .get(convId, req.user!.id);
    if (!member) {
      res.status(403).json({ error: 'You are not a member of this conversation.' });
      return;
    }
    db.prepare(`UPDATE conversation_members SET last_read_at = datetime('now') WHERE conversation_id = ? AND user_id = ?`).run(
      convId,
      req.user!.id
    );
  }

  const rows = db
    .prepare(
      `SELECT m.*,
        p.username as sender_username, p.full_name as sender_full_name, p.avatar_url as sender_avatar_url,
        p.role as sender_role, p.is_demo as sender_is_demo
       FROM messages m
       JOIN profiles p ON p.id = m.sender_id
       WHERE m.conversation_id = ?
         AND NOT EXISTS (
           SELECT 1 FROM user_blocks ub
           WHERE (ub.blocker_id = ? AND ub.blocked_id = m.sender_id)
              OR (ub.blocker_id = m.sender_id AND ub.blocked_id = ?)
         )
       ORDER BY m.created_at ASC
       LIMIT 200`
    )
    .all(convId, req.user!.id, req.user!.id) as Array<Record<string, unknown>>;

  res.json({ messages: rows.map(hydrateMessage) });
});

messagesRouter.post(
  '/conversations/:id/messages',
  requireAuth,
  rateLimit({ windowMs: 15_000, max: 12, keyPrefix: 'chat_msg', message: 'Slow down! Rate limit active for chat spam protection.' }),
  (req, res) => {
    const convId = req.params.id;
    const conv = db.prepare('SELECT * FROM conversations WHERE id = ?').get(convId) as Record<string, unknown> | undefined;
    if (!conv) {
      res.status(404).json({ error: 'Conversation not found.' });
      return;
    }

    if (conv.type !== 'world_room') {
      const member = db
        .prepare('SELECT 1 FROM conversation_members WHERE conversation_id = ? AND user_id = ?')
        .get(convId, req.user!.id);
      if (!member) {
        res.status(403).json({ error: 'You cannot post to this conversation.' });
        return;
      }
    }

    const { content, image_url = '', shared_project_id = null, reply_to_id = null } = req.body ?? {};
    const cleanContent = typeof content === 'string' ? content.trim() : '';
    if (!cleanContent && !image_url && !shared_project_id) {
      res.status(400).json({ error: 'Message content cannot be empty.' });
      return;
    }

    const id = newId();
    db.prepare(
      `INSERT INTO messages (id, conversation_id, sender_id, content, image_url, shared_project_id, reply_to_id)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    ).run(id, convId, req.user!.id, cleanContent || 'Shared an attachment', String(image_url || ''), shared_project_id || null, reply_to_id || null);

    db.prepare(`UPDATE conversations SET updated_at = datetime('now') WHERE id = ?`).run(convId);
    if (conv.type !== 'world_room') {
      db.prepare(`UPDATE conversation_members SET last_read_at = datetime('now') WHERE conversation_id = ? AND user_id = ?`).run(
        convId,
        req.user!.id
      );
    }

    const row = db
      .prepare(
        `SELECT m.*,
          p.username as sender_username, p.full_name as sender_full_name, p.avatar_url as sender_avatar_url,
          p.role as sender_role, p.is_demo as sender_is_demo
         FROM messages m
         JOIN profiles p ON p.id = m.sender_id
         WHERE m.id = ?`
      )
      .get(id) as Record<string, unknown>;

    const message = hydrateMessage(row);

    const members = db
      .prepare('SELECT user_id FROM conversation_members WHERE conversation_id = ?')
      .all(convId) as Array<{ user_id: string }>;
    const memberIds = members.map((m) => m.user_id);

    emitToConversation(convId, 'message:new', message, conv.type === 'world_room' ? undefined : memberIds);

    if (conv.type !== 'world_room') {
      for (const uid of memberIds) {
        if (uid !== req.user!.id) {
          createNotification({
            userId: uid,
            actorId: req.user!.id,
            type: 'message',
            title: conv.type === 'project_group' ? `New message in ${conv.name}` : `New message from ${req.user!.full_name}`,
            body: cleanContent.slice(0, 80) || 'Sent an attachment',
            link: `/messages?c=${convId}`,
          });
        }
      }
    }

    res.status(201).json({ message });
  }
);

messagesRouter.post('/:messageId/react', requireAuth, (req, res) => {
  const emoji = String(req.body?.emoji || '').trim();
  if (!emoji || emoji.length > 8) {
    res.status(400).json({ error: 'Valid emoji is required.' });
    return;
  }

  const row = db.prepare('SELECT id, conversation_id, reactions FROM messages WHERE id = ?').get(req.params.messageId) as
    | { id: string; conversation_id: string; reactions: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }

  const reactions = parseJsonObject<Record<string, string[]>>(row.reactions, {});
  const list = Array.isArray(reactions[emoji]) ? [...reactions[emoji]] : [];
  const idx = list.indexOf(req.user!.id);
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(req.user!.id);
  }
  if (list.length === 0) {
    delete reactions[emoji];
  } else {
    reactions[emoji] = list;
  }

  db.prepare('UPDATE messages SET reactions = ? WHERE id = ?').run(JSON.stringify(reactions), row.id);
  emitToConversation(row.conversation_id, 'message:reaction', { message_id: row.id, reactions });
  res.json({ reactions });
});

messagesRouter.delete('/:messageId', requireAuth, (req, res) => {
  const row = db.prepare('SELECT id, sender_id, conversation_id FROM messages WHERE id = ?').get(req.params.messageId) as
    | { id: string; sender_id: string; conversation_id: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Message not found.' });
    return;
  }
  if (row.sender_id !== req.user!.id && req.user!.role !== 'admin' && req.user!.role !== 'moderator') {
    res.status(403).json({ error: 'Unauthorized to delete this message.' });
    return;
  }
  db.prepare('UPDATE messages SET is_deleted = 1 WHERE id = ?').run(row.id);
  emitToConversation(row.conversation_id, 'message:deleted', { message_id: row.id });
  res.json({ ok: true });
});

messagesRouter.post('/conversations/:id/members', requireAuth, (req, res) => {
  const conv = db.prepare('SELECT * FROM conversations WHERE id = ? AND type = \'project_group\'').get(req.params.id) as
    | { id: string; created_by: string }
    | undefined;
  if (!conv) {
    res.status(404).json({ error: 'Project group chat not found.' });
    return;
  }
  if (conv.created_by !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the project owner can manage group membership.' });
    return;
  }
  const userId = String(req.body?.user_id || '');
  if (!userId) {
    res.status(400).json({ error: 'user_id is required.' });
    return;
  }
  const existing = db.prepare('SELECT id FROM conversation_members WHERE conversation_id = ? AND user_id = ?').get(conv.id, userId);
  if (!existing) {
    db.prepare(`INSERT INTO conversation_members (id, conversation_id, user_id, role) VALUES (?, ?, ?, 'member')`).run(
      newId(),
      conv.id,
      userId
    );
  }
  res.json({ ok: true });
});
