import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const dbPath = process.env.BUILDNEST_DB_PATH
  ? path.resolve(process.cwd(), process.env.BUILDNEST_DB_PATH)
  : path.join(dataDir, 'buildnest.db');

export const db = new DatabaseSync(dbPath);
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

const schemaSql = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf-8');
db.exec(schemaSql);

// Backward-compatible column check for existing SQLite databases
const postCols = db.prepare('PRAGMA table_info(posts)').all() as Array<{ name: string }>;
if (!postCols.some((c) => c.name === 'reposts_count')) {
  db.exec('ALTER TABLE posts ADD COLUMN reposts_count INTEGER NOT NULL DEFAULT 0;');
}

export function parseJsonArray<T = string>(val: unknown, fallback: T[] = []): T[] {
  if (typeof val !== 'string' || !val) return fallback;
  try {
    const parsed = JSON.parse(val);
    return Array.isArray(parsed) ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function parseJsonObject<T extends Record<string, unknown>>(val: unknown, fallback: T): T {
  if (typeof val !== 'string' || !val) return fallback;
  try {
    const parsed = JSON.parse(val);
    return parsed && typeof parsed === 'object' ? parsed : fallback;
  } catch {
    return fallback;
  }
}

export function serializeProfile(row: Record<string, unknown>, extra: Record<string, unknown> = {}) {
  const hideLocation = Boolean(row.hide_location);
  const isSelf = Boolean(extra.is_self);
  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    email: isSelf ? row.email : '',
    avatar_url: row.avatar_url || '',
    banner_url: row.banner_url || '',
    account_identity: row.account_identity,
    headline: row.headline || '',
    bio: row.bio || '',
    city: hideLocation && !isSelf ? '' : row.city || '',
    state: hideLocation && !isSelf ? '' : row.state || '',
    country: hideLocation && !isSelf ? '' : row.country || '',
    education: row.education || '',
    profession: row.profession || '',
    experience: parseJsonArray(row.experience),
    education_history: parseJsonArray(row.education_history),
    skills: parseJsonArray(row.skills),
    interests: parseJsonArray(row.interests),
    achievements: parseJsonArray(row.achievements),
    certifications: parseJsonArray(row.certifications),
    github_url: row.github_url || '',
    linkedin_url: row.linkedin_url || '',
    portfolio_url: row.portfolio_url || '',
    resume_url: row.resume_url || '',
    availability: row.availability,
    role: row.role,
    is_demo: Boolean(row.is_demo),
    is_verified_email: Boolean(row.is_verified_email),
    is_suspended: Boolean(row.is_suspended),
    onboarding_completed: Boolean(row.onboarding_completed),
    profile_views: Number(row.profile_views || 0),
    is_private_profile: Boolean(row.is_private_profile),
    who_can_message: row.who_can_message || 'everyone',
    who_can_view_projects: row.who_can_view_projects || 'everyone',
    hide_location: hideLocation,
    email_notifications: Boolean(row.email_notifications),
    in_app_notifications: Boolean(row.in_app_notifications),
    message_notifications: Boolean(row.message_notifications),
    theme_preference: row.theme_preference || 'dark',
    created_at: row.created_at,
    ...extra,
  };
}
