import { Router } from 'express';
import { db, parseJsonArray } from '../db/database.ts';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';
import { newId } from '../utils/crypto.ts';

export const projectsRouter = Router();

function hydrateProject(row: Record<string, unknown>, viewerId: string | null) {
  const projectId = String(row.id);
  const openPositionsCount = (
    db.prepare(`SELECT COUNT(*) as c FROM opportunities WHERE project_id = ? AND status = 'open'`).get(projectId) as { c: number }
  ).c;
  const isSaved = viewerId
    ? Boolean(db.prepare('SELECT 1 FROM bookmarks WHERE user_id = ? AND project_id = ?').get(viewerId, projectId))
    : false;
  const isLiked = viewerId
    ? Boolean(db.prepare('SELECT 1 FROM likes WHERE user_id = ? AND project_id = ?').get(viewerId, projectId))
    : false;

  return {
    id: projectId,
    owner_id: row.owner_id,
    owner: {
      id: row.owner_id,
      username: row.owner_username,
      full_name: row.owner_full_name,
      avatar_url: row.owner_avatar_url || '',
      headline: row.owner_headline || '',
      city: row.owner_hide_location && row.owner_id !== viewerId ? '' : row.owner_city || '',
      state: row.owner_hide_location && row.owner_id !== viewerId ? '' : row.owner_state || '',
      account_identity: row.owner_identity,
      is_demo: Boolean(row.owner_is_demo),
    },
    title: row.title,
    tagline: row.tagline || '',
    description: row.description,
    problem_statement: row.problem_statement || '',
    proposed_solution: row.proposed_solution || '',
    category: row.category,
    stage: row.stage,
    logo_url: row.logo_url || '',
    cover_url: row.cover_url || '',
    demo_video_url: row.demo_video_url || '',
    tech_stack: parseJsonArray(row.tech_stack),
    required_skills: parseJsonArray(row.required_skills),
    github_url: row.github_url || '',
    website_url: row.website_url || '',
    city: row.city || '',
    state: row.state || '',
    country: row.country || '',
    work_mode: row.work_mode,
    team_size: Number(row.team_size || 1),
    collaboration_type: row.collaboration_type || '',
    hiring_requirements: row.hiring_requirements || '',
    is_published: Boolean(row.is_published),
    views_count: Number(row.views_count || 0),
    likes_count: Number(row.likes_count || 0),
    saves_count: Number(row.saves_count || 0),
    is_demo: Boolean(row.is_demo),
    created_at: row.created_at,
    updated_at: row.updated_at,
    open_positions_count: openPositionsCount,
    is_saved: isSaved,
    is_liked: isLiked,
  };
}

