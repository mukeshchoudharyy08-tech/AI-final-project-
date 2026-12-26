import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bookmark,
  ExternalLink,
  Flag,
  Github,
  Heart,
  MapPin,
  MessageCircle,
  Repeat2,
  Send,
  Share2,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { postsApi, profilesApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { Comment, Post } from '../../types';
import { formatLabel, timeAgo } from '../../utils/format';
import { Avatar, Badge, Button, Card, ConfirmModal } from '../ui/Primitives';
import { MediaViewerModal } from '../ui/MediaViewerModal';
import { ReportModal } from '../safety/ReportModal';

export function PostCard({
  post,
  index = 0,
  onHashtagClick,
  onPostDeleted,
}: {
  post: Post;
  index?: number;
  onHashtagClick?: (tag: string) => void;
  onPostDeleted?: () => void;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [liked, setLiked] = useState(Boolean(post.is_liked));
  const [likesCount, setLikesCount] = useState(post.likes_count);
  const [reposted, setReposted] = useState(Boolean(post.is_reposted));
  const [repostsCount, setRepostsCount] = useState(post.reposts_count || 0);
  const [bookmarked, setBookmarked] = useState(Boolean(post.is_bookmarked));
  const [sharesCount, setSharesCount] = useState(post.shares_count);
  const [following, setFollowing] = useState(Boolean(post.is_following_author));

  const [commentsOpen, setCommentsOpen] = useState(false);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentsCount, setCommentsCount] = useState(post.comments_count);
  const [loadingComments, setLoadingComments] = useState(false);
  const [newComment, setNewComment] = useState('');
  const [replyTo, setReplyTo] = useState<Comment | null>(null);
  const [postingComment, setPostingComment] = useState(false);

  const [viewerMedia, setViewerMedia] = useState<{ url: string; type: 'image' | 'video'; caption?: string } | null>(null);
  const [reportOpen, setReportOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const isOwner = Boolean(user && (user.id === post.author_id || user.role === 'admin'));
  const isFeaturedLaunch = post.post_type === 'launch';

  const handleLike = async () => {
    if (!user) return navigate('/auth');
    try {
      const res = await postsApi.toggleLike(post.id);
      setLiked(res.liked);
      setLikesCount(res.likes_count);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to like post', 'error');
    }
  };

  const handleRepost = async () => {
    if (!user) return navigate('/auth');
    try {
      const res = await postsApi.toggleRepost(post.id);
      setReposted(res.reposted);
      setRepostsCount(res.reposts_count);
      showToast(res.reposted ? 'Reposted to your network!' : 'Removed repost.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to repost', 'error');
    }
  };

  const handleBookmark = async () => {
    if (!user) return navigate('/auth');
    try {
      const res = await postsApi.toggleBookmark(post.id);
      setBookmarked(res.bookmarked);
      showToast(res.bookmarked ? 'Saved to bookmarks.' : 'Removed from bookmarks.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save', 'error');
    }
  };

  const handleShare = async () => {
    try {
      const res = await postsApi.share(post.id);
      setSharesCount(res.shares_count);
      await navigator.clipboard?.writeText(`${window.location.origin}/feed?post=${post.id}`).catch(() => {});
      showToast('Post link copied to clipboard!', 'success');
    } catch {
      showToast('Could not share post', 'error');
    }
  };

  const handleFollow = async () => {
    if (!user) return navigate('/auth');
    try {
      const res = await profilesApi.toggleFollow(post.author_id);
      setFollowing(res.following);
      showToast(res.following ? `Following ${post.author?.full_name}` : 'Unfollowed', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Follow action failed', 'error');
    }
  };

  const toggleComments = async () => {
    const next = !commentsOpen;
    setCommentsOpen(next);
    if (next && comments.length === 0) {
      setLoadingComments(true);
      try {
        const res = await postsApi.getComments(post.id);
        setComments(res.comments);
      } catch {
        // ignore
      } finally {
        setLoadingComments(false);
      }
    }
  };

  const handleAddComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('/auth');
    if (!newComment.trim()) return;
    setPostingComment(true);
    try {
      const res = await postsApi.addComment(post.id, newComment.trim(), replyTo?.id || null);
      if (replyTo) {
        setComments((prev) =>
          prev.map((c) => (c.id === replyTo.id ? { ...c, replies: [...(c.replies || []), res.comment] } : c))
        );
      } else {
        setComments((prev) => [...prev, res.comment]);
      }
      setCommentsCount((c) => c + 1);
      setNewComment('');
      setReplyTo(null);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to post comment', 'error');
    } finally {
      setPostingComment(false);
    }
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await postsApi.remove(post.id);
      showToast('Post deleted.', 'info');
      setDeleteOpen(false);
      onPostDeleted?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete post', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 14, scale: 0.99 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.28, delay: Math.min(index * 0.04, 0.22), ease: [0.22, 1, 0.36, 1] }}
    >
      <Card hover className="p-4 sm:p-5 space-y-3.5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <Link to={`/profile/${post.author?.username}`}>
              <Avatar src={post.author?.avatar_url} name={post.author?.full_name || 'Builder'} size="md" />
            </Link>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-1.5">
                <Link
                  to={`/profile/${post.author?.username}`}
                  className="font-semibold text-sm text-[var(--bn-text)] hover:text-[var(--bn-teal-secondary)] truncate"
                >
                  {post.author?.full_name}
                </Link>
                <span className="text-xs text-[var(--bn-teal-secondary)]">@{post.author?.username}</span>
                {post.author?.is_demo && <Badge variant="demo">Demo</Badge>}
              </div>

              {post.author?.headline && (
                <p className="text-xs text-[var(--bn-text-secondary)] line-clamp-1 mt-0.5">{post.author.headline}</p>
              )}

              <div className="flex flex-wrap items-center gap-2 text-[11px] text-[var(--bn-text-muted)] mt-1">
                <span>{timeAgo(post.created_at)}</span>
                {(post.city || post.state) && (
                  <span className="inline-flex items-center gap-0.5">
                    <MapPin className="w-3 h-3 text-[var(--bn-teal-secondary)]" />
                    {[post.city, post.state].filter(Boolean).join(', ')}
                  </span>
                )}
                <Badge variant="primary">{post.category}</Badge>
                {post.post_type !== 'update' && (
                  <Badge variant={isFeaturedLaunch ? 'gold' : 'teal'}>
                    {isFeaturedLaunch && <Sparkles className="w-2.5 h-2.5" />}
                    {formatLabel(post.post_type)}
                  </Badge>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {user?.id !== post.author_id && (
              <Button size="sm" variant={following ? 'secondary' : 'outline'} onClick={handleFollow}>
                {following ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                <span className="hidden sm:inline">{following ? 'Following' : 'Follow'}</span>
              </Button>
            )}
            {isOwner && (
              <button
                type="button"
                onClick={() => setDeleteOpen(true)}
                className="p-1.5 rounded-xl text-[var(--bn-text-muted)] hover:text-[var(--bn-error)] hover:bg-[var(--bn-bg-secondary)] cursor-pointer"
                aria-label="Delete post"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
            {user && user.id !== post.author_id && (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                className="p-1.5 rounded-xl text-[var(--bn-text-muted)] hover:text-[var(--bn-gold)] hover:bg-[var(--bn-bg-secondary)] cursor-pointer"
                aria-label="Report post"
              >
                <Flag className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Linked Project Pill */}
        {post.project && (
          <Link
            to={`/projects/${post.project.id}`}
            className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]/60 transition-colors"
          >
            <div className="min-w-0">
              <p className="text-xs font-semibold text-[var(--bn-teal-secondary)] truncate">Project: {post.project.title}</p>
              <p className="text-[11px] text-[var(--bn-text-muted)] truncate">{post.project.tagline}</p>
            </div>
            <Badge variant="gold">{formatLabel(post.project.stage)}</Badge>
          </Link>
        )}

        {/* Content */}
        <p className="text-sm text-[var(--bn-text)] leading-relaxed whitespace-pre-wrap">{post.content}</p>

        {/* Hashtags */}
        {post.hashtags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {post.hashtags.map((tag) => (
              <button
                key={tag}
                type="button"
                onClick={() => onHashtagClick?.(tag)}
                className="text-xs font-medium text-[var(--bn-teal-secondary)] hover:underline cursor-pointer"
              >
                #{tag}
              </button>
            ))}
          </div>
        )}

        {/* Links */}
        {(post.github_url || post.external_url) && (
          <div className="flex flex-wrap gap-2">
            {post.github_url && (
              <a
                href={post.github_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs hover:border-[var(--bn-teal)]"
              >
                <Github className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                Repository
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            )}
            {post.external_url && (
              <a
                href={post.external_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs hover:border-[var(--bn-teal)]"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                View Link
              </a>
            )}
          </div>
        )}

        {/* Media */}
        {post.media.length > 0 && (
          <div className={`grid gap-2 ${post.media.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {post.media.map((m) =>
              m.media_type === 'video' ? (
                <div key={m.id} className="relative rounded-xl overflow-hidden border border-[var(--bn-border)] bg-black">
                  <video
                    src={m.media_url}
                    controls
                    muted
                    playsInline
                    preload="metadata"
                    className="w-full max-h-96 object-cover"
                  />
                </div>
              ) : (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setViewerMedia({ url: m.media_url, type: 'image', caption: post.project?.title })}
                  className="block rounded-xl overflow-hidden border border-[var(--bn-border)] bg-[var(--bn-bg)] cursor-pointer group"
                >
                  <img
                    src={m.media_url}
                    alt={m.caption || 'Post media'}
                    loading="lazy"
                    className="w-full max-h-96 object-contain bg-[#14150F] group-hover:scale-[1.015] transition-transform duration-300"
                  />
                </button>
              )
            )}
          </div>
        )}

        {/* Action Bar (Like, Comment, Repost, Share, Bookmark) */}
        <div className="flex items-center justify-between pt-2 border-t border-[var(--bn-border-subtle)]">
          <div className="flex items-center gap-1 sm:gap-2">
            <motion.button
              type="button"
              whileHover={{ scale: 1.04 }}
              whileTap={{ scale: 0.8 }}
              onClick={handleLike}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                liked
                  ? 'bg-[#E47C83]/18 text-[#E47C83]'
                  : 'text-[var(--bn-text-muted)] hover:bg-[var(--bn-bg-secondary)] hover:text-[var(--bn-text)]'
              }`}
            >
              <motion.span animate={liked ? { scale: [1, 1.35, 1] } : { scale: 1 }} transition={{ duration: 0.28 }}>
                <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
              </motion.span>
              <span>{likesCount}</span>
            </motion.button>

            <button
              type="button"
              onClick={toggleComments}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--bn-text-muted)] hover:bg-[var(--bn-bg-secondary)] hover:text-[var(--bn-text)] cursor-pointer"
            >
              <MessageCircle className="w-4 h-4" />
              <span>{commentsCount}</span>
            </button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={handleRepost}
              className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                reposted
                  ? 'bg-[var(--bn-teal-tint)] text-[var(--bn-teal-secondary)]'
                  : 'text-[var(--bn-text-muted)] hover:bg-[var(--bn-bg-secondary)] hover:text-[var(--bn-text)]'
              }`}
              title="Repost"
            >
              <Repeat2 className="w-4 h-4" />
              <span>{repostsCount}</span>
            </motion.button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-medium text-[var(--bn-text-muted)] hover:bg-[var(--bn-bg-secondary)] hover:text-[var(--bn-text)] cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span className="hidden sm:inline">{sharesCount}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleBookmark}
            aria-label="Bookmark post"
            className={`p-2 rounded-xl cursor-pointer transition-colors ${
              bookmarked
                ? 'text-[var(--bn-gold)] bg-[var(--bn-gold-tint)]'
                : 'text-[var(--bn-text-muted)] hover:bg-[var(--bn-bg-secondary)]'
            }`}
          >
            <Bookmark className={`w-4 h-4 ${bookmarked ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Comments Section */}
        <AnimatePresence>
          {commentsOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="pt-2 border-t border-[var(--bn-border-subtle)] space-y-3 overflow-hidden"
            >
              {loadingComments ? (
                <p className="text-xs text-[var(--bn-text-muted)]">Loading comments...</p>
              ) : (
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                  {comments.map((c) => (
                    <div key={c.id} className="space-y-2">
                      <div className="p-2.5 rounded-xl bn-surface-secondary">
                        <div className="flex items-center justify-between gap-2">
                          <Link
                            to={`/profile/${c.author?.username}`}
                            className="text-xs font-semibold text-[var(--bn-text)] hover:text-[var(--bn-teal-secondary)]"
                          >
                            {c.author?.full_name}
                          </Link>
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] text-[var(--bn-text-muted)]">{timeAgo(c.created_at)}</span>
                            <button
                              type="button"
                              onClick={() => setReplyTo(c)}
                              className="text-[11px] text-[var(--bn-teal-secondary)] hover:underline cursor-pointer"
                            >
                              Reply
                            </button>
                          </div>
                        </div>
                        <p className="text-xs text-[var(--bn-text-secondary)] mt-1">{c.content}</p>
                      </div>
                      {c.replies && c.replies.length > 0 && (
                        <div className="pl-5 space-y-1.5 border-l border-[var(--bn-border)] ml-2">
                          {c.replies.map((r) => (
                            <div key={r.id} className="p-2 rounded-xl bn-surface-secondary">
                              <div className="flex items-center justify-between">
                                <Link
                                  to={`/profile/${r.author?.username}`}
                                  className="text-[11px] font-semibold text-[var(--bn-text)] hover:text-[var(--bn-teal-secondary)]"
                                >
                                  {r.author?.full_name}
                                </Link>
                                <span className="text-[10px] text-[var(--bn-text-muted)]">{timeAgo(r.created_at)}</span>
                              </div>
                              <p className="text-xs text-[var(--bn-text-secondary)] mt-0.5">{r.content}</p>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                  {comments.length === 0 && (
                    <p className="text-xs text-[var(--bn-text-muted)]">No comments yet. Start the discussion!</p>
                  )}
                </div>
              )}

              <form onSubmit={handleAddComment} className="space-y-1.5">
                {replyTo && (
                  <div className="flex items-center justify-between text-[11px] text-[var(--bn-teal-secondary)] px-2">
                    <span>Replying to {replyTo.author?.full_name}</span>
                    <button type="button" onClick={() => setReplyTo(null)} className="hover:underline cursor-pointer">
                      Cancel
                    </button>
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newComment}
                    onChange={(e) => setNewComment(e.target.value)}
                    placeholder={replyTo ? 'Write a reply...' : 'Add a thoughtful comment...'}
                    className="flex-1 rounded-xl bn-input px-3 py-2 text-xs"
                  />
                  <Button type="submit" size="sm" loading={postingComment}>
                    <Send className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>

      <MediaViewerModal
        open={Boolean(viewerMedia)}
        onClose={() => setViewerMedia(null)}
        mediaUrl={viewerMedia?.url || ''}
        mediaType={viewerMedia?.type}
        caption={viewerMedia?.caption}
      />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="post"
        targetId={post.id}
        targetLabel="post"
      />

      <ConfirmModal
        open={deleteOpen}
        onClose={() => !deleting && setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Post"
        message="Do you want to delete this post? This action cannot be undone."
        confirmLabel="Delete"
        danger
        loading={deleting}
      />
    </motion.div>
  );
}
