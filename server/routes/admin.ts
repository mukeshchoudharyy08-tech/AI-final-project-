import { Router } from 'express';
import { db, serializeProfile } from '../db/database.ts';
import { requireAdmin } from '../middleware/auth.ts';
import { emitToConversation } from '../realtime.ts';

export const adminRouter = Router();

adminRouter.use(requireAdmin);

adminRouter.get('/overview', (_req, res) => {
  const stats = {
    users: (db.prepare('SELECT COUNT(*) as c FROM profiles').get() as { c: number }).c,
    suspended_users: (db.prepare('SELECT COUNT(*) as c FROM profiles WHERE is_suspended = 1').get() as { c: number }).c,
    projects: (db.prepare('SELECT COUNT(*) as c FROM projects').get() as { c: number }).c,
    opportunities: (db.prepare('SELECT COUNT(*) as c FROM opportunities').get() as { c: number }).c,
    applications: (db.prepare('SELECT COUNT(*) as c FROM applications').get() as { c: number }).c,
    posts: (db.prepare('SELECT COUNT(*) as c FROM posts').get() as { c: number }).c,
    communities: (db.prepare('SELECT COUNT(*) as c FROM communities').get() as { c: number }).c,
    pending_reports: (db.prepare(`SELECT COUNT(*) as c FROM reports WHERE status = 'pending'`).get() as { c: number }).c,
    world_messages: (
      db
        .prepare(
          `SELECT COUNT(*) as c FROM messages m JOIN conversations c ON c.id = m.conversation_id WHERE c.type = 'world_room' AND m.is_deleted = 0`
        )
        .get() as { c: number }
    ).c,
  };

  const users = (
    db.prepare('SELECT * FROM profiles ORDER BY created_at DESC LIMIT 100').all() as Array<Record<string, unknown>>
  ).map((u) => serializeProfile(u, { is_self: true }));

  const projects = db
    .prepare(
      `SELECT p.*, o.username as owner_username, o.full_name as owner_full_name
       FROM projects p JOIN profiles o ON o.id = p.owner_id
       ORDER BY p.created_at DESC LIMIT 100`
    )
    .all();

  const reports = db
    .prepare(
      `SELECT r.*, p.username as reporter_username, p.full_name as reporter_full_name
       FROM reports r JOIN profiles p ON p.id = r.reporter_id
       ORDER BY CASE r.status WHEN 'pending' THEN 0 ELSE 1 END, r.created_at DESC LIMIT 100`
    )
    .all();

  const communities = db
    .prepare(
      `SELECT c.*, p.username as owner_username, p.full_name as owner_full_name
       FROM communities c JOIN profiles p ON p.id = c.owner_id
       ORDER BY c.created_at DESC`
    )
    .all();

  const worldMessages = db
    .prepare(
      `SELECT m.*, p.username as sender_username, p.full_name as sender_full_name, c.name as room_name
       FROM messages m
       JOIN conversations c ON c.id = m.conversation_id
       JOIN profiles p ON p.id = m.sender_id
       WHERE c.type = 'world_room'
       ORDER BY m.created_at DESC LIMIT 50`
    )
    .all();

  res.json({ stats, users, projects, reports, communities, world_messages: worldMessages });
});

adminRouter.patch('/users/:id/suspend', (req, res) => {
  const targetId = req.params.id;
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'You cannot suspend your own admin account.' });
    return;
  }
  const suspend = Boolean(req.body?.suspend);
  db.prepare(`UPDATE profiles SET is_suspended = ?, updated_at = datetime('now') WHERE id = ?`).run(suspend ? 1 : 0, targetId);
  if (suspend) {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(targetId);
  }
  res.json({ ok: true, is_suspended: suspend });
});

adminRouter.patch('/projects/:id/publish', (req, res) => {
  const publish = Boolean(req.body?.is_published);
  db.prepare(`UPDATE projects SET is_published = ?, updated_at = datetime('now') WHERE id = ?`).run(publish ? 1 : 0, req.params.id);
  res.json({ ok: true, is_published: publish });
});

adminRouter.delete('/projects/:id', (req, res) => {
  db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

adminRouter.delete('/communities/:id', (req, res) => {
  db.prepare('DELETE FROM communities WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

adminRouter.delete('/messages/:id', (req, res) => {
  const msg = db.prepare('SELECT conversation_id FROM messages WHERE id = ?').get(req.params.id) as { conversation_id: string } | undefined;
  db.prepare('UPDATE messages SET is_deleted = 1 WHERE id = ?').run(req.params.id);
  if (msg) {
    emitToConversation(msg.conversation_id, 'message:deleted', { message_id: req.params.id });
  }
  res.json({ ok: true });
});

adminRouter.patch('/reports/:id', (req, res) => {
  const status = String(req.body?.status || 'resolved');
  const valid = ['pending', 'reviewed', 'resolved', 'dismissed'];
  if (!valid.includes(status)) {
    res.status(400).json({ error: 'Invalid report status.' });
    return;
  }
  db.prepare(`UPDATE reports SET status = ?, reviewed_by = ?, updated_at = datetime('now') WHERE id = ?`).run(
    status,
    req.user!.id,
    req.params.id
  );
  res.json({ ok: true });
});
