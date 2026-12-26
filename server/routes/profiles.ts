import { Router } from 'express';
import { db, serializeProfile } from '../db/database.ts';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';
import { newId } from '../utils/crypto.ts';
import { createNotification } from '../utils/notifications.ts';

export const profilesRouter = Router();

profilesRouter.get('/', optionalAuth, (req, res) => {
  const { q = '', city = '', state = '', country = '', skill = '', identity = '', availability = '', limit = '30' } = req.query as Record<string, string>;
  const viewerId = req.user?.id || null;

  let sql = `SELECT * FROM profiles WHERE is_suspended = 0 AND (is_private_profile = 0 OR id = ?)`;
  const params: (string | number)[] = [viewerId || ''];

  if (q.trim()) {
    const like = `%${q.trim().toLowerCase()}%`;
    sql += ` AND (lower(full_name) LIKE ? OR lower(username) LIKE ? OR lower(headline) LIKE ? OR lower(skills) LIKE ? OR lower(bio) LIKE ?)`;
    params.push(like, like, like, like, like);
  }
  if (city.trim()) {
    sql += ` AND hide_location = 0 AND lower(city) LIKE ?`;
    params.push(`%${city.trim().toLowerCase()}%`);
  }
  if (state.trim()) {
    sql += ` AND hide_location = 0 AND lower(state) LIKE ?`;
    params.push(`%${state.trim().toLowerCase()}%`);
  }
  if (country.trim()) {
    sql += ` AND hide_location = 0 AND lower(country) LIKE ?`;
    params.push(`%${country.trim().toLowerCase()}%`);
  }
  if (skill.trim()) {
    sql += ` AND lower(skills) LIKE ?`;
    params.push(`%${skill.trim().toLowerCase()}%`);
  }
  if (identity.trim() && identity !== 'all') {
    sql += ` AND account_identity = ?`;
    params.push(identity);
  }
  if (availability.trim() && availability !== 'all') {
    sql += ` AND availability = ?`;
    params.push(availability);
  }

  sql += ` ORDER BY is_demo ASC, profile_views DESC LIMIT ?`;
  params.push(Math.min(Number(limit) || 30, 100));

  const rows = db.prepare(sql).all(...params) as Array<Record<string, unknown>>;

  const blockedSet = new Set<string>();
  if (viewerId) {
    const blocks = db
      .prepare('SELECT blocked_id, blocker_id FROM user_blocks WHERE blocker_id = ? OR blocked_id = ?')
      .all(viewerId, viewerId) as Array<{ blocked_id: string; blocker_id: string }>;
    for (const b of blocks) {
      blockedSet.add(b.blocked_id === viewerId ? b.blocker_id : b.blocked_id);
    }
  }

  const profiles = rows
    .filter((r) => !blockedSet.has(String(r.id)))
    .map((r) => {
      const id = String(r.id);
      const isFollowing = viewerId
        ? Boolean(db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(viewerId, id))
        : false;
      const followersCount = (db.prepare('SELECT COUNT(*) as c FROM follows WHERE following_id = ?').get(id) as { c: number }).c;
      const projectsCount = (db.prepare('SELECT COUNT(*) as c FROM projects WHERE owner_id = ? AND is_published = 1').get(id) as { c: number }).c;
      return serializeProfile(r, {
        is_self: viewerId === id,
        is_following: isFollowing,
        followers_count: followersCount,
        projects_count: projectsCount,
      });
    });

  res.json({ profiles });
});

profilesRouter.get('/connections/list', requireAuth, (req, res) => {
  const userId = req.user!.id;
  const rows = db
    .prepare(
      `SELECT c.*,
        r.id as req_id, r.username as req_username, r.full_name as req_full_name, r.avatar_url as req_avatar_url, r.headline as req_headline,
        v.id as rec_id, v.username as rec_username, v.full_name as rec_full_name, v.avatar_url as rec_avatar_url, v.headline as rec_headline
       FROM connections c
       JOIN profiles r ON r.id = c.requester_id
       JOIN profiles v ON v.id = c.receiver_id
       WHERE c.requester_id = ? OR c.receiver_id = ?
       ORDER BY c.updated_at DESC`
    )
    .all(userId, userId) as Array<Record<string, unknown>>;

  res.json({ connections: rows });
});

