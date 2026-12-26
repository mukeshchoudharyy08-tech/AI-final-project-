import { Router } from 'express';
import { db } from '../db/database.ts';
import { requireAuth } from '../middleware/auth.ts';

export const notificationsRouter = Router();

notificationsRouter.get('/', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT n.*, a.username as actor_username, a.full_name as actor_full_name, a.avatar_url as actor_avatar_url
       FROM notifications n
       LEFT JOIN profiles a ON a.id = n.actor_id
       WHERE n.user_id = ?
       ORDER BY n.created_at DESC
       LIMIT 60`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  const unreadCount = (
    db.prepare('SELECT COUNT(*) as c FROM notifications WHERE user_id = ? AND is_read = 0').get(req.user!.id) as { c: number }
  ).c;

  res.json({
    unread_count: unreadCount,
    notifications: rows.map((r) => ({
      id: r.id,
      user_id: r.user_id,
      actor_id: r.actor_id,
      actor: r.actor_id
        ? {
            id: r.actor_id,
            username: r.actor_username,
            full_name: r.actor_full_name,
            avatar_url: r.actor_avatar_url || '',
          }
        : null,
      type: r.type,
      title: r.title,
      body: r.body,
      link: r.link,
      is_read: Boolean(r.is_read),
      created_at: r.created_at,
    })),
  });
});

notificationsRouter.patch('/:id/read', requireAuth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.id);
  res.json({ ok: true });
});

notificationsRouter.post('/mark-all-read', requireAuth, (req, res) => {
  db.prepare('UPDATE notifications SET is_read = 1 WHERE user_id = ?').run(req.user!.id);
  res.json({ ok: true });
});