projectsRouter.get('/', optionalAuth, (req, res) => {
  const {
    q = '',
    city = '',
    state = '',
    country = '',
    category = '',
    stage = '',
    skill = '',
    work_mode = '',
    sort = 'recent',
    owner_id = '',
    saved = '',
    include_unpublished = '',
    limit = '30',
  } = req.query as Record<string, string>;

  const viewerId = req.user?.id || null;
  let where = `WHERE o.is_suspended = 0`;
  const params: (string | number)[] = [];

  if (include_unpublished === '1' && viewerId && owner_id === viewerId) {
    where += ` AND p.owner_id = ?`;
    params.push(viewerId);
  } else if (req.user?.role === 'admin' && include_unpublished === '1') {
    // admin can view all
  } else {
    where += ` AND (p.is_published = 1 OR p.owner_id = ?)`;
    params.push(viewerId || '');
  }

  // Respect owner's who_can_view_projects privacy setting
  where += ` AND (
    o.who_can_view_projects = 'everyone'
    OR p.owner_id = ?
    OR (
      o.who_can_view_projects = 'connections'
      AND EXISTS (
        SELECT 1 FROM connections c
        WHERE c.status = 'accepted'
        AND ((c.requester_id = p.owner_id AND c.receiver_id = ?) OR (c.receiver_id = p.owner_id AND c.requester_id = ?))
      )
    )
  )`;
  params.push(viewerId || '', viewerId || '', viewerId || '');

  if (owner_id) {
    where += ` AND p.owner_id = ?`;
    params.push(owner_id);
  }
  if (saved === '1' && viewerId) {
    where += ` AND EXISTS (SELECT 1 FROM bookmarks b WHERE b.user_id = ? AND b.project_id = p.id)`;
    params.push(viewerId);
  }
  if (q.trim()) {
    const like = `%${q.trim().toLowerCase()}%`;
    where += ` AND (lower(p.title) LIKE ? OR lower(p.tagline) LIKE ? OR lower(p.description) LIKE ? OR lower(p.tech_stack) LIKE ? OR lower(p.required_skills) LIKE ?)`;
    params.push(like, like, like, like, like);
  }
  if (city.trim()) {
    where += ` AND lower(p.city) LIKE ?`;
    params.push(`%${city.trim().toLowerCase()}%`);
  }
  if (state.trim()) {
    where += ` AND lower(p.state) LIKE ?`;
    params.push(`%${state.trim().toLowerCase()}%`);
  }
  if (country.trim()) {
    where += ` AND lower(p.country) LIKE ?`;
    params.push(`%${country.trim().toLowerCase()}%`);
  }
  if (category && category !== 'all') {
    where += ` AND p.category = ?`;
    params.push(category);
  }
  if (stage && stage !== 'all') {
    where += ` AND p.stage = ?`;
    params.push(stage);
  }
  if (work_mode && work_mode !== 'all') {
    where += ` AND p.work_mode = ?`;
    params.push(work_mode);
  }
  if (skill.trim()) {
    const sLike = `%${skill.trim().toLowerCase()}%`;
    where += ` AND (lower(p.required_skills) LIKE ? OR lower(p.tech_stack) LIKE ?)`;
    params.push(sLike, sLike);
  }

  const orderBy =
    sort === 'popular'
      ? `ORDER BY (p.likes_count * 2 + p.saves_count * 3 + p.views_count / 10) DESC, p.created_at DESC`
      : `ORDER BY p.created_at DESC`;

  const rows = db
    .prepare(
      `SELECT p.*,
        o.username as owner_username, o.full_name as owner_full_name, o.avatar_url as owner_avatar_url,
        o.headline as owner_headline, o.city as owner_city, o.state as owner_state,
        o.account_identity as owner_identity, o.is_demo as owner_is_demo, o.hide_location as owner_hide_location
       FROM projects p
       JOIN profiles o ON o.id = p.owner_id
       ${where}
       ${orderBy}
       LIMIT ?`
    )
    .all(...params, Math.min(Number(limit) || 30, 100)) as Array<Record<string, unknown>>;

  res.json({ projects: rows.map((r) => hydrateProject(r, viewerId)) });
});

projectsRouter.get('/:id', optionalAuth, (req, res) => {
  const viewerId = req.user?.id || null;
  const row = db
    .prepare(
      `SELECT p.*,
        o.username as owner_username, o.full_name as owner_full_name, o.avatar_url as owner_avatar_url,
        o.headline as owner_headline, o.city as owner_city, o.state as owner_state,
        o.account_identity as owner_identity, o.is_demo as owner_is_demo, o.hide_location as owner_hide_location
       FROM projects p
       JOIN profiles o ON o.id = p.owner_id
       WHERE p.id = ?`
    )
    .get(req.params.id) as Record<string, unknown> | undefined;

  if (!row) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  if (!row.is_published && row.owner_id !== viewerId && req.user?.role !== 'admin') {
    res.status(404).json({ error: 'This project is currently unpublished.' });
    return;
  }

  if (row.owner_id !== viewerId) {
    db.prepare('UPDATE projects SET views_count = views_count + 1 WHERE id = ?').run(req.params.id);
  }

  const members = db
    .prepare(
      `SELECT pm.*, pr.username, pr.full_name, pr.avatar_url, pr.headline, pr.account_identity
       FROM project_members pm
       JOIN profiles pr ON pr.id = pm.user_id
       WHERE pm.project_id = ?`
    )
    .all(req.params.id) as Array<Record<string, unknown>>;

  const opportunities = db
    .prepare(`SELECT * FROM opportunities WHERE project_id = ? ORDER BY created_at DESC`)
    .all(req.params.id) as Array<Record<string, unknown>>;

  const projectConv = db
    .prepare(`SELECT id FROM conversations WHERE project_id = ? AND type = 'project_group'`)
    .get(req.params.id) as { id: string } | undefined;

  res.json({
    project: {
      ...hydrateProject(row, viewerId),
      group_chat_id: projectConv?.id || null,
      members: members.map((m) => ({
        id: m.id,
        project_id: m.project_id,
        user_id: m.user_id,
        role: m.role,
        is_admin: Boolean(m.is_admin),
        profile: {
          id: m.user_id,
          username: m.username,
          full_name: m.full_name,
          avatar_url: m.avatar_url || '',
          headline: m.headline || '',
          account_identity: m.account_identity,
        },
      })),
      opportunities: opportunities.map((o) => ({
        ...o,
        required_skills: parseJsonArray(o.required_skills),
        is_demo: Boolean(o.is_demo),
        has_applied: viewerId
          ? Boolean(db.prepare('SELECT 1 FROM applications WHERE opportunity_id = ? AND applicant_id = ?').get(String(o.id), viewerId))
          : false,
      })),
    },
  });
});