profilesRouter.get('/:idOrUsername', optionalAuth, (req, res) => {
  const key = req.params.idOrUsername;
  const row = db
    .prepare('SELECT * FROM profiles WHERE (id = ? OR lower(username) = ?) AND is_suspended = 0')
    .get(key, key.toLowerCase()) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Builder profile not found.' });
    return;
  }

  const targetId = String(row.id);
  const viewerId = req.user?.id || null;
  const isSelf = viewerId === targetId;

  if (viewerId && !isSelf) {
    const blocked = db
      .prepare('SELECT 1 FROM user_blocks WHERE (blocker_id = ? AND blocked_id = ?) OR (blocker_id = ? AND blocked_id = ?)')
      .get(viewerId, targetId, targetId, viewerId);
    if (blocked) {
      res.status(403).json({ error: 'This profile is unavailable.' });
      return;
    }
  }

  if (row.is_private_profile && !isSelf && req.user?.role !== 'admin') {
    res.json({
      profile: {
        id: row.id,
        username: row.username,
        full_name: row.full_name,
        avatar_url: row.avatar_url,
        account_identity: row.account_identity,
        headline: 'Private Profile',
        is_private_profile: true,
        is_demo: Boolean(row.is_demo),
      },
    });
    return;
  }

  if (!isSelf) {
    db.prepare('UPDATE profiles SET profile_views = profile_views + 1 WHERE id = ?').run(targetId);
  }

  const followersCount = (db.prepare('SELECT COUNT(*) as c FROM follows WHERE following_id = ?').get(targetId) as { c: number }).c;
  const followingCount = (db.prepare('SELECT COUNT(*) as c FROM follows WHERE follower_id = ?').get(targetId) as { c: number }).c;
  const projectsCount = (db.prepare('SELECT COUNT(*) as c FROM projects WHERE owner_id = ? AND is_published = 1').get(targetId) as { c: number }).c;

  let isFollowing = false;
  let connectionStatus: 'none' | 'pending_sent' | 'pending_received' | 'accepted' = 'none';
  if (viewerId && !isSelf) {
    isFollowing = Boolean(db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(viewerId, targetId));
    const conn = db
      .prepare('SELECT requester_id, receiver_id, status FROM connections WHERE (requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)')
      .get(viewerId, targetId, targetId, viewerId) as { requester_id: string; receiver_id: string; status: string } | undefined;
    if (conn) {
      if (conn.status === 'accepted') connectionStatus = 'accepted';
      else if (conn.status === 'pending') {
        connectionStatus = conn.requester_id === viewerId ? 'pending_sent' : 'pending_received';
      }
    }
  }

  res.json({
    profile: serializeProfile(row, {
      is_self: isSelf,
      followers_count: followersCount,
      following_count: followingCount,
      projects_count: projectsCount,
      is_following: isFollowing,
      connection_status: connectionStatus,
    }),
  });
});

profilesRouter.put('/me', requireAuth, (req, res) => {
  const b = req.body ?? {};
  const current = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.user!.id) as Record<string, string | number | null>;

  const nextUsername = b.username !== undefined ? String(b.username).trim().toLowerCase() : String(current.username);
  if (!/^[a-z0-9_]{3,30}$/.test(nextUsername)) {
    res.status(400).json({ error: 'Username must be 3-30 lowercase alphanumeric characters or underscores.' });
    return;
  }
  if (nextUsername !== current.username) {
    const taken = db.prepare('SELECT id FROM profiles WHERE username = ? AND id != ?').get(nextUsername, req.user!.id);
    if (taken) {
      res.status(409).json({ error: 'Username is already taken.' });
      return;
    }
  }

  db.prepare(
    `UPDATE profiles SET
      username = ?,
      full_name = ?,
      avatar_url = ?,
      banner_url = ?,
      account_identity = ?,
      headline = ?,
      bio = ?,
      city = ?,
      state = ?,
      country = ?,
      education = ?,
      profession = ?,
      experience = ?,
      education_history = ?,
      skills = ?,
      interests = ?,
      achievements = ?,
      certifications = ?,
      github_url = ?,
      linkedin_url = ?,
      portfolio_url = ?,
      resume_url = ?,
      availability = ?,
      onboarding_completed = ?,
      is_private_profile = ?,
      who_can_message = ?,
      who_can_view_projects = ?,
      hide_location = ?,
      email_notifications = ?,
      in_app_notifications = ?,
      message_notifications = ?,
      theme_preference = ?,
      updated_at = datetime('now')
    WHERE id = ?`
  ).run(
    nextUsername,
    b.full_name !== undefined ? String(b.full_name).trim() : current.full_name,
    b.avatar_url !== undefined ? String(b.avatar_url) : current.avatar_url,
    b.banner_url !== undefined ? String(b.banner_url) : current.banner_url,
    b.account_identity !== undefined ? String(b.account_identity) : current.account_identity,
    b.headline !== undefined ? String(b.headline) : current.headline,
    b.bio !== undefined ? String(b.bio) : current.bio,
    b.city !== undefined ? String(b.city).trim() : current.city,
    b.state !== undefined ? String(b.state).trim() : current.state,
    b.country !== undefined ? String(b.country).trim() : current.country,
    b.education !== undefined ? String(b.education) : current.education,
    b.profession !== undefined ? String(b.profession) : current.profession,
    b.experience !== undefined ? JSON.stringify(b.experience) : current.experience,
    b.education_history !== undefined ? JSON.stringify(b.education_history) : current.education_history,
    b.skills !== undefined ? JSON.stringify(b.skills) : current.skills,
    b.interests !== undefined ? JSON.stringify(b.interests) : current.interests,
    b.achievements !== undefined ? JSON.stringify(b.achievements) : current.achievements,
    b.certifications !== undefined ? JSON.stringify(b.certifications) : current.certifications,
    b.github_url !== undefined ? String(b.github_url) : current.github_url,
    b.linkedin_url !== undefined ? String(b.linkedin_url) : current.linkedin_url,
    b.portfolio_url !== undefined ? String(b.portfolio_url) : current.portfolio_url,
    b.resume_url !== undefined ? String(b.resume_url) : current.resume_url,
    b.availability !== undefined ? String(b.availability) : current.availability,
    b.onboarding_completed !== undefined ? (b.onboarding_completed ? 1 : 0) : current.onboarding_completed,
    b.is_private_profile !== undefined ? (b.is_private_profile ? 1 : 0) : current.is_private_profile,
    b.who_can_message !== undefined ? String(b.who_can_message) : current.who_can_message,
    b.who_can_view_projects !== undefined ? String(b.who_can_view_projects) : current.who_can_view_projects,
    b.hide_location !== undefined ? (b.hide_location ? 1 : 0) : current.hide_location,
    b.email_notifications !== undefined ? (b.email_notifications ? 1 : 0) : current.email_notifications,
    b.in_app_notifications !== undefined ? (b.in_app_notifications ? 1 : 0) : current.in_app_notifications,
    b.message_notifications !== undefined ? (b.message_notifications ? 1 : 0) : current.message_notifications,
    b.theme_preference !== undefined ? String(b.theme_preference) : current.theme_preference,
    req.user!.id
  );

  const updated = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
  res.json({ profile: serializeProfile(updated, { is_self: true }) });
});

