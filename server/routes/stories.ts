import { Router } from 'express';
import { db, parseJsonObject } from '../db/database.ts';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';
import { newId } from '../utils/crypto.ts';
import { createNotification } from '../utils/notifications.ts';

export const storiesRouter = Router();

storiesRouter.get('/', optionalAuth, (req, res) => {
  const viewerId = req.user?.id || null;
  const rows = db
    .prepare(
      `SELECT s.*,
        p.username as author_username, p.full_name as author_full_name, p.avatar_url as author_avatar_url,
        p.headline as author_headline, p.is_demo as author_is_demo,
        pr.title as project_title
       FROM stories s
       JOIN profiles p ON p.id = s.author_id
       LEFT JOIN projects pr ON pr.id = s.project_id
       WHERE p.is_suspended = 0
         AND (s.expires_at > datetime('now') OR s.is_demo = 1)
       ORDER BY s.created_at DESC`
    )
    .all() as Array<Record<string, unknown>>;

  const filtered = rows.filter((r) => {
    if (!viewerId) return true;
    const blocked = db
      .prepare('SELECT 1 FROM user_blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)')
      .get(viewerId, String(r.author_id), String(r.author_id), viewerId);
    return !blocked;
  });

  res.json({
    stories: filtered.map((r) => ({
      id: r.id,
      author_id: r.author_id,
      author: {
        id: r.author_id,
        username: r.author_username,
        full_name: r.author_full_name,
        avatar_url: r.author_avatar_url || '',
        headline: r.author_headline || '',
        is_demo: Boolean(r.author_is_demo),
      },
      project_id: r.project_id || null,
      project_title: r.project_title || null,
      media_type: r.media_type,
      media_url: r.media_url,
      caption: r.caption || '',
      reactions: parseJsonObject(r.reactions, {}),
      is_demo: Boolean(r.is_demo),
      expires_at: r.expires_at,
      created_at: r.created_at,
    })),
  });
});

storiesRouter.post('/', requireAuth, (req, res) => {
  const { media_url, media_type = 'image', caption = '', project_id = null } = req.body ?? {};
  if (typeof media_url !== 'string' || !media_url.trim()) {
    res.status(400).json({ error: 'Story image or video is required.' });
    return;
  }

  const id = newId();
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT INTO stories (id, author_id, project_id, media_type, media_url, caption, reactions, is_demo, expires_at)
     VALUES (?, ?, ?, ?, ?, ?, '{}', 0, ?)`
  ).run(id, req.user!.id, project_id || null, media_type === 'video' ? 'video' : 'image', media_url.trim(), String(caption || '').trim(), expiresAt);

  const row = db
    .prepare(
      `SELECT s.*,
        p.username as author_username, p.full_name as author_full_name, p.avatar_url as author_avatar_url,
        p.headline as author_headline, p.is_demo as author_is_demo,
        pr.title as project_title
       FROM stories s
       JOIN profiles p ON p.id = s.author_id
       LEFT JOIN projects pr ON pr.id = s.project_id
       WHERE s.id = ?`
    )
    .get(id) as Record<string, unknown>;

  res.status(201).json({
    story: {
      id: row.id,
      author_id: row.author_id,
      author: {
        id: row.author_id,
        username: row.author_username,
        full_name: row.author_full_name,
        avatar_url: row.author_avatar_url || '',
        headline: row.author_headline || '',
        is_demo: Boolean(row.author_is_demo),
      },
      project_id: row.project_id || null,
      project_title: row.project_title || null,
      media_type: row.media_type,
      media_url: row.media_url,
      caption: row.caption || '',
      reactions: {},
      is_demo: false,
      expires_at: row.expires_at,
      created_at: row.created_at,
    },
  });
});

storiesRouter.post('/:id/like', requireAuth, (req, res) => {
  const row = db.prepare('SELECT id, author_id, reactions FROM stories WHERE id = ?').get(req.params.id) as
    | { id: string; author_id: string; reactions: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Story not found.' });
    return;
  }

  const reactions = parseJsonObject<Record<string, string[]>>(row.reactions, {});
  const list = Array.isArray(reactions['❤️']) ? [...reactions['❤️']] : [];
  const idx = list.indexOf(req.user!.id);
  let liked = false;
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(req.user!.id);
    liked = true;
  }
  if (list.length === 0) delete reactions['❤️'];
  else reactions['❤️'] = list;

  db.prepare('UPDATE stories SET reactions = ? WHERE id = ?').run(JSON.stringify(reactions), row.id);

  if (liked) {
    createNotification({
      userId: row.author_id,
      actorId: req.user!.id,
      type: 'like',
      title: 'Story liked',
      body: `${req.user!.full_name} liked your story.`,
      link: '/feed',
    });
  }

  res.json({ liked, likes_count: list.length, reactions });
});

storiesRouter.post('/:id/react', requireAuth, (req, res) => {
  const emoji = String(req.body?.emoji || '').trim();
  if (!emoji || emoji.length > 8) {
    res.status(400).json({ error: 'Valid emoji required.' });
    return;
  }
  const row = db.prepare('SELECT id, author_id, reactions FROM stories WHERE id = ?').get(req.params.id) as
    | { id: string; author_id: string; reactions: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Story not found.' });
    return;
  }

  const reactions = parseJsonObject<Record<string, string[]>>(row.reactions, {});
  const list = Array.isArray(reactions[emoji]) ? [...reactions[emoji]] : [];
  const idx = list.indexOf(req.user!.id);
  let added = false;
  if (idx >= 0) {
    list.splice(idx, 1);
  } else {
    list.push(req.user!.id);
    added = true;
  }
  if (list.length === 0) delete reactions[emoji];
  else reactions[emoji] = list;

  db.prepare('UPDATE stories SET reactions = ? WHERE id = ?').run(JSON.stringify(reactions), row.id);

  if (added) {
    createNotification({
      userId: row.author_id,
      actorId: req.user!.id,
      type: 'like',
      title: 'Story reaction',
      body: `${req.user!.full_name} reacted ${emoji} to your story.`,
      link: '/feed',
    });
  }

  res.json({ reactions, added });
});

storiesRouter.delete('/:id', requireAuth, (req, res) => {
  const row = db.prepare('SELECT id, author_id FROM stories WHERE id = ?').get(req.params.id) as
    | { id: string; author_id: string }
    | undefined;
  if (!row) {
    res.status(404).json({ error: 'Story not found.' });
    return;
  }
  if (row.author_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized.' });
    return;
  }
  db.prepare('DELETE FROM stories WHERE id = ?').run(row.id);
  res.json({ ok: true });
});
