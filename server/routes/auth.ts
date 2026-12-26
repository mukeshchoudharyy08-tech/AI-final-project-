import { Router } from 'express';
import { db, serializeProfile } from '../db/database.ts';
import { generateToken, hashPassword, hashToken, newId, verifyPassword } from '../utils/crypto.ts';
import { requireAuth } from '../middleware/auth.ts';
import { rateLimit } from '../middleware/rateLimit.ts';

export const authRouter = Router();

function createSession(userId: string, userAgent: string) {
  const rawToken = generateToken();
  const tokenHash = hashToken(rawToken);
  const sessionId = newId();
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  db.prepare(
    `INSERT INTO sessions (id, user_id, token_hash, user_agent, expires_at)
     VALUES (?, ?, ?, ?, ?)`
  ).run(sessionId, userId, tokenHash, userAgent.slice(0, 200), expiresAt);
  return { rawToken, sessionId, expiresAt };
}

authRouter.post(
  '/signup',
  rateLimit({ windowMs: 60_000, max: 15, keyPrefix: 'signup' }),
  (req, res) => {
    const {
      full_name,
      username,
      email,
      password,
      avatar_url = '',
      city = '',
      state = '',
      country = 'India',
      education = '',
      profession = '',
      skills = [],
      interests = [],
      account_identity = 'developer',
    } = req.body ?? {};

    if (typeof full_name !== 'string' || full_name.trim().length < 2) {
      res.status(400).json({ error: 'Full name must be at least 2 characters.' });
      return;
    }
    const cleanUsername = String(username || '').trim().toLowerCase();
    if (!/^[a-z0-9_]{3,30}$/.test(cleanUsername)) {
      res.status(400).json({ error: 'Username must be 3-30 lowercase letters, numbers, or underscores.' });
      return;
    }
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ error: 'Password must be at least 8 characters.' });
      return;
    }

    const existing = db
      .prepare('SELECT id, username, email FROM profiles WHERE username = ? OR email = ?')
      .get(cleanUsername, cleanEmail) as { id: string; username: string; email: string } | undefined;

    if (existing) {
      res.status(409).json({
        error: existing.username === cleanUsername ? 'Username is already taken.' : 'An account with this email already exists.',
      });
      return;
    }

    const id = newId();
    const passwordHash = hashPassword(password);
    const cleanSkills = Array.isArray(skills) ? skills.map(String).filter(Boolean).slice(0, 25) : [];
    const cleanInterests = Array.isArray(interests) ? interests.map(String).filter(Boolean).slice(0, 25) : [];

    db.prepare(
      `INSERT INTO profiles (
        id, username, full_name, email, password_hash, avatar_url, account_identity,
        headline, city, state, country, education, profession, skills, interests,
        is_demo, is_verified_email, onboarding_completed
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0)`
    ).run(
      id,
      cleanUsername,
      full_name.trim(),
      cleanEmail,
      passwordHash,
      String(avatar_url || ''),
      String(account_identity || 'developer'),
      profession ? `${profession}${city ? ` · ${city}` : ''}` : 'Builder on BUILDNEST',
      String(city || '').trim(),
      String(state || '').trim(),
      String(country || 'India').trim(),
      String(education || '').trim(),
      String(profession || '').trim(),
      JSON.stringify(cleanSkills),
      JSON.stringify(cleanInterests)
    );

    const verifyToken = generateToken().slice(0, 12).toUpperCase();
    db.prepare(
      `INSERT INTO auth_tokens (id, user_id, purpose, token, expires_at)
       VALUES (?, ?, 'verify_email', ?, ?)`
    ).run(newId(), id, verifyToken, new Date(Date.now() + 24 * 3600 * 1000).toISOString());

    const session = createSession(id, req.headers['user-agent'] || 'Web Browser');
    const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(id) as Record<string, unknown>;

    res.status(201).json({
      token: session.rawToken,
      user: serializeProfile(row, { is_self: true }),
      dev_verification_code: verifyToken,
    });
  }
);

