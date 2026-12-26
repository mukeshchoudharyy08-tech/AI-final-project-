import { Router } from 'express';
import { db, parseJsonArray } from '../db/database.ts';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';
import { newId } from '../utils/crypto.ts';
import { createNotification } from '../utils/notifications.ts';

export const opportunitiesRouter = Router();

function hydrateOpportunity(row: Record<string, unknown>, viewerId: string | null) {
  const oppId = String(row.id);
  const appsCount = (db.prepare('SELECT COUNT(*) as c FROM applications WHERE opportunity_id = ?').get(oppId) as { c: number }).c;
  const myApp = viewerId
    ? (db.prepare('SELECT * FROM applications WHERE opportunity_id = ? AND applicant_id = ?').get(oppId, viewerId) as Record<string, unknown> | undefined)
    : undefined;

  return {
    id: oppId,
    project_id: row.project_id,
    owner_id: row.owner_id,
    project: {
      id: row.project_id,
      title: row.project_title,
      tagline: row.project_tagline,
      logo_url: row.project_logo_url || '',
      category: row.project_category,
      stage: row.project_stage,
    },
    owner: {
      id: row.owner_id,
      username: row.owner_username,
      full_name: row.owner_full_name,
      avatar_url: row.owner_avatar_url || '',
      is_demo: Boolean(row.owner_is_demo),
    },
    title: row.title,
    role_category: row.role_category,
    required_skills: parseJsonArray(row.required_skills),
    responsibilities: row.responsibilities,
    openings_count: Number(row.openings_count || 1),
    experience_level: row.experience_level,
    city: row.city || '',
    state: row.state || '',
    country: row.country || '',
    work_mode: row.work_mode,
    compensation_type: row.compensation_type,
    compensation_amount: row.compensation_amount || '',
    deadline: row.deadline || null,
    application_instructions: row.application_instructions || '',
    status: row.status,
    is_demo: Boolean(row.is_demo),
    created_at: row.created_at,
    applications_count: appsCount,
    has_applied: Boolean(myApp),
    my_application: myApp
      ? {
          ...myApp,
          relevant_skills: parseJsonArray(myApp.relevant_skills),
        }
      : undefined,
  };
}

opportunitiesRouter.get('/', optionalAuth, (req, res) => {
  const {
    q = '',
    role = '',
    compensation_type = '',
    work_mode = '',
    city = '',
    state = '',
    skill = '',
    owner_id = '',
    status = 'open',
  } = req.query as Record<string, string>;

  const viewerId = req.user?.id || null;
  let where = `WHERE o.is_suspended = 0`;
  const params: string[] = [];

  if (status && status !== 'all') {
    where += ` AND op.status = ?`;
    params.push(status);
  }
  if (owner_id) {
    where += ` AND op.owner_id = ?`;
    params.push(owner_id);
  }
  if (role && role !== 'all') {
    where += ` AND op.role_category = ?`;
    params.push(role);
  }
  if (compensation_type && compensation_type !== 'all') {
    where += ` AND op.compensation_type = ?`;
    params.push(compensation_type);
  }
  if (work_mode && work_mode !== 'all') {
    where += ` AND op.work_mode = ?`;
    params.push(work_mode);
  }
  if (city.trim()) {
    where += ` AND lower(op.city) LIKE ?`;
    params.push(`%${city.trim().toLowerCase()}%`);
  }
  if (state.trim()) {
    where += ` AND lower(op.state) LIKE ?`;
    params.push(`%${state.trim().toLowerCase()}%`);
  }
  if (skill.trim()) {
    where += ` AND lower(op.required_skills) LIKE ?`;
    params.push(`%${skill.trim().toLowerCase()}%`);
  }
  if (q.trim()) {
    const like = `%${q.trim().toLowerCase()}%`;
    where += ` AND (lower(op.title) LIKE ? OR lower(op.responsibilities) LIKE ? OR lower(pr.title) LIKE ? OR lower(op.required_skills) LIKE ?)`;
    params.push(like, like, like, like);
  }

  const rows = db
    .prepare(
      `SELECT op.*,
        pr.title as project_title, pr.tagline as project_tagline, pr.logo_url as project_logo_url,
        pr.category as project_category, pr.stage as project_stage,
        o.username as owner_username, o.full_name as owner_full_name, o.avatar_url as owner_avatar_url, o.is_demo as owner_is_demo
       FROM opportunities op
       JOIN projects pr ON pr.id = op.project_id
       JOIN profiles o ON o.id = op.owner_id
       ${where}
       ORDER BY op.created_at DESC`
    )
    .all(...params) as Array<Record<string, unknown>>;

  res.json({ opportunities: rows.map((r) => hydrateOpportunity(r, viewerId)) });
});

