import { Router } from 'express';
import { db, parseJsonArray } from '../db/database.ts';
import { optionalAuth, requireAuth } from '../middleware/auth.ts';
import { rateLimit } from '../middleware/rateLimit.ts';
import { newId } from '../utils/crypto.ts';
import { createNotification } from '../utils/notifications.ts';

export const postsRouter = Router();

function hydratePost(row: Record<string, unknown>, viewerId: string | null) {
  const postId = String(row.id);
  const media = db
    .prepare('SELECT id, post_id, media_type, media_url, caption FROM post_media WHERE post_id = ? ORDER BY sort_order ASC')
    .all(postId);

  const isLiked = viewerId
    ? Boolean(db.prepare('SELECT 1 FROM likes WHERE user_id = ? AND post_id = ?').get(viewerId, postId))
    : false;
  const isBookmarked = viewerId
    ? Boolean(db.prepare('SELECT 1 FROM bookmarks WHERE user_id = ? AND post_id = ?').get(viewerId, postId))
    : false;
  const isReposted = viewerId
    ? Boolean(db.prepare('SELECT 1 FROM reposts WHERE user_id = ? AND post_id = ?').get(viewerId, postId))
    : false;
  const isFollowingAuthor = viewerId && row.author_id !== viewerId
    ? Boolean(db.prepare('SELECT 1 FROM follows WHERE follower_id = ? AND following_id = ?').get(viewerId, String(row.author_id)))
    : false;

  const hideLoc = Boolean(row.author_hide_location) && row.author_id !== viewerId;

  return {
    id: postId,
    author_id: row.author_id,
    author: {
      id: row.author_id,
      username: row.author_username,
      full_name: row.author_full_name,
      avatar_url: row.author_avatar_url || '',
      headline: row.author_headline || '',
      city: hideLoc ? '' : row.author_city || '',
      state: hideLoc ? '' : row.author_state || '',
      account_identity: row.author_identity,
      is_demo: Boolean(row.author_is_demo),
      hide_location: Boolean(row.author_hide_location),
    },
    project_id: row.project_id || null,
    project: row.project_id
      ? {
          id: row.project_id,
          title: row.project_title,
          tagline: row.project_tagline,
          stage: row.project_stage,
          category: row.project_category,
        }
      : null,
    community_id: row.community_id || null,
    community: row.community_id
      ? {
          id: row.community_id,
          name: row.community_name,
          slug: row.community_slug,
        }
      : null,
    post_type: row.post_type,
    category: row.category,
    content: row.content,
    github_url: row.github_url || '',
    external_url: row.external_url || '',
    hashtags: parseJsonArray(row.hashtags),
    city: hideLoc ? '' : row.city || '',
    state: hideLoc ? '' : row.state || '',
    country: hideLoc ? '' : row.country || '',
    media,
    likes_count: Number(row.likes_count || 0),
    comments_count: Number(row.comments_count || 0),
    shares_count: Number(row.shares_count || 0),
    reposts_count: Number(row.reposts_count || 0),
    is_liked: isLiked,
    is_bookmarked: isBookmarked,
    is_reposted: isReposted,
    is_following_author: isFollowingAuthor,
    is_demo: Boolean(row.is_demo),
    created_at: row.created_at,
  };
}