profilesRouter.post('/:id/follow', requireAuth, (req, res) => {
  const targetId = req.params.id;
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'You cannot follow yourself.' });
    return;
  }
  const existing = db
    .prepare('SELECT id FROM follows WHERE follower_id = ? AND following_id = ?')
    .get(req.user!.id, targetId) as { id: string } | undefined;

  if (existing) {
    db.prepare('DELETE FROM follows WHERE id = ?').run(existing.id);
    res.json({ following: false });
    return;
  }

  db.prepare('INSERT INTO follows (id, follower_id, following_id) VALUES (?, ?, ?)').run(newId(), req.user!.id, targetId);
  createNotification({
    userId: targetId,
    actorId: req.user!.id,
    type: 'follow',
    title: 'New follower',
    body: `${req.user!.full_name} started following your builder updates.`,
    link: `/profile/${req.user!.username}`,
  });
  res.json({ following: true });
});

profilesRouter.post('/:id/connect', requireAuth, (req, res) => {
  const targetId = req.params.id;
  if (targetId === req.user!.id) {
    res.status(400).json({ error: 'You cannot connect with yourself.' });
    return;
  }

  const existing = db
    .prepare(
      'SELECT * FROM connections WHERE (requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)'
    )
    .get(req.user!.id, targetId, targetId, req.user!.id) as
    | { id: string; requester_id: string; receiver_id: string; status: string }
    | undefined;

  if (existing) {
    if (existing.status === 'pending' && existing.receiver_id === req.user!.id) {
      db.prepare(`UPDATE connections SET status = 'accepted', updated_at = datetime('now') WHERE id = ?`).run(existing.id);
      createNotification({
        userId: existing.requester_id,
        actorId: req.user!.id,
        type: 'connection_accepted',
        title: 'Connection accepted',
        body: `${req.user!.full_name} accepted your connection request.`,
        link: `/profile/${req.user!.username}`,
      });
      res.json({ status: 'accepted' });
      return;
    }
    db.prepare('DELETE FROM connections WHERE id = ?').run(existing.id);
    res.json({ status: 'none' });
    return;
  }

  db.prepare(`INSERT INTO connections (id, requester_id, receiver_id, status) VALUES (?, ?, ?, 'pending')`).run(
    newId(),
    req.user!.id,
    targetId
  );
  createNotification({
    userId: targetId,
    actorId: req.user!.id,
    type: 'connection_request',
    title: 'New connection request',
    body: `${req.user!.full_name} wants to connect with you on BUILDNEST.`,
    link: `/profile/${req.user!.username}`,
  });
  res.json({ status: 'pending_sent' });
});