opportunitiesRouter.post('/', requireAuth, (req, res) => {
  const b = req.body ?? {};
  const project = db.prepare('SELECT id, owner_id, title FROM projects WHERE id = ?').get(String(b.project_id || '')) as
    | { id: string; owner_id: string; title: string }
    | undefined;

  if (!project) {
    res.status(404).json({ error: 'Selected project does not exist.' });
    return;
  }
  if (project.owner_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the project owner can post opportunities for this project.' });
    return;
  }
  if (typeof b.title !== 'string' || b.title.trim().length < 2) {
    res.status(400).json({ error: 'Position title is required.' });
    return;
  }
  if (typeof b.responsibilities !== 'string' || b.responsibilities.trim().length < 10) {
    res.status(400).json({ error: 'Please outline the role responsibilities (at least 10 characters).' });
    return;
  }
  const validComp = ['paid', 'unpaid', 'equity', 'revenue_share', 'negotiable', 'volunteer'];
  if (!validComp.includes(String(b.compensation_type))) {
    res.status(400).json({ error: 'Please select a clear compensation type.' });
    return;
  }

  const id = newId();
  db.prepare(
    `INSERT INTO opportunities (
      id, project_id, owner_id, title, role_category, required_skills, responsibilities,
      openings_count, experience_level, city, state, country, work_mode,
      compensation_type, compensation_amount, deadline, application_instructions, status, is_demo
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'open', 0)`
  ).run(
    id,
    project.id,
    req.user!.id,
    b.title.trim(),
    String(b.role_category || 'developer'),
    JSON.stringify(Array.isArray(b.required_skills) ? b.required_skills : []),
    b.responsibilities.trim(),
    Math.max(1, Number(b.openings_count) || 1),
    String(b.experience_level || 'Beginner / Student Friendly'),
    String(b.city || '').trim(),
    String(b.state || '').trim(),
    String(b.country || 'India').trim(),
    String(b.work_mode || 'remote'),
    String(b.compensation_type),
    String(b.compensation_amount || '').trim(),
    b.deadline ? String(b.deadline) : null,
    String(b.application_instructions || '').trim()
  );

  const row = db
    .prepare(
      `SELECT op.*,
        pr.title as project_title, pr.tagline as project_tagline, pr.logo_url as project_logo_url,
        pr.category as project_category, pr.stage as project_stage,
        o.username as owner_username, o.full_name as owner_full_name, o.avatar_url as owner_avatar_url, o.is_demo as owner_is_demo
       FROM opportunities op
       JOIN projects pr ON pr.id = op.project_id
       JOIN profiles o ON o.id = op.owner_id
       WHERE op.id = ?`
    )
    .get(id) as Record<string, unknown>;

  res.status(201).json({ opportunity: hydrateOpportunity(row, req.user!.id) });
});

opportunitiesRouter.put('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT * FROM opportunities WHERE id = ?').get(req.params.id) as Record<string, string | number | null> | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  if (existing.owner_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the project owner can manage this opportunity.' });
    return;
  }

  const b = req.body ?? {};
  db.prepare(
    `UPDATE opportunities SET
      status = ?, title = ?, openings_count = ?, compensation_type = ?, compensation_amount = ?, updated_at = datetime('now')
     WHERE id = ?`
  ).run(
    b.status !== undefined ? String(b.status) : existing.status,
    b.title !== undefined ? String(b.title).trim() : existing.title,
    b.openings_count !== undefined ? Math.max(1, Number(b.openings_count) || 1) : existing.openings_count,
    b.compensation_type !== undefined ? String(b.compensation_type) : existing.compensation_type,
    b.compensation_amount !== undefined ? String(b.compensation_amount) : existing.compensation_amount,
    req.params.id
  );

  res.json({ ok: true });
});