postsRouter.get('/', optionalAuth, (req, res) => {
  const {
    tab = 'for_you',
    q = '',
    hashtag = '',
    category = '',
    author_id = '',
    community_id = '',
    bookmarked = '',
    page = '1',
    limit = '10',
  } = req.query as Record<string, string>;

  const viewerId = req.user?.id || null;
  const pageNum = Math.max(1, Number(page) || 1);
  const pageSize = Math.min(30, Math.max(1, Number(limit) || 10));
  const offset = (pageNum - 1) * pageSize;

  let where = `WHERE au.is_suspended = 0`;
  const params: (string | number)[] = [];

  if (viewerId) {
    where += ` AND NOT EXISTS (SELECT 1 FROM user_blocks ub WHERE (ub.blocker_id = ? AND ub.blocked_id = p.author_id) OR (ub.blocker_id = p.author_id AND ub.blocked_id = ?))`;
    params.push(viewerId, viewerId);
  }

  if (tab === 'following' && viewerId) {
    where += ` AND (p.author_id = ? OR EXISTS (SELECT 1 FROM follows f WHERE f.follower_id = ? AND f.following_id = p.author_id))`;
    params.push(viewerId, viewerId);
  } else if (tab === 'projects') {
    where += ` AND p.project_id IS NOT NULL`;
  } else if (tab === 'startups') {
    where += ` AND (lower(p.category) = 'startup' OR pr.category = 'startup')`;
  } else if (tab === 'community') {
    where += ` AND p.community_id IS NOT NULL`;
  } else if (tab === 'reels') {
    where += ` AND (p.post_type = 'reel' OR EXISTS (SELECT 1 FROM post_media pm WHERE pm.post_id = p.id AND pm.media_type = 'video'))`;
  }

  if (bookmarked === '1' && viewerId) {
    where += ` AND EXISTS (SELECT 1 FROM bookmarks b WHERE b.user_id = ? AND b.post_id = p.id)`;
    params.push(viewerId);
  }

  if (author_id) {
    where += ` AND p.author_id = ?`;
    params.push(author_id);
  }
  if (community_id) {
    where += ` AND p.community_id = ?`;
    params.push(community_id);
  }
  if (category && category !== 'all') {
    where += ` AND lower(p.category) = ?`;
    params.push(category.toLowerCase());
  }
  if (hashtag.trim()) {
    where += ` AND lower(p.hashtags) LIKE ?`;
    params.push(`%${hashtag.trim().replace(/^#/, '').toLowerCase()}%`);
  }
  if (q.trim()) {
    const like = `%${q.trim().toLowerCase()}%`;
    where += ` AND (lower(p.content) LIKE ? OR lower(p.hashtags) LIKE ? OR lower(au.full_name) LIKE ? OR lower(au.username) LIKE ?)`;
    params.push(like, like, like, like);
  }

  const orderBy =
    tab === 'trending'
      ? `ORDER BY (p.likes_count * 2 + p.comments_count * 3 + p.shares_count) DESC, p.created_at DESC`
      : `ORDER BY p.created_at DESC`;

  const sql = `
    SELECT p.*,
      au.username as author_username, au.full_name as author_full_name, au.avatar_url as author_avatar_url,
      au.headline as author_headline, au.city as author_city, au.state as author_state,
      au.account_identity as author_identity, au.is_demo as author_is_demo, au.hide_location as author_hide_location,
      pr.title as project_title, pr.tagline as project_tagline, pr.stage as project_stage, pr.category as project_category,
      co.name as community_name, co.slug as community_slug
    FROM posts p
    JOIN profiles au ON au.id = p.author_id
    LEFT JOIN projects pr ON pr.id = p.project_id
    LEFT JOIN communities co ON co.id = p.community_id
    ${where}
    ${orderBy}
    LIMIT ? OFFSET ?
  `;

  const rows = db.prepare(sql).all(...params, pageSize + 1, offset) as Array<Record<string, unknown>>;
  const hasMore = rows.length > pageSize;
  const items = rows.slice(0, pageSize).map((r) => hydratePost(r, viewerId));

  res.json({ posts: items, has_more: hasMore, page: pageNum });
});