authRouter.post(
  '/login',
  rateLimit({ windowMs: 60_000, max: 20, keyPrefix: 'login' }),
  (req, res) => {
    const { identifier, email, password } = req.body ?? {};
    const loginId = String(identifier || email || '').trim().toLowerCase();
    if (!loginId || typeof password !== 'string') {
      res.status(400).json({ error: 'Email/username and password are required.' });
      return;
    }

    const row = db
      .prepare('SELECT * FROM profiles WHERE lower(email) = ? OR lower(username) = ?')
      .get(loginId, loginId) as Record<string, unknown> | undefined;

    if (!row || !verifyPassword(password, String(row.password_hash))) {
      res.status(401).json({ error: 'Invalid credentials. Please check your email/username and password.' });
      return;
    }

    if (row.is_suspended) {
      res.status(403).json({ error: 'This account has been suspended by platform moderation.' });
      return;
    }

    const session = createSession(String(row.id), req.headers['user-agent'] || 'Web Browser');
    res.json({
      token: session.rawToken,
      user: serializeProfile(row, { is_self: true }),
    });
  }
);

authRouter.get('/me', requireAuth, (req, res) => {
  const row = db.prepare('SELECT * FROM profiles WHERE id = ?').get(req.user!.id) as Record<string, unknown> | undefined;
  if (!row) {
    res.status(404).json({ error: 'Profile not found.' });
    return;
  }
  const followers = (db.prepare('SELECT COUNT(*) as c FROM follows WHERE following_id = ?').get(req.user!.id) as { c: number }).c;
  const following = (db.prepare('SELECT COUNT(*) as c FROM follows WHERE follower_id = ?').get(req.user!.id) as { c: number }).c;
  const projects = (db.prepare('SELECT COUNT(*) as c FROM projects WHERE owner_id = ?').get(req.user!.id) as { c: number }).c;

  res.json({
    user: serializeProfile(row, {
      is_self: true,
      followers_count: followers,
      following_count: following,
      projects_count: projects,
    }),
  });
});

authRouter.post('/logout', requireAuth, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE id = ?').run(req.user!.session_id);
  res.json({ ok: true });
});

authRouter.post('/logout-all', requireAuth, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(req.user!.id);
  res.json({ ok: true });
});

authRouter.get('/sessions', requireAuth, (req, res) => {
  const rows = db
    .prepare('SELECT id, user_agent, created_at, last_active_at FROM sessions WHERE user_id = ? ORDER BY last_active_at DESC')
    .all(req.user!.id) as Array<{ id: string; user_agent: string; created_at: string; last_active_at: string }>;

  res.json({
    sessions: rows.map((r) => ({
      ...r,
      is_current: r.id === req.user!.session_id,
    })),
  });
});

authRouter.delete('/sessions/:id', requireAuth, (req, res) => {
  db.prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?').run(req.params.id, req.user!.id);
  res.json({ ok: true });
});

authRouter.post('/request-verification', requireAuth, (req, res) => {
  const token = generateToken().slice(0, 12).toUpperCase();
  db.prepare(
    `INSERT INTO auth_tokens (id, user_id, purpose, token, expires_at)
     VALUES (?, ?, 'verify_email', ?, ?)`
  ).run(newId(), req.user!.id, token, new Date(Date.now() + 24 * 3600 * 1000).toISOString());

  res.json({ ok: true, dev_verification_code: token });
});

authRouter.post('/verify-email', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  if (!code) {
    res.status(400).json({ error: 'Verification code is required.' });
    return;
  }
  const row = db
    .prepare(`SELECT * FROM auth_tokens WHERE token = ? AND purpose = 'verify_email' AND used_at IS NULL`)
    .get(code) as { id: string; user_id: string; expires_at: string } | undefined;

  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Invalid or expired verification code.' });
    return;
  }

  db.prepare(`UPDATE profiles SET is_verified_email = 1, updated_at = datetime('now') WHERE id = ?`).run(row.user_id);
  db.prepare(`UPDATE auth_tokens SET used_at = datetime('now') WHERE id = ?`).run(row.id);
  res.json({ ok: true });
});