opportunitiesRouter.delete('/:id', requireAuth, (req, res) => {
  const existing = db.prepare('SELECT owner_id FROM opportunities WHERE id = ?').get(req.params.id) as { owner_id: string } | undefined;
  if (!existing) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  if (existing.owner_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Unauthorized.' });
    return;
  }
  db.prepare('DELETE FROM opportunities WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

opportunitiesRouter.post('/:id/apply', requireAuth, (req, res) => {
  const opp = db
    .prepare(
      `SELECT op.*, pr.title as project_title
       FROM opportunities op
       JOIN projects pr ON pr.id = op.project_id
       WHERE op.id = ?`
    )
    .get(req.params.id) as { id: string; owner_id: string; title: string; status: string; project_id: string; project_title: string } | undefined;

  if (!opp) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  if (opp.status !== 'open') {
    res.status(400).json({ error: 'This opportunity is no longer accepting applications.' });
    return;
  }
  if (opp.owner_id === req.user!.id) {
    res.status(400).json({ error: 'You cannot apply to your own opportunity.' });
    return;
  }

  const duplicate = db
    .prepare('SELECT id FROM applications WHERE opportunity_id = ? AND applicant_id = ?')
    .get(opp.id, req.user!.id);
  if (duplicate) {
    res.status(409).json({ error: 'You have already applied for this opening.' });
    return;
  }

  const { resume_url = '', portfolio_url = '', relevant_skills = [], intro = '', cover_letter = '' } = req.body ?? {};
  if (typeof intro !== 'string' || intro.trim().length < 10) {
    res.status(400).json({ error: 'Please write a short introduction (at least 10 characters).' });
    return;
  }

  const id = newId();
  db.prepare(
    `INSERT INTO applications (id, opportunity_id, applicant_id, resume_url, portfolio_url, relevant_skills, intro, cover_letter, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'submitted')`
  ).run(
    id,
    opp.id,
    req.user!.id,
    String(resume_url || ''),
    String(portfolio_url || ''),
    JSON.stringify(Array.isArray(relevant_skills) ? relevant_skills : []),
    intro.trim(),
    String(cover_letter || '').trim()
  );

  createNotification({
    userId: opp.owner_id,
    actorId: req.user!.id,
    type: 'application_received',
    title: 'New project application',
    body: `${req.user!.full_name} applied for ${opp.title} (${opp.project_title}).`,
    link: `/opportunities?tab=manage`,
  });

  const created = db.prepare('SELECT * FROM applications WHERE id = ?').get(id) as Record<string, unknown>;
  res.status(201).json({
    application: {
      ...created,
      relevant_skills: parseJsonArray(created.relevant_skills),
    },
  });
});

opportunitiesRouter.get('/applications/mine', requireAuth, (req, res) => {
  const rows = db
    .prepare(
      `SELECT a.*,
        op.title as opp_title, op.compensation_type, op.compensation_amount, op.work_mode, op.project_id,
        pr.title as project_title, pr.logo_url as project_logo_url
       FROM applications a
       JOIN opportunities op ON op.id = a.opportunity_id
       JOIN projects pr ON pr.id = op.project_id
       WHERE a.applicant_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(req.user!.id) as Array<Record<string, unknown>>;

  res.json({
    applications: rows.map((r) => ({
      id: r.id,
      opportunity_id: r.opportunity_id,
      applicant_id: r.applicant_id,
      resume_url: r.resume_url,
      portfolio_url: r.portfolio_url,
      relevant_skills: parseJsonArray(r.relevant_skills),
      intro: r.intro,
      cover_letter: r.cover_letter,
      status: r.status,
      owner_notes: r.owner_notes,
      created_at: r.created_at,
      updated_at: r.updated_at,
      opportunity: {
        id: r.opportunity_id,
        title: r.opp_title,
        compensation_type: r.compensation_type,
        compensation_amount: r.compensation_amount,
        work_mode: r.work_mode,
        project_id: r.project_id,
        project: {
          id: r.project_id,
          title: r.project_title,
          logo_url: r.project_logo_url,
        },
      },
    })),
  });
});

opportunitiesRouter.get('/:id/applications', requireAuth, (req, res) => {
  const opp = db.prepare('SELECT owner_id FROM opportunities WHERE id = ?').get(req.params.id) as { owner_id: string } | undefined;
  if (!opp) {
    res.status(404).json({ error: 'Opportunity not found.' });
    return;
  }
  if (opp.owner_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the project owner can view applications.' });
    return;
  }

  const rows = db
    .prepare(
      `SELECT a.*,
        p.username, p.full_name, p.avatar_url, p.headline, p.city, p.state, p.skills,
        p.github_url, p.linkedin_url, p.portfolio_url as user_portfolio, p.is_demo
       FROM applications a
       JOIN profiles p ON p.id = a.applicant_id
       WHERE a.opportunity_id = ?
       ORDER BY a.created_at DESC`
    )
    .all(req.params.id) as Array<Record<string, unknown>>;

  res.json({
    applications: rows.map((r) => ({
      id: r.id,
      opportunity_id: r.opportunity_id,
      applicant_id: r.applicant_id,
      resume_url: r.resume_url,
      portfolio_url: r.portfolio_url,
      relevant_skills: parseJsonArray(r.relevant_skills),
      intro: r.intro,
      cover_letter: r.cover_letter,
      status: r.status,
      owner_notes: r.owner_notes,
      created_at: r.created_at,
      updated_at: r.updated_at,
      applicant: {
        id: r.applicant_id,
        username: r.username,
        full_name: r.full_name,
        avatar_url: r.avatar_url || '',
        headline: r.headline || '',
        city: r.city || '',
        state: r.state || '',
        skills: parseJsonArray(r.skills),
        github_url: r.github_url || '',
        linkedin_url: r.linkedin_url || '',
        portfolio_url: r.user_portfolio || '',
        is_demo: Boolean(r.is_demo),
      },
    })),
  });
});

opportunitiesRouter.patch('/applications/:appId/status', requireAuth, (req, res) => {
  const { status, owner_notes } = req.body ?? {};
  const validStatuses = ['submitted', 'under_review', 'shortlisted', 'accepted', 'rejected'];
  if (!validStatuses.includes(String(status))) {
    res.status(400).json({ error: 'Invalid application status.' });
    return;
  }

  const appRow = db
    .prepare(
      `SELECT a.*, op.owner_id, op.title as opp_title, op.project_id, pr.title as project_title
       FROM applications a
       JOIN opportunities op ON op.id = a.opportunity_id
       JOIN projects pr ON pr.id = op.project_id
       WHERE a.id = ?`
    )
    .get(req.params.appId) as
    | {
        id: string;
        applicant_id: string;
        owner_id: string;
        opp_title: string;
        project_id: string;
        project_title: string;
        owner_notes: string;
      }
    | undefined;

  if (!appRow) {
    res.status(404).json({ error: 'Application not found.' });
    return;
  }
  if (appRow.owner_id !== req.user!.id && req.user!.role !== 'admin') {
    res.status(403).json({ error: 'Only the project owner can update application status.' });
    return;
  }

  db.prepare(`UPDATE applications SET status = ?, owner_notes = ?, updated_at = datetime('now') WHERE id = ?`).run(
    String(status),
    owner_notes !== undefined ? String(owner_notes) : appRow.owner_notes,
    appRow.id
  );

  // If accepted, add applicant to project_members and project group chat
  if (status === 'accepted') {
    const existingMember = db
      .prepare('SELECT id FROM project_members WHERE project_id = ? AND user_id = ?')
      .get(appRow.project_id, appRow.applicant_id);
    if (!existingMember) {
      db.prepare('INSERT INTO project_members (id, project_id, user_id, role, is_admin) VALUES (?, ?, ?, ?, 0)').run(
        newId(),
        appRow.project_id,
        appRow.applicant_id,
        appRow.opp_title
      );
    }
    const conv = db
      .prepare(`SELECT id FROM conversations WHERE project_id = ? AND type = 'project_group'`)
      .get(appRow.project_id) as { id: string } | undefined;
    if (conv) {
      const inConv = db
        .prepare('SELECT id FROM conversation_members WHERE conversation_id = ? AND user_id = ?')
        .get(conv.id, appRow.applicant_id);
      if (!inConv) {
        db.prepare(`INSERT INTO conversation_members (id, conversation_id, user_id, role) VALUES (?, ?, ?, 'member')`).run(
          newId(),
          conv.id,
          appRow.applicant_id
        );
      }
    }
  }

  createNotification({
    userId: appRow.applicant_id,
    actorId: req.user!.id,
    type: 'application_status',
    title: `Application ${String(status).replace('_', ' ')}`,
    body: `Your application for ${appRow.opp_title} at ${appRow.project_title} is now ${String(status).replace('_', ' ')}.`,
    link: `/opportunities?tab=applied`,
  });

  res.json({ ok: true, status });
});