projectsRouter.post('/', requireAuth, (req, res) => {
  const b = req.body ?? {};
  if (typeof b.title !== 'string' || b.title.trim().length < 2) {
    res.status(400).json({ error: 'Project title must be at least 2 characters.' });
    return;
  }
  if (typeof b.description !== 'string' || b.description.trim().length < 10) {
    res.status(400).json({ error: 'Please provide a detailed description (at least 10 characters).' });
    return;
  }

  const id = newId();
  db.prepare(
    `INSERT INTO projects (
      id, owner_id, title, tagline, description, problem_statement, proposed_solution,
      category, stage, logo_url, cover_url, demo_video_url, tech_stack, required_skills,
      github_url, website_url, city, state, country, work_mode, team_size,
      collaboration_type, hiring_requirements, is_published, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
  ).run(
    id,
    req.user!.id,
    b.title.trim(),
    String(b.tagline || '').trim(),
    b.description.trim(),
    String(b.problem_statement || '').trim(),
    String(b.proposed_solution || '').trim(),
    String(b.category || 'startup'),
    String(b.stage || 'idea'),
    String(b.logo_url || ''),
    String(b.cover_url || ''),
    String(b.demo_video_url || ''),
    JSON.stringify(Array.isArray(b.tech_stack) ? b.tech_stack : []),
    JSON.stringify(Array.isArray(b.required_skills) ? b.required_skills : []),
    String(b.github_url || ''),
    String(b.website_url || ''),
    String(b.city || '').trim(),
    String(b.state || '').trim(),
    String(b.country || 'India').trim(),
    String(b.work_mode || 'remote'),
    Math.max(1, Number(b.team_size) || 1),
    String(b.collaboration_type || 'Co-building'),
    String(b.hiring_requirements || ''),
    b.is_published === false ? 0 : 1
  );

  db.prepare(`INSERT INTO project_members (id, project_id, user_id, role, is_admin) VALUES (?, ?, ?, 'Founder & Owner', 1)`).run(
    newId(),
    id,
    req.user!.id
  );

  // Create project team chat room automatically
  const convId = newId();
  db.prepare(
    `INSERT INTO conversations (id, type, name, description, project_id, created_by)
     VALUES (?, 'project_group', ?, ?, ?, ?)`
  ).run(convId, `${b.title.trim()} Team Room`, `Team chat for ${b.title.trim()}`, id, req.user!.id);
  db.prepare(`INSERT INTO conversation_members (id, conversation_id, user_id, role) VALUES (?, ?, ?, 'owner')`).run(
    newId(),
    convId,
    req.user!.id
  );

  const created = db
    .prepare(
      `SELECT p.*,
        o.username as owner_username, o.full_name as owner_full_name, o.avatar_url as owner_avatar_url,
        o.headline as owner_headline, o.city as owner_city, o.state as owner_state,
        o.account_identity as owner_identity, o.is_demo as owner_is_demo, o.hide_location as owner_hide_location
       FROM projects p
       JOIN profiles o ON o.id = p.owner_id
       WHERE p.id = ?`
    )
    .get(id) as Record<string, unknown>;

  res.status(201).json({ project: hydrateProject(created, req.user!.id) });
});

projectsRouter.put('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM projects WHERE id = ?').get(req.params.id) as Record<string, string | number | null> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  if (existing.owner_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the project owner can edit this project.' });
    return;
  }

  const b = req.body ?? {};
  db.prepare(
    `UPDATE projects SET
      title = ?, tagline = ?, description = ?, problem_statement = ?, proposed_solution = ?,
      category = ?, stage = ?, logo_url = ?, cover_url = ?, demo_video_url = ?,
      tech_stack = ?, required_skills = ?, github_url = ?, website_url = ?,
      city = ?, state = ?, country = ?, work_mode = ?, team_size = ?,
      collaboration_type = ?, hiring_requirements = ?, is_published = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.tagline !== undefined ? String(b.tagline).trim() : existing.tagline,
    b.description !== undefined ? String(b.description).trim() : existing.description,
    b.problem_statement !== undefined ? String(b.problem_statement).trim() : existing.problem_statement,
    b.proposed_solution !== undefined ? String(b.proposed_solution).trim() : existing.proposed_solution,
    b.category !== undefined ? String(b.category) : existing.category,
    b.stage !== undefined ? String(b.stage) : existing.stage,
    b.logo_url !== undefined ? String(b.logo_url) : existing.logo_url,
    b.cover_url !== undefined ? String(b.cover_url) : existing.cover_url,
    b.demo_video_url !== undefined ? String(b.demo_video_url) : existing.demo_video_url,
    b.tech_stack !== undefined ? JSON.stringify(b.tech_stack) : existing.tech_stack,
    b.required_skills !== undefined ? JSON.stringify(b.required_skills) : existing.required_skills,
    b.github_url !== undefined ? String(b.github_url) : existing.github_url,
    b.website_url !== undefined ? String(b.website_url) : existing.website_url,
    b.city !== undefined ? String(b.city).trim() : existing.city,
    b.state !== undefined ? String(b.state).trim() : existing.state,
    b.country !== undefined ? String(b.country).trim() : existing.country,
    b.work_mode !== undefined ? String(b.work_mode) : existing.work_mode,
    b.team_size !== undefined ? Math.max(1, Number(b.team_size) || 1) : existing.team_size,
    b.collaboration_type !== undefined ? String(b.collaboration_type) : existing.collaboration_type,
    b.hiring_requirements !== undefined ? String(b.hiring_requirements) : existing.hiring_requirements,
    b.is_published !== undefined ? (b.is_published ? 1 : 0) : existing.is_published,
    req.params.id
  );

  const updated = db
    .prepare(
      `SELECT p.*,
        o.username as owner_username, o.full_name as owner_full_name, o.avatar_url as owner_avatar_url,
        o.headline as owner_headline, o.city as owner_city, o.state as owner_state,
        o.account_identity as owner_identity, o.is_demo as owner_is_demo, o.hide_location as owner_hide_location
       FROM projects p
       JOIN profiles o ON o.id = p.owner_id
       WHERE p.id = ?`
    )
    .get(req.params.id) as Record<string, unknown>;

  res.json({ project: hydrateProject(updated, req.user!.id) });
});