postsRouter.post(
  '/',
  requireAuth,
  rateLimit({ windowMs: 60_000, max: 12, keyPrefix: 'create_post' }),
  (req, res) => {
    const {
      content,
      post_type = 'update',
      category = 'Startup',
      project_id = null,
      community_id = null,
      github_url = '',
      external_url = '',
      hashtags = [],
      media = [],
    } = req.body ?? {};

    if (typeof content !== 'string' || content.trim().length < 1) {
      res.status(400).json({ error: 'Post content cannot be empty.' });
      return;
    }

    const author = db.prepare('SELECT city, state, country FROM profiles WHERE id = ?').get(req.user!.id) as {
      city: string;
      state: string;
      country: string;
    };

    const extractedTags = Array.from(
      new Set([
        ...(Array.isArray(hashtags) ? hashtags.map((t: unknown) => String(t).replace(/^#/, '').trim()).filter(Boolean) : []),
        ...Array.from(content.matchAll(/#([a-zA-Z0-9_]{2,30})/g)).map((m) => m[1]),
      ])
    ).slice(0, 12);

    const id = newId();
    db.prepare(
      `INSERT INTO posts (
        id, author_id, project_id, community_id, post_type, category, content,
        github_url, external_url, hashtags, city, state, country, is_demo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0)`
    ).run(
      id,
      req.user!.id,
      project_id || null,
      community_id || null,
      String(post_type),
      String(category),
      content.trim(),
      String(github_url || ''),
      String(external_url || ''),
      JSON.stringify(extractedTags),
      author?.city || '',
      author?.state || '',
      author?.country || 'India'
    );

    if (Array.isArray(media)) {
      const insertMedia = db.prepare(
        `INSERT INTO post_media (id, post_id, media_type, media_url, caption, sort_order) VALUES (?, ?, ?, ?, ?, ?)`
      );
      media.slice(0, 6).forEach((m: { media_type?: string; media_url?: string; caption?: string }, idx: number) => {
        if (m?.media_url) {
          insertMedia.run(newId(), id, m.media_type === 'video' ? 'video' : 'image', String(m.media_url), String(m.caption || ''), idx);
        }
      });
    }

    // Notify @mentioned usernames
    const mentions = Array.from(content.matchAll(/@([a-z0-9_]{3,30})/g)).map((m) => m[1]);
    for (const uname of new Set(mentions)) {
      const mentionedUser = db.prepare('SELECT id FROM profiles WHERE username = ?').get(uname) as { id: string } | undefined;
      if (mentionedUser) {
        createNotification({
          userId: mentionedUser.id,
          actorId: req.user!.id,
          type: 'mention',
          title: 'You were mentioned',
          body: `${req.user!.full_name} mentioned you in a post.`,
          link: `/feed`,
        });
      }
    }

    const row = db
      .prepare(
        `SELECT p.*,
          au.username as author_username, au.full_name as author_full_name, au.avatar_url as author_avatar_url,
          au.headline as author_headline, au.city as author_city, au.state as author_state,
          au.account_identity as author_identity, au.is_demo as author_is_demo, au.hide_location as author_hide_location,
          pr.title as project_title, pr.tagline as project_tagline, pr.stage as project_stage, pr.category as project_category,
          co.name as community_name, co.slug as community_slug
        FROM posts p
        JOIN profiles au ON au.id = p.author_id
        LEFT JOIN projects pr ON pr.id = p.project_id
        LEFT JOIN communities co ON co.id = p.community_id
        WHERE p.id = ?`
      )
      .get(id) as Record<string, unknown>;

    res.status(201).json({ post: hydratePost(row, req.user!.id) });
  }
);

postsRouter.post('/:id/like', requireAuth, (req, res) => {
  const postId = req.params.id;
  const post = db.prepare('SELECT id, author_id, likes_count FROM posts WHERE id = ?').get(postId) as
    | { id: string; author_id: string; likes_count: number }
    | undefined;
  if (!post) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM likes WHERE user_id = ? AND post_id = ?').get(req.user!.id, postId) as
    | { id: string }
    | undefined;

  if (existing) {
    db.prepare('DELETE FROM likes WHERE id = ?').run(existing.id);
    db.prepare('UPDATE posts SET likes_count = MAX(0, likes_count - 1) WHERE id = ?').run(postId);
    res.json({ liked: false, likes_count: Math.max(0, post.likes_count - 1) });
    return;
  }

  db.prepare('INSERT INTO likes (id, user_id, post_id) VALUES (?, ?, ?)').run(newId(), req.user!.id, postId);
  db.prepare('UPDATE posts SET likes_count = likes_count + 1 WHERE id = ?').run(postId);
  createNotification({
    userId: post.author_id,
    actorId: req.user!.id,
    type: 'like',
    title: 'Post liked',
    body: `${req.user!.full_name} liked your post.`,
    link: `/feed`,
  });
  res.json({ liked: true, likes_count: post.likes_count + 1 });
});

postsRouter.post('/:id/bookmark', requireAuth, (req, res) => {
  const postId = req.params.id;
  const existing = db.prepare('SELECT id FROM bookmarks WHERE user_id = ? AND post_id = ?').get(req.user!.id, postId) as
    | { id: string }
    | undefined;

  if (existing) {
    db.prepare('DELETE FROM bookmarks WHERE id = ?').run(existing.id);
    res.json({ bookmarked: false });
    return;
  }
  db.prepare('INSERT INTO bookmarks (id, user_id, post_id) VALUES (?, ?, ?)').run(newId(), req.user!.id, postId);
  res.json({ bookmarked: true });
});

postsRouter.post('/:id/share', optionalAuth, (req, res) => {
  db.prepare('UPDATE posts SET shares_count = shares_count + 1 WHERE id = ?').run(req.params.id);
  const row = db.prepare('SELECT shares_count FROM posts WHERE id = ?').get(req.params.id) as { shares_count: number } | undefined;
  res.json({ shares_count: row?.shares_count || 0 });
});

postsRouter.post('/:id/repost', requireAuth, (req, res) => {
  const postId = req.params.id;
  const post = db.prepare('SELECT id, author_id, reposts_count FROM posts WHERE id = ?').get(postId) as
    | { id: string; author_id: string; reposts_count: number }
    | undefined;
  if (!post) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const existing = db.prepare('SELECT id FROM reposts WHERE user_id = ? AND post_id = ?').get(req.user!.id, postId) as
    | { id: string }
    | undefined;
  if (existing) {
    db.prepare('DELETE FROM reposts WHERE id = ?').run(existing.id);
    db.prepare('UPDATE posts SET reposts_count = MAX(0, reposts_count - 1) WHERE id = ?').run(postId);
    res.json({ reposted: false, reposts_count: Math.max(0, (post.reposts_count || 0) - 1) });
    return;
  }

  db.prepare('INSERT INTO reposts (id, user_id, post_id) VALUES (?, ?, ?)').run(newId(), req.user!.id, postId);
  db.prepare('UPDATE posts SET reposts_count = reposts_count + 1 WHERE id = ?').run(postId);
  createNotification({
    userId: post.author_id,
    actorId: req.user!.id,
    type: 'project_update',
    title: 'Post reposted',
    body: `${req.user!.full_name} reposted your build update.`,
    link: `/feed`,
  });
  res.json({ reposted: true, reposts_count: (post.reposts_count || 0) + 1 });
});

postsRouter.get('/:id/comments', (req, res) => {
  const rows = db
    .prepare(
      `SELECT c.*, p.username, p.full_name, p.avatar_url, p.account_identity, p.is_demo
       FROM comments c
       JOIN profiles p ON p.id = c.author_id
       WHERE c.post_id = ?
       ORDER BY c.created_at ASC`
    )
    .all(req.params.id) as Array<Record<string, unknown>>;

  const formatted = rows.map((r) => ({
    id: String(r.id),
    post_id: String(r.post_id),
    author_id: String(r.author_id),
    parent_id: r.parent_id ? String(r.parent_id) : null,
    content: String(r.content),
    created_at: String(r.created_at),
    author: {
      id: String(r.author_id),
      username: String(r.username),
      full_name: String(r.full_name),
      avatar_url: String(r.avatar_url || ''),
      account_identity: String(r.account_identity),
      is_demo: Boolean(r.is_demo),
    },
    replies: [] as unknown[],
  }));

  const byId = new Map(formatted.map((c) => [c.id, c]));
  const roots: typeof formatted = [];
  for (const c of formatted) {
    if (c.parent_id && byId.has(c.parent_id)) {
      byId.get(c.parent_id)!.replies.push(c);
    } else {
      roots.push(c);
    }
  }

  res.json({ comments: roots });
});

postsRouter.post('/:id/comments', requireAuth, (req, res) => {
  const postId = req.params.id;
  const { content, parent_id = null } = req.body ?? {};
  if (typeof content !== 'string' || !content.trim()) {
    res.status(400).json({ error: 'Comment text is required.' });
    return;
  }
  const post = db.prepare('SELECT id, author_id FROM posts WHERE id = ?').get(postId) as { id: string; author_id: string } | undefined;
  if (!post) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }

  const id = newId();
  db.prepare(`INSERT INTO comments (id, post_id, author_id, parent_id, content) VALUES (?, ?, ?, ?, ?)`).run(
    id,
    postId,
    req.user!.id,
    parent_id || null,
    content.trim()
  );
  db.prepare('UPDATE posts SET comments_count = comments_count + 1 WHERE id = ?').run(postId);

  createNotification({
    userId: post.author_id,
    actorId: req.user!.id,
    type: 'comment',
    title: 'New comment on your post',
    body: `${req.user!.full_name}: "${content.trim().slice(0, 70)}"`,
    link: `/feed`,
  });

  const author = db.prepare('SELECT username, full_name, avatar_url, account_identity, is_demo FROM profiles WHERE id = ?').get(req.user!.id) as Record<string, unknown>;
  res.status(201).json({
    comment: {
      id,
      post_id: postId,
      author_id: req.user!.id,
      parent_id: parent_id || null,
      content: content.trim(),
      created_at: new Date().toISOString(),
      author: {
        id: req.user!.id,
        username: author.username,
        full_name: author.full_name,
        avatar_url: author.avatar_url || '',
        account_identity: author.account_identity,
        is_demo: Boolean(author.is_demo),
      },
      replies: [],
    },
  });
});

postsRouter.delete('/:id', requireAuth, (req, res) => {
  const post = db.prepare('SELECT id, author_id FROM posts WHERE id = ?').get(req.params.id) as { id: string; author_id: string } | undefined;
  if (!post) {
    res.status(404).json({ error: 'Post not found.' });
    return;
  }
  if (post.author_id !== req.user!.id && req.user!.role !== 'admin' && req.user!.role !== 'moderator') {
    res.status(403).json({ error: 'You can only delete your own posts.' });
    return;
  }
  db.prepare('DELETE FROM posts WHERE id = ?').run(post.id);
  res.json({ ok: true });
});
