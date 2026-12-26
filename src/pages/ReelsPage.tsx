import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  Bookmark,
  Film,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Send,
  Share2,
  Trash2,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { postsApi, profilesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Comment, Post } from '../types';
import { formatLabel } from '../utils/format';
import { Avatar, Badge, Button, Card, ConfirmModal, EmptyState, Modal, SkeletonCard } from '../components/ui/Primitives';

export function ReelsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [reels, setReels] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);

  const [commentsTarget, setCommentsTarget] = useState<Post | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [confirmDeleteReel, setConfirmDeleteReel] = useState<Post | null>(null);
  const [deletingReel, setDeletingReel] = useState(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const slideRefs = useRef<Array<HTMLDivElement | null>>([]);
  const wheelLockUntilRef = useRef(0);
  const prefersReduced = useReducedMotion();

  useEffect(() => {
    setLoading(true);
    postsApi
      .list({ tab: 'reels', limit: '20' })
      .then((res) => setReels(res.posts))
      .catch(() => showToast('Failed to load reels', 'error'))
      .finally(() => setLoading(false));
  }, []);

  // Track snapped reel via IntersectionObserver for smooth 2-finger trackpad / touch scroll
  useEffect(() => {
    const root = containerRef.current;
    if (!root || reels.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && entry.intersectionRatio >= 0.55) {
            const idx = Number(entry.target.getAttribute('data-reel-index'));
            if (!Number.isNaN(idx)) setActiveIndex(idx);
          }
        }
      },
      { root, threshold: [0.55] }
    );

    slideRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [reels.length]);

  const scrollToSlide = (idx: number) => {
    const clamped = Math.max(0, Math.min(reels.length - 1, idx));
    setActiveIndex(clamped);
    slideRefs.current[clamped]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  // Smooth one-reel-per-swipe wheel/trackpad snapping with non-passive listener (no console warnings)
  useEffect(() => {
    const root = containerRef.current;
    if (!root || reels.length === 0) return;

    const onWheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 16) return;
      e.preventDefault();
      const now = Date.now();
      if (now < wheelLockUntilRef.current) return;
      wheelLockUntilRef.current = now + 420;
      if (e.deltaY > 0 && activeIndex < reels.length - 1) {
        scrollToSlide(activeIndex + 1);
      } else if (e.deltaY < 0 && activeIndex > 0) {
        scrollToSlide(activeIndex - 1);
      }
    };

    root.addEventListener('wheel', onWheel, { passive: false });
    return () => root.removeEventListener('wheel', onWheel);
  }, [activeIndex, reels.length]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        scrollToSlide(activeIndex - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [activeIndex, reels.length]);

  const handleLike = async (post: Post, idx: number) => {
    if (!user) return navigate('/auth');
    const res = await postsApi.toggleLike(post.id);
    setReels((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, is_liked: res.liked, likes_count: res.likes_count } : r))
    );
  };

  const handleBookmark = async (post: Post, idx: number) => {
    if (!user) return navigate('/auth');
    const res = await postsApi.toggleBookmark(post.id);
    setReels((prev) => prev.map((r, i) => (i === idx ? { ...r, is_bookmarked: res.bookmarked } : r)));
    showToast(res.bookmarked ? 'Reel saved!' : 'Removed from saved.', 'info');
  };

  const handleFollow = async (post: Post, idx: number) => {
    if (!user) return navigate('/auth');
    const res = await profilesApi.toggleFollow(post.author_id);
    setReels((prev) =>
      prev.map((r, i) => (i === idx ? { ...r, is_following_author: res.following } : r))
    );
  };

  const handleShare = async (post: Post) => {
    await postsApi.share(post.id);
    await navigator.clipboard?.writeText(`${window.location.origin}/reels?id=${post.id}`).catch(() => {});
    showToast('Reel link copied!', 'success');
  };

  const openComments = async (post: Post) => {
    setCommentsTarget(post);
    const res = await postsApi.getComments(post.id);
    setComments(res.comments);
  };

  const submitComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('/auth');
    if (!commentsTarget || !commentText.trim()) return;
    const res = await postsApi.addComment(commentsTarget.id, commentText.trim());
    setComments((prev) => [...prev, res.comment]);
    setReels((prev) =>
      prev.map((r) => (r.id === commentsTarget.id ? { ...r, comments_count: r.comments_count + 1 } : r))
    );
    setCommentText('');
  };

  const handleDeleteReel = async () => {
    if (!confirmDeleteReel) return;
    setDeletingReel(true);
    try {
      await postsApi.remove(confirmDeleteReel.id);
      const next = reels.filter((r) => r.id !== confirmDeleteReel.id);
      setReels(next);
      setActiveIndex((idx) => Math.max(0, Math.min(idx, next.length - 1)));
      setConfirmDeleteReel(null);
      showToast('Reel deleted.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete reel', 'error');
    } finally {
      setDeletingReel(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto">
        <SkeletonCard />
      </div>
    );
  }

  const current = reels[activeIndex] || null;

  if (!current) {
    return (
      <EmptyState
        icon={<Film className="w-6 h-6" />}
        title="No demo reels yet"
        description="Upload a short coding, robotics, or startup demo video to share with builders."
        action={
          <Button onClick={() => navigate('/feed?compose=reel')}>
            <Plus className="w-4 h-4" />
            Upload Reel
          </Button>
        }
      />
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Project Reels & Demos</h1>
          <p className="text-xs sm:text-sm text-[var(--bn-text-muted)]">
            Scroll or swipe vertically through robotics demos, startup pitches, and live coding showcases.
          </p>
        </div>
        <Button size="sm" onClick={() => navigate('/feed?compose=reel')}>
          <Plus className="w-4 h-4" />
          Upload Reel
        </Button>
      </div>

      <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-6">
        {/* Scroll-Snap Vertical Feed Container with Instagram-like card spacing & spring transitions */}
        <div
          ref={containerRef}
          aria-label="Vertical reels feed"
          className="w-full max-w-[404px] h-[76vh] min-h-[540px] max-h-[780px] overflow-y-auto snap-y snap-mandatory scroll-smooth no-scrollbar rounded-3xl p-2 space-y-4 bg-[#11120D] border border-[var(--bn-border)] shadow-2xl"
        >
          {reels.map((reel, idx) => (
            <ReelSlide
              key={reel.id}
              reel={reel}
              index={idx}
              isActive={idx === activeIndex}
              muted={muted}
              prefersReduced={Boolean(prefersReduced)}
              isOwn={Boolean(user && (user.id === reel.author_id || user.role === 'admin'))}
              onToggleMute={() => setMuted((m) => !m)}
              onLike={() => handleLike(reel, idx)}
              onBookmark={() => handleBookmark(reel, idx)}
              onFollow={() => handleFollow(reel, idx)}
              onShare={() => handleShare(reel)}
              onComment={() => openComments(reel)}
              onDelete={() => setConfirmDeleteReel(reel)}
              slideRef={(el) => {
                slideRefs.current[idx] = el;
              }}
            />
          ))}
        </div>

        {/* Subtle Vertical Progress Dots + Project Details Sidebar */}
        <div className="hidden lg:flex items-start gap-4">
          <div className="flex flex-col items-center gap-2 pt-4">
            {reels.map((r, idx) => (
              <button
                key={r.id}
                type="button"
                onClick={() => scrollToSlide(idx)}
                aria-label={`Jump to reel ${idx + 1}`}
                className={`w-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? 'h-7 bg-[var(--bn-teal-secondary)]'
                    : 'h-2 bg-[var(--bn-border)] hover:bg-[var(--bn-text-muted)]'
                }`}
              />
            ))}
          </div>

          <Card className="flex flex-col justify-between p-5 w-72 space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-base">About This Demo</h2>
                <span className="text-[11px] font-mono text-[var(--bn-text-muted)]">
                  {activeIndex + 1} / {reels.length}
                </span>
              </div>
              <p className="text-xs text-[var(--bn-text-secondary)] leading-relaxed">{current.content}</p>
              {current.project && (
                <div className="p-3.5 rounded-xl bn-surface-secondary space-y-1.5">
                  <p className="text-xs font-bold text-[var(--bn-teal-secondary)]">{current.project.title}</p>
                  <p className="text-xs text-[var(--bn-text-muted)]">{current.project.tagline}</p>
                  <Link
                    to={`/projects/${current.project.id}`}
                    className="text-xs font-semibold text-[var(--bn-gold)] hover:underline block pt-1"
                  >
                    Open Project Page →
                  </Link>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold text-[var(--bn-text-muted)]">Scroll Queue (2-finger swipe)</p>
              {reels.map((r, idx) => (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => scrollToSlide(idx)}
                  className={`w-full text-left p-2.5 rounded-xl text-xs cursor-pointer transition-colors ${
                    idx === activeIndex
                      ? 'bn-teal-gradient text-[#F7FAFC]'
                      : 'bn-surface-secondary hover:border-[var(--bn-teal)]/50'
                  }`}
                >
                  <p className="font-semibold truncate">{r.project?.title || r.author?.full_name}</p>
                  <p className="text-[11px] opacity-75 truncate">{r.content}</p>
                </button>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <Modal open={Boolean(commentsTarget)} onClose={() => setCommentsTarget(null)} title="Reel Comments" maxWidth="max-w-md">
        <div className="space-y-3">
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {comments.length === 0 ? (
              <p className="text-xs text-[var(--bn-text-muted)]">No comments yet. Be the first!</p>
            ) : (
              comments.map((c) => (
                <div key={c.id} className="p-2.5 rounded-xl bn-surface-secondary">
                  <p className="text-xs font-semibold">{c.author?.full_name}</p>
                  <p className="text-xs text-[var(--bn-text-secondary)] mt-0.5">{c.content}</p>
                </div>
              ))
            )}
          </div>
          <form onSubmit={submitComment} className="flex gap-2">
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Add a comment..."
              className="flex-1 rounded-xl bn-input px-3 py-2 text-xs"
            />
            <Button type="submit" size="sm">
              <Send className="w-3.5 h-3.5" />
            </Button>
          </form>
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteReel)}
        onClose={() => !deletingReel && setConfirmDeleteReel(null)}
        onConfirm={handleDeleteReel}
        title="Delete Reel"
        message="Do you want to delete this reel? This action cannot be undone."
        confirmLabel="Delete"
        danger
        loading={deletingReel}
      />
    </div>
  );
}

function ReelSlide({
  reel,
  index,
  isActive,
  muted,
  prefersReduced,
  isOwn,
  onToggleMute,
  onLike,
  onBookmark,
  onFollow,
  onShare,
  onComment,
  onDelete,
  slideRef,
}: {
  reel: Post;
  index: number;
  isActive: boolean;
  muted: boolean;
  prefersReduced: boolean;
  isOwn: boolean;
  onToggleMute: () => void;
  onLike: () => void;
  onBookmark: () => void;
  onFollow: () => void;
  onShare: () => void;
  onComment: () => void;
  onDelete: () => void;
  slideRef: (el: HTMLDivElement | null) => void;
}) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [playing, setPlaying] = useState(true);
  const [heartBurstKey, setHeartBurstKey] = useState(0);
  const videoMedia = reel.media.find((m) => m.media_type === 'video') || reel.media[0];

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (isActive) {
      v.play().then(() => setPlaying(true)).catch(() => {});
    } else {
      v.pause();
      setPlaying(false);
    }
  }, [isActive]);

  const togglePlay = () => {
    const v = videoRef.current;
    if (!v) {
      setPlaying((p) => !p);
      return;
    }
    if (v.paused) {
      v.play().catch(() => {});
      setPlaying(true);
    } else {
      v.pause();
      setPlaying(false);
    }
  };

  const handleDoubleTapLike = () => {
    setHeartBurstKey((k) => k + 1);
    if (!reel.is_liked) {
      onLike();
    }
  };

  return (
    <div
      ref={slideRef}
      data-reel-index={index}
      className="w-full h-[calc(100%-4px)] snap-center snap-always flex items-center justify-center shrink-0"
    >
      <motion.div
        initial={false}
        animate={
          prefersReduced
            ? { opacity: isActive ? 1 : 0.6 }
            : isActive
              ? { scale: 1, opacity: 1, y: 0 }
              : { scale: 0.92, opacity: 0.42, y: 12 }
        }
        transition={{ type: 'spring', stiffness: 260, damping: 24 }}
        onDoubleClick={handleDoubleTapLike}
        className="relative w-full h-full rounded-3xl overflow-hidden bg-[#181912] border border-[var(--bn-border)] flex flex-col justify-between shadow-xl select-none"
      >
        {videoMedia?.media_type === 'video' ? (
          <video
            ref={videoRef}
            src={videoMedia.media_url}
            loop
            muted={muted}
            playsInline
            onClick={togglePlay}
            className="absolute inset-0 w-full h-full object-cover cursor-pointer"
          />
        ) : (
          <motion.img
            src={videoMedia?.media_url}
            alt={reel.content}
            onClick={togglePlay}
            animate={
              isActive && playing && !prefersReduced
                ? { scale: [1, 1.055, 1.015], y: [0, -6, 2] }
                : { scale: 1, y: 0 }
            }
            transition={
              isActive && playing && !prefersReduced
                ? { duration: 10, repeat: Infinity, repeatType: 'reverse', ease: 'easeInOut' }
                : { duration: 0.3 }
            }
            className="absolute inset-0 w-full h-full object-contain cursor-pointer"
          />
        )}

        {/* Double-Tap Heart Burst Overlay (Instagram Reels style) */}
        <AnimatePresence>
          {heartBurstKey > 0 && (
            <motion.div
              key={heartBurstKey}
              initial={{ opacity: 0, scale: 0.35, rotate: -14 }}
              animate={{ opacity: [0, 1, 1, 0], scale: [0.35, 1.25, 1, 1.4], rotate: [-14, 6, 0, 8] }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.72, ease: 'easeOut' }}
              className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center"
            >
              <Heart className="w-20 h-20 fill-[#E47C83] text-[#E47C83] drop-shadow-[0_8px_24px_rgba(228,124,131,0.58)]" />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Top Controls + Live Motion Indicator */}
        <div className="relative z-20 p-4 flex items-center justify-between bg-gradient-to-b from-[#11120D]/88 to-transparent">
          <div className="flex items-center gap-2">
            <Badge variant="gold">{reel.category}</Badge>
            {isActive && playing && !prefersReduced && (
              <span className="inline-flex items-end gap-0.5 h-3.5 px-2 py-1 rounded-full bg-[#26271F]/80 border border-[#D8CFBC]/25">
                {[0, 1, 2].map((bar) => (
                  <motion.span
                    key={bar}
                    animate={{ height: ['35%', '100%', '45%'] }}
                    transition={{
                      duration: 0.75 + bar * 0.15,
                      repeat: Infinity,
                      repeatType: 'reverse',
                      delay: bar * 0.12,
                    }}
                    className="w-[2.5px] rounded-full bg-[#D8CFBC]"
                  />
                ))}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlay}
              className="p-2 rounded-full bg-black/45 text-white hover:bg-black/70 cursor-pointer"
              aria-label={playing ? 'Pause video' : 'Play video'}
            >
              {playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              className="p-2 rounded-full bg-black/45 text-white hover:bg-black/70 cursor-pointer"
              aria-label={muted ? 'Unmute' : 'Mute'}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            {isOwn && (
              <button
                type="button"
                onClick={onDelete}
                className="p-2 rounded-full bg-black/45 text-[#E47C83] hover:bg-[#E47C83]/25 cursor-pointer"
                aria-label="Delete reel"
                title="Delete this reel"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Right Floating Action Rail */}
        <motion.div
          initial={false}
          animate={isActive ? { opacity: 1, x: 0 } : { opacity: 0.25, x: 10 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="absolute right-3 bottom-28 z-30 flex flex-col items-center gap-3"
        >
          <motion.button
            type="button"
            whileTap={{ scale: 0.8 }}
            onClick={() => {
              if (!reel.is_liked) setHeartBurstKey((k) => k + 1);
              onLike();
            }}
            className="flex flex-col items-center gap-0.5 text-white cursor-pointer"
          >
            <span
              className={`p-2.5 rounded-full backdrop-blur-md border transition-colors ${
                reel.is_liked ? 'bg-[var(--bn-error)] border-[var(--bn-error)]' : 'bg-black/45 border-white/20'
              }`}
            >
              <Heart className={`w-5 h-5 ${reel.is_liked ? 'fill-current' : ''}`} />
            </span>
            <span className="text-[11px] font-semibold">{reel.likes_count}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={onComment}
            className="flex flex-col items-center gap-0.5 text-white cursor-pointer"
          >
            <span className="p-2.5 rounded-full bg-black/45 backdrop-blur-md border border-white/20">
              <MessageCircle className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-semibold">{reel.comments_count}</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={onBookmark}
            className="flex flex-col items-center gap-0.5 text-white cursor-pointer"
          >
            <span
              className={`p-2.5 rounded-full backdrop-blur-md border transition-colors ${
                reel.is_bookmarked ? 'bg-[#D8CFBC] text-[#11120D] border-[#D8CFBC]' : 'bg-[#26271F]/80 border-[#D8CFBC]/25'
              }`}
            >
              <Bookmark className={`w-5 h-5 ${reel.is_bookmarked ? 'fill-current' : ''}`} />
            </span>
            <span className="text-[11px] font-semibold">Save</span>
          </motion.button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.85 }}
            onClick={onShare}
            className="flex flex-col items-center gap-0.5 text-white cursor-pointer"
          >
            <span className="p-2.5 rounded-full bg-black/45 backdrop-blur-md border border-white/20">
              <Share2 className="w-5 h-5" />
            </span>
            <span className="text-[11px] font-semibold">Share</span>
          </motion.button>
        </motion.div>

        {/* Bottom Creator Overlay */}
        <motion.div
          initial={false}
          animate={isActive ? { opacity: 1, y: 0 } : { opacity: 0.3, y: 14 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          className="relative z-20 p-4 pr-16 space-y-2 bg-gradient-to-t from-[#11120D]/95 via-[#11120D]/72 to-transparent"
        >
          <div className="flex items-center gap-2.5">
            <Link to={`/profile/${reel.author?.username}`}>
              <Avatar src={reel.author?.avatar_url} name={reel.author?.full_name || 'Creator'} size="sm" circle />
            </Link>
            <div className="min-w-0 flex-1">
              <Link
                to={`/profile/${reel.author?.username}`}
                className="text-xs font-bold text-[#FFFBF4] hover:text-[#D8CFBC] truncate block"
              >
                @{reel.author?.username}
              </Link>
              <p className="text-[10px] text-[#9E9B8B] truncate">{reel.city || 'India'}</p>
            </div>
            {!isOwn && (
              <Button size="sm" variant={reel.is_following_author ? 'secondary' : 'primary'} onClick={onFollow}>
                {reel.is_following_author ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                {reel.is_following_author ? 'Following' : 'Follow'}
              </Button>
            )}
          </div>

          <p className="text-xs text-[#FFFBF4] line-clamp-3 leading-snug">{reel.content}</p>

          {reel.project && (
            <Link
              to={`/projects/${reel.project.id}`}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-[#1F2018]/90 border border-[#D8CFBC]/25 text-[11px] text-[#FFFBF4] hover:border-[#D8CFBC]"
            >
              <span className="font-semibold text-[#D8CFBC]">{reel.project.title}</span>
              <span>· {formatLabel(reel.project.stage)}</span>
            </Link>
          )}
        </motion.div>
      </motion.div>
    </div>
  );
}