authRouter.post(
  '/forgot-password',
  rateLimit({ windowMs: 60_000, max: 10, keyPrefix: 'forgot' }),
  (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const user = db.prepare('SELECT id FROM profiles WHERE lower(email) = ?').get(email) as { id: string } | undefined;

    if (!user) {
      // Return generic success to prevent user enumeration, but do not emit a token
      res.json({ ok: true, message: 'If an account matches that email, a reset code has been generated.' });
      return;
    }

    const code = generateToken().slice(0, 10).toUpperCase();
    db.prepare(
      `INSERT INTO auth_tokens (id, user_id, purpose, token, expires_at)
       VALUES (?, ?, 'reset_password', ?, ?)`
    ).run(newId(), user.id, code, new Date(Date.now() + 3600 * 1000).toISOString());

    res.json({
      ok: true,
      message: 'Password reset code generated.',
      dev_reset_code: code,
    });
  }
);

authRouter.post('/reset-password', (req, res) => {
  const code = String(req.body?.code || '').trim().toUpperCase();
  const newPassword = String(req.body?.new_password || '');
  if (!code || newPassword.length < 8) {
    res.status(400).json({ error: 'Valid reset code and a password of at least 8 characters are required.' });
    return;
  }

  const row = db
    .prepare(`SELECT * FROM auth_tokens WHERE token = ? AND purpose = 'reset_password' AND used_at IS NULL`)
    .get(code) as { id: string; user_id: string; expires_at: string } | undefined;

  if (!row || new Date(row.expires_at).getTime() < Date.now()) {
    res.status(400).json({ error: 'Invalid or expired reset code.' });
    return;
  }

  db.prepare(`UPDATE profiles SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`).run(
    hashPassword(newPassword),
    row.user_id
  );
  db.prepare(`UPDATE auth_tokens SET used_at = datetime('now') WHERE id = ?`).run(row.id);
  db.prepare('DELETE FROM sessions WHERE user_id = ?').run(row.user_id);

  res.json({ ok: true });
});

authRouter.put('/email', requireAuth, (req, res) => {
  const newEmail = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const user = db.prepare('SELECT password_hash FROM profiles WHERE id = ?').get(req.user!.id) as { password_hash: string };
  if (!verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  const taken = db.prepare('SELECT id FROM profiles WHERE lower(email) = ? AND id != ?').get(newEmail, req.user!.id);
  if (taken) {
    res.status(409).json({ error: 'That email is already used by another account.' });
    return;
  }
  db.prepare(`UPDATE profiles SET email = ?, is_verified_email = 0, updated_at = datetime('now') WHERE id = ?`).run(
    newEmail,
    req.user!.id
  );
  res.json({ ok: true, email: newEmail });
});

authRouter.put('/password', requireAuth, (req, res) => {
  const currentPassword = String(req.body?.current_password || '');
  const newPassword = String(req.body?.new_password || '');
  if (newPassword.length < 8) {
    res.status(400).json({ error: 'New password must be at least 8 characters.' });
    return;
  }
  const user = db.prepare('SELECT password_hash FROM profiles WHERE id = ?').get(req.user!.id) as { password_hash: string };
  if (!verifyPassword(currentPassword, user.password_hash)) {
    res.status(401).json({ error: 'Current password is incorrect.' });
    return;
  }
  db.prepare(`UPDATE profiles SET password_hash = ?, updated_at = datetime('now') WHERE id = ?`).run(
    hashPassword(newPassword),
    req.user!.id
  );
  res.json({ ok: true });
});

authRouter.delete('/account', requireAuth, (req, res) => {
  const password = String(req.body?.password || '');
  const user = db.prepare('SELECT password_hash FROM profiles WHERE id = ?').get(req.user!.id) as { password_hash: string };
  if (!verifyPassword(password, user.password_hash)) {
    res.status(401).json({ error: 'Password confirmation failed.' });
    return;
  }
  db.prepare('DELETE FROM profiles WHERE id = ?').run(req.user!.id);
  res.json({ ok: true });
});