projectsRouter.delete('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT id, owner_id FROM projects WHERE id = ?').get(req.params.id) as
    | { id: string; owner_id: string }
    | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }
  if (existing.owner_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the project owner can delete this project.' });
    return;
  }
  db.prepare('DELETE FROM projects WHERE id = ?').run(existing.id);
  res.json({ ok: true });
});

projectsRouter.post('/:id/save', requireAuth, (req, res) => {
  const projectId = req.params.id;
  const project = db.prepare('SELECT id, saves_count FROM projects WHERE id = ?').get(projectId) as
    | { id: string; saves_count: number }
    | undefined;
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM bookmarks WHERE user_id = ? AND project_id = ?').get(req.user!.id, projectId) as
    | { id: string }
    | undefined;
  if (existing) {
    db.prepare('DELETE FROM bookmarks WHERE id = ?').run(existing.id);
    db.prepare('UPDATE projects SET saves_count = MAX(0, saves_count - 1) WHERE id = ?').run(projectId);
    res.json({ saved: false, saves_count: Math.max(0, project.saves_count - 1) });
    return;
  }

  db.prepare('INSERT INTO bookmarks (id, user_id, project_id) VALUES (?, ?, ?)').run(newId(), req.user!.id, projectId);
  db.prepare('UPDATE projects SET saves_count = saves_count + 1 WHERE id = ?').run(projectId);
  res.json({ saved: true, saves_count: project.saves_count + 1 });
});

projectsRouter.post('/:id/like', requireAuth, (req, res) => {
  const projectId = req.params.id;
  const project = db.prepare('SELECT id, likes_count FROM projects WHERE id = ?').get(projectId) as
    | { id: string; likes_count: number }
    | undefined;
  if (!project) {
    res.status(404).json({ error: 'Project not found.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM likes WHERE user_id = ? AND project_id = ?').get(req.user!.id, projectId) as
    | { id: string }
    | undefined;
  if (existing) {
    db.prepare('DELETE FROM likes WHERE id = ?').run(existing.id);
    db.prepare('UPDATE projects SET likes_count = MAX(0, likes_count - 1) WHERE id = ?').run(projectId);
    res.json({ liked: false, likes_count: Math.max(0, project.likes_count - 1) });
    return;
  }

  db.prepare('INSERT INTO likes (id, user_id, project_id) VALUES (?, ?, ?)').run(newId(), req.user!.id, projectId);
  db.prepare('UPDATE projects SET likes_count = likes_count + 1 WHERE id = ?').run(projectId);
  res.json({ liked: true, likes_count: project.likes_count + 1 });
});
