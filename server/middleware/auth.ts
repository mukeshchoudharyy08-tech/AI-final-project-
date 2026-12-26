import type { Request, Response, NextFunction } from 'express';
import { db } from '../db/database.ts';
import { hashToken } from '../utils/crypto.ts';

export interface AuthUser {
  id: string;
  username: string;
  full_name: string;
  email: string;
  role: 'user' | 'moderator' | 'admin';
  is_suspended: boolean;
  session_id: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
    }
  }
}

export function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  return header.slice(7).trim() || null;
}

export function resolveSessionUser(token: string | null): AuthUser | null {
  if (!token) return null;
  const tokenHash = hashToken(token);
  const row = db
    .prepare(
      `SELECT s.id as session_id, s.expires_at, p.id, p.username, p.full_name, p.email, p.role, p.is_suspended
       FROM sessions s
       JOIN profiles p ON p.id = s.user_id
       WHERE s.token_hash = ?`
    )
    .get(tokenHash) as
    | {
        session_id: string;
        expires_at: string;
        id: string;
        username: string;
        full_name: string;
        email: string;
        role: 'user' | 'moderator' | 'admin';
        is_suspended: number;
      }
    | undefined;

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(row.session_id);
    return null;
  }
  if (row.is_suspended) return null;

  db.prepare(`UPDATE sessions SET last_active_at = datetime('now') WHERE id = ?`).run(row.session_id);

  return {
    id: row.id,
    username: row.username,
    full_name: row.full_name,
    email: row.email,
    role: row.role,
    is_suspended: Boolean(row.is_suspended),
    session_id: row.session_id,
  };
}

export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  const user = resolveSessionUser(token);
  if (user) req.user = user;
  next();
}

export function requireAuth(req: Request, res: Response, next: NextFunction) {
  const token = extractBearerToken(req);
  const user = resolveSessionUser(token);
  if (!user) {
    res.status(401).json({ error: 'Authentication required. Please log in.' });
    return;
  }
  req.user = user;
  next();
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  requireAuth(req, res, () => {
    if (!req.user || (req.user.role !== 'admin' && req.user.role !== 'moderator')) {
      res.status(403).json({ error: 'Admin or moderator permissions required.' });
      return;
    }
    next();
  });
}
