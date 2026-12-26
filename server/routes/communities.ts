import { Router } from 'express';
import { db } from '../db/database.ts';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';
import { newId } from '../utils/crypto.ts';

export const communitiesRouter = Router();

communitiesRouter.get('/', optionalAuth, (req, res) => {
  const { q = '', category = '' } = req.query as Record<string, string>;
  const viewerId = req.user?.id || null;

  let where = 'WHERE 1=1';
  const params: string[] = [];
  if (q.trim()) {
    const like = `%${q.trim().toLowerCase()}%`;
    where += ` AND (lower(c.name) LIKE ? OR lower(c.description) LIKE ? OR lower(c.category) LIKE ?)`;
    params.push(like, like, like);
  }
  if (category && category !== 'all') {
    where += ` AND lower(c.category) = ?`;
    params.push(category.toLowerCase());
  }

  const rows = db
    .prepare(
      `SELECT c.*, p.username as owner_username, p.full_name as owner_full_name, p.avatar_url as owner_avatar_url
       FROM communities c
       JOIN profiles p ON p.id = c.owner_id
       ${where}
       ORDER BY c.members_count DESC, c.created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  const communities = rows.map((r) => {
    const membership = viewerId
      ? (db.prepare('SELECT role FROM community_members WHERE community_id = ? AND user_id = ?').get(String(r.id), viewerId) as
          | { role: string }
          | undefined)
      : undefined;

    return {
      id: r.id,
      slug: r.slug,
      name: r.name,
      description: r.description,
      category: r.category,
      city: r.city || '',
      state: r.state || '',
      cover_url: r.cover_url || '',
      owner_id: r.owner_id,
      owner: {
        id: r.owner_id,
        username: r.owner_username,
        full_name: r.owner_full_name,
        avatar_url: r.owner_avatar_url || '',
      },
      members_count: Number(r.members_count || 1),
      is_member: Boolean(membership),
      member_role: membership?.role || null,
      is_demo: Boolean(r.is_demo),
      created_at: r.created_at,
    };
  });

  res.json({ communities });
});

communitiesRouter.post('/', requireAuth, (req, res) => {
  const { name, description, category = 'General', city = '', state = '', cover_url = '' } = req.body ?? {};
  if (typeof name !== 'string' || name.trim().length < 2) {
    res.status(400).json({ error: 'Community name must be at least 2 characters.' });
    return;
  }
  if (typeof description !== 'string' || description.trim().length < 10) {
    res.status(400).json({ error: 'Description must be at least 10 characters.' });
    return;
  }

  const slugBase = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const slug = `${slugBase}-${newId().slice(0, 4)}`;
  const id = newId();

  db.prepare(
    `INSERT INTO communities (id, slug, name, description, category, city, state, cover_url, owner_id, members_count, is_demo)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 0)`
  ).run(id, slug, name.trim(), description.trim(), String(category), String(city).trim(), String(state).trim(), String(cover_url), req.user!.id);

  db.prepare(`INSERT INTO community_members (id, community_id, user_id, role) VALUES (?, ?, ?, 'owner')`).run(
    newId(),
    id,
    req.user!.id
  );

  res.status(201).json({
    community: {
      id,
      slug,
      name: name.trim(),
      description: description.trim(),
      category,
      city,
      state,
      cover_url,
      owner_id: req.user!.id,
      members_count: 1,
      is_member: true,
      member_role: 'owner',
      is_demo: false,
      created_at: new Date().toISOString(),
    },
  });
});

communitiesRouter.post('/:id/toggle-membership', requireAuth, (req, res) => {
  const commId = req.params.id;
  const comm = db.prepare('SELECT id, owner_id, members_count FROM communities WHERE id = ?').get(commId) as
    | { id: string; owner_id: string; members_count: number }
    | undefined;
  if (!comm) {
    res.status(404).json({ error: 'Community not found.' });
    return;
  }

  const existing = db.prepare('SELECT id, role FROM community_members WHERE community_id = ? AND user_id = ?').get(commId, req.user!.id) as
    | { id: string; role: string }
    | undefined;

  if (existing) {
    if (comm.owner_id === req.user!.id) {
      res.status(400).json({ error: 'Community owner cannot leave without transferring ownership.' });
      return;
    }
    db.prepare('DELETE FROM community_members WHERE id = ?').run(existing.id);
    db.prepare('UPDATE communities SET members_count = MAX(1, members_count - 1) WHERE id = ?').run(commId);
    res.json({ is_member: false, members_count: Math.max(1, comm.members_count - 1) });
    return;
  }

  db.prepare(`INSERT INTO community_members (id, community_id, user_id, role) VALUES (?, ?, ?, 'member')`).run(
    newId(),
    commId,
    req.user!.id
  );
  db.prepare('UPDATE communities SET members_count = members_count + 1 WHERE id = ?').run(commId);
  res.json({ is_member: true, members_count: comm.members_count + 1 });
});

communitiesRouter.get('/:id/members', (req, res) => {
  const rows = db
    .prepare(
      `SELECT cm.role, cm.joined_at, p.id, p.username, p.full_name, p.avatar_url, p.headline, p.account_identity
       FROM community_members cm
       JOIN profiles p ON p.id = cm.user_id
       WHERE cm.community_id = ?
       ORDER BY CASE cm.role WHEN 'owner' THEN 0 WHEN 'moderator' THEN 1 ELSE 2 END, cm.joined_at ASC`
    )
    .all(req.params.id);
  res.json({ members: rows });
});
