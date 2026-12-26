import { Router } from 'express';
import { db, serializeProfile } from '../db/database.ts';
import { requireAuth } from '../middleware/auth.ts';
import { rateLimit } from '../middleware/rateLimit.ts';
import { newId } from '../utils/crypto.ts';

export const safetyRouter = Router();

safetyRouter.get('/blocks', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT p.* FROM user_blocks ub
       JOIN profiles p ON p.id = ub.blocked_id
       WHERE ub.blocker_id = ?
       ORDER BY ub.created_at DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  res.json({ blocked_users: rows.map((r) => serializeProfile(r)) });
});

safetyRouter.post('/block/:userId', requireAuth, (req, res) => {
  const targetId = req.params.userId;
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'You cannot block yourself.' });
    return;
  }

  const existing = db
    .prepare('SELECT id FROM user_blocks WHERE blocker_id = ? AND blocked_id = ?')
    .get(req.user!.id, targetId) as { id: string } | undefined;

  if (existing) {
    db.prepare('DELETE FROM user_blocks WHERE id = ?').run(existing.id);
    res.json({ blocked: false });
    return;
  }

  db.prepare('INSERT INTO user_blocks (id, blocker_id, blocked_id) VALUES (?, ?, ?)').run(newId(), req.user!.id, targetId);
  db.prepare('DELETE FROM follows WHERE (follower_id = ? AND following_id = ?) OR (follower_id = ? AND following_id = ?)').run(
    req.user!.id,
    targetId,
    targetId,
    req.user!.id
  );
  res.json({ blocked: true });
});

safetyRouter.post(
  '/report',
  requireAuth,
  rateLimit({ windowMs: 60_000, max: 10, keyPrefix: 'report' }),
  (req, res) => {
    const { target_type, target_id, reason, details = '' } = req.body ?? {};
    const validTypes = ['user', 'post', 'project', 'message', 'community'];
    if (!validTypes.includes(String(target_type)) || !target_id || typeof reason !== 'string' || !reason.trim()) {
      res.status(400).json({ error: 'Report target type, target ID, and reason are required.' });
      return;
    }

    const id = newId();
    db.prepare(
      `INSERT INTO reports (id, reporter_id, target_type, target_id, reason, details, status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`
    ).run(id, req.user!.id, String(target_type), String(target_id), reason.trim(), String(details || '').trim());

    res.status(201).json({ ok: true, id });
  }
);
