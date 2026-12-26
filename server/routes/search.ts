import { Router } from 'express';
import { db, parseJsonArray, serializeProfile } from '../db/database.ts';
import { optionalAuth } from '../middleware/auth.ts';

export const searchRouter = Router();

searchRouter.get('/', optionalAuth, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase();
  const type = String(req.query.type || 'all');
  const city = String(req.query.city || '').trim().toLowerCase();

  const like = `%${q}%`;
  const results: Record<string, unknown[]> = {
    people: [],
    projects: [],
    opportunities: [],
    posts: [],
    communities: [],
    skills: [],
  };

  if (type === 'all' || type === 'people' || type === 'skills') {
    const peopleRows = db
      .prepare(
        `SELECT * FROM profiles
         WHERE is_suspended = 0 AND is_private_profile = 0
         ${q ? `AND (lower(full_name) LIKE ? OR lower(username) LIKE ? OR lower(headline) LIKE ? OR lower(skills) LIKE ?)` : ''}
         ${city ? `AND hide_location = 0 AND lower(city) LIKE ?` : ''}
         LIMIT 20`
      )
      .all(...(q ? [like, like, like, like] : []), ...(city ? [`%${city}%`] : [])) as Array<Record<string, unknown>>;
    results.people = peopleRows.map((r) => serializeProfile(r));
  }

  if (type === 'all' || type === 'projects' || type === 'startups') {
    const projectRows = db
      .prepare(
        `SELECT p.*, o.username as owner_username, o.full_name as owner_full_name, o.avatar_url as owner_avatar_url
         FROM projects p JOIN profiles o ON o.id = p.owner_id
         WHERE p.is_published = 1 AND o.is_suspended = 0
         ${q ? `AND (lower(p.title) LIKE ? OR lower(p.tagline) LIKE ? OR lower(p.tech_stack) LIKE ? OR lower(p.required_skills) LIKE ?)` : ''}
         ${city ? `AND lower(p.city) LIKE ?` : ''}
         LIMIT 20`
      )
      .all(...(q ? [like, like, like, like] : []), ...(city ? [`%${city}%`] : [])) as Array<Record<string, unknown>>;
    results.projects = projectRows.map((p) => ({
      ...p,
      tech_stack: parseJsonArray(p.tech_stack),
      required_skills: parseJsonArray(p.required_skills),
      is_demo: Boolean(p.is_demo),
      owner: {
        id: p.owner_id,
        username: p.owner_username,
        full_name: p.owner_full_name,
        avatar_url: p.owner_avatar_url || '',
      },
    }));
  }

  if (type === 'all' || type === 'opportunities') {
    const oppRows = db
      .prepare(
        `SELECT op.*, pr.title as project_title, pr.logo_url as project_logo_url
         FROM opportunities op JOIN projects pr ON pr.id = op.project_id
         WHERE op.status = 'open'
         ${q ? `AND (lower(op.title) LIKE ? OR lower(op.required_skills) LIKE ? OR lower(pr.title) LIKE ?)` : ''}
         ${city ? `AND lower(op.city) LIKE ?` : ''}
         LIMIT 20`
      )
      .all(...(q ? [like, like, like] : []), ...(city ? [`%${city}%`] : [])) as Array<Record<string, unknown>>;
    results.opportunities = oppRows.map((o) => ({
      ...o,
      required_skills: parseJsonArray(o.required_skills),
      project: { id: o.project_id, title: o.project_title, logo_url: o.project_logo_url || '' },
    }));
  }

  if (type === 'all' || type === 'posts') {
    const postRows = db
      .prepare(
        `SELECT p.*, au.username as author_username, au.full_name as author_full_name, au.avatar_url as author_avatar_url
         FROM posts p JOIN profiles au ON au.id = p.author_id
         WHERE au.is_suspended = 0
         ${q ? `AND (lower(p.content) LIKE ? OR lower(p.hashtags) LIKE ?)` : ''}
         ORDER BY p.created_at DESC LIMIT 20`
      )
      .all(...(q ? [like, like] : [])) as Array<Record<string, unknown>>;
    results.posts = postRows.map((r) => ({
      ...r,
      hashtags: parseJsonArray(r.hashtags),
      author: {
        id: r.author_id,
        username: r.author_username,
        full_name: r.author_full_name,
        avatar_url: r.author_avatar_url || '',
      },
    }));
  }

  if (type === 'all' || type === 'communities') {
    const commRows = db
      .prepare(
        `SELECT * FROM communities
         ${q ? `WHERE lower(name) LIKE ? OR lower(description) LIKE ? OR lower(category) LIKE ?` : ''}
         LIMIT 15`
      )
      .all(...(q ? [like, like, like] : [])) as Array<Record<string, unknown>>;
    results.communities = commRows;
  }

  if (q) {
    const skillRows = db.prepare('SELECT skills FROM profiles WHERE is_suspended = 0').all() as Array<{ skills: string }>;
    const matched = new Set<string>();
    for (const row of skillRows) {
      for (const s of parseJsonArray(row.skills)) {
        if (s.toLowerCase().includes(q)) matched.add(s);
      }
    }
    results.skills = Array.from(matched).slice(0, 15);
  }

  res.json(results);
});
