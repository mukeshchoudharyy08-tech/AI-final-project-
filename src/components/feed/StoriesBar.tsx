import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Heart, Image as ImageIcon, Plus, Sparkles, Trash2, Upload, X } from 'lucide-react';
import { projectsApi, storiesApi, uploadsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { Project, Story } from '../../types';
import { getInitials, timeAgo } from '../../utils/format';
import { Avatar, Button, ConfirmModal, Modal } from '../ui/Primitives';

const STORY_EMOJIS = ['🚀', '🔥', '💡', '👏'];

interface BurstParticle {
  id: string;
  symbol: string;
  startX: number;
  driftX: number;
  riseY: number;
  rotate: number;
  scale: number;
  duration: number;
}

export function StoriesBar() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [stories, setStories] = useState<Story[]>([]);
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);
  const [addOpen, setAddOpen] = useState(false);
  const [particles, setParticles] = useState<BurstParticle[]>([]);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteStory, setConfirmDeleteStory] = useState<Story | null>(null);

  const [mediaUrl, setMediaUrl] = useState('');
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [caption, setCaption] = useState('');
  const [projectId, setProjectId] = useState('');
  const [myProjects, setMyProjects] = useState<Project[]>([]);
  const [uploading, setUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    storiesApi.list().then((res) => setStories(res.stories)).catch(() => {});
  }, []);

  useEffect(() => {
    if (addOpen && user) {
      projectsApi.list({ owner_id: user.id, include_unpublished: '1' }).then((r) => setMyProjects(r.projects)).catch(() => {});
    }
  }, [addOpen, user?.id]);

  // Group stories by author: current user's stories live in the first ("Your Story") circle
  const { myStories, otherGroups, viewerSequence } = useMemo(() => {
    const mine: Story[] = [];
    const othersMap = new Map<string, { authorId: string; author: Story['author']; stories: Story[] }>();

    // Show each author's stories chronologically inside their group
    const chronological = [...stories].reverse();
    for (const s of chronological) {
      if (user && s.author_id === user.id) {
        mine.push(s);
      } else {
        const existing = othersMap.get(s.author_id);
        if (existing) {
          existing.stories.push(s);
        } else {
          othersMap.set(s.author_id, {
            authorId: s.author_id,
            author: s.author,
            stories: [s],
          });
        }
      }
    }

    const others = Array.from(othersMap.values());
    const sequence = [...mine, ...others.flatMap((g) => g.stories)];
    return { myStories: mine, otherGroups: others, viewerSequence: sequence };
  }, [stories, user]);

  const activeStory = viewerIndex !== null ? viewerSequence[viewerIndex] || null : null;

  // Stories belonging to the currently viewed author (for Instagram-style per-author progress bars)
  const activeAuthorStories = useMemo(() => {
    if (!activeStory) return [];
    return viewerSequence.filter((s) => s.author_id === activeStory.author_id);
  }, [activeStory, viewerSequence]);

  const activeAuthorStoryPos = activeStory
    ? activeAuthorStories.findIndex((s) => s.id === activeStory.id)
    : -1;

  // Auto-advance & keyboard navigation for Story Viewer (paused while confirming delete or adding)
  useEffect(() => {
    if (viewerIndex === null || confirmDeleteStory !== null || addOpen) return;
    const active = viewerSequence[viewerIndex];
    if (!active) return;

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setViewerIndex(null);
      else if (e.key === 'ArrowRight') {
        setViewerIndex((i) => (i !== null && i + 1 < viewerSequence.length ? i + 1 : null));
      } else if (e.key === 'ArrowLeft') {
        setViewerIndex((i) => (i !== null ? Math.max(0, i - 1) : null));
      }
    };
    window.addEventListener('keydown', onKey);

    const duration = active.media_type === 'video' ? 6000 : 5000;
    const timer = window.setTimeout(() => {
      if (viewerIndex + 1 < viewerSequence.length) setViewerIndex(viewerIndex + 1);
      else setViewerIndex(null);
    }, duration);

    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(timer);
    };
  }, [viewerIndex, viewerSequence, confirmDeleteStory, addOpen]);

  const handleFilePick = async (file: File) => {
    setUploading(true);
    try {
      const type = file.type.startsWith('video/') ? 'video' : 'image';
      const res = await uploadsApi.uploadFile(file);
      setMediaType(type);
      setMediaUrl(res.url);
      showToast('Story media ready!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const handleCreateStory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mediaUrl) {
      showToast('Please upload an image or short video for your story.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      const res = await storiesApi.create({
        media_url: mediaUrl,
        media_type: mediaType,
        caption,
        project_id: projectId || null,
      });
      setStories((prev) => [res.story, ...prev]);
      setAddOpen(false);
      setMediaUrl('');
      setCaption('');
      setProjectId('');
      showToast('Added to Your Story!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to publish story', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    setDeletingId(storyId);
    try {
      await storiesApi.remove(storyId);
      const nextStories = stories.filter((s) => s.id !== storyId);
      setStories(nextStories);
      setConfirmDeleteStory(null);
      showToast('Story deleted.', 'info');
      if (viewerSequence.length <= 1) {
        setViewerIndex(null);
      } else if (viewerIndex !== null && viewerIndex >= viewerSequence.length - 1) {
        setViewerIndex(Math.max(0, viewerSequence.length - 2));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to delete story', 'error');
    } finally {
      setDeletingId(null);
    }
  };

  const spawnBurst = (symbol: string, originRatio = 0.5) => {
    const batch: BurstParticle[] = Array.from({ length: 7 }).map((_, i) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2)}-${i}`,
      symbol,
      startX: (originRatio - 0.5) * 180 + (Math.random() - 0.5) * 32,
      driftX: (Math.random() - 0.5) * 90,
      riseY: -(130 + Math.random() * 120),
      rotate: (Math.random() - 0.5) * 36,
      scale: 0.9 + Math.random() * 0.55,
      duration: 0.78 + Math.random() * 0.35,
    }));
    setParticles((prev) => [...prev.slice(-21), ...batch]);
    const ids = new Set(batch.map((b) => b.id));
    window.setTimeout(() => {
      setParticles((prev) => prev.filter((p) => !ids.has(p.id)));
    }, 1250);
  };

  const handleReact = async (storyId: string, emoji: string, idx: number) => {
    if (!user) {
      setViewerIndex(null);
      navigate('/auth');
      return;
    }
    try {
      const res = await storiesApi.react(storyId, emoji);
      setStories((prev) => prev.map((s) => (s.id === storyId ? { ...s, reactions: res.reactions } : s)));
      if (res.added !== false) {
        spawnBurst(emoji, 0.18 + idx * 0.14);
      }
    } catch {
      // ignore
    }
  };

  const handleStoryLike = async (storyId: string) => {
    if (!user) {
      setViewerIndex(null);
      navigate('/auth');
      return;
    }
    try {
      const res = await storiesApi.toggleLike(storyId);
      setStories((prev) => prev.map((s) => (s.id === storyId ? { ...s, reactions: res.reactions } : s)));
      if (res.liked) {
        spawnBurst('❤️', 0.85);
      }
    } catch {
      // ignore
    }
  };

  const openStoryForAuthor = (firstStoryId: string) => {
    const idx = viewerSequence.findIndex((s) => s.id === firstStoryId);
    if (idx >= 0) setViewerIndex(idx);
  };

  const hasMyStories = myStories.length > 0;
  const isViewingOwnStory = Boolean(user && activeStory && activeStory.author_id === user.id);

  return (
    <>
      <div className="bn-surface rounded-2xl px-4 py-3.5">
        <div className="flex items-center gap-4 overflow-x-auto no-scrollbar py-0.5">
          {/* Unified "Your Story / Add Story" Circle — one slot for the signed-in user */}
          <div className="flex flex-col items-center gap-1.5 shrink-0 relative">
            <div className="relative">
              <motion.button
                type="button"
                whileHover={{ y: -2, scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => {
                  if (!user) return navigate('/auth');
                  if (hasMyStories) openStoryForAuthor(myStories[0].id);
                  else setAddOpen(true);
                }}
                aria-label={hasMyStories ? 'View Your Story' : 'Add Story'}
                className={`w-16 h-16 rounded-full p-[2.5px] flex items-center justify-center transition-shadow duration-200 hover:shadow-[0_0_16px_rgba(216,207,188,0.45)] cursor-pointer ${
                  hasMyStories
                    ? 'bn-story-ring'
                    : 'border-2 border-dashed border-[var(--bn-teal)]/60 hover:border-[var(--bn-teal-secondary)]'
                }`}
              >
                <div
                  className={`w-full h-full rounded-full flex items-center justify-center ${
                    hasMyStories ? 'p-[2.5px] bg-[var(--bn-card)]' : ''
                  }`}
                >
                  <div className="w-full h-full rounded-full overflow-hidden bg-[var(--bn-bg-secondary)] flex items-center justify-center">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt={user.full_name} className="w-full h-full object-cover" />
                    ) : (
                      <span className="text-sm font-bold text-[var(--bn-text-secondary)]">
                        {getInitials(user?.full_name || 'You')}
                      </span>
                    )}
                  </div>
                </div>
              </motion.button>
              <button
                type="button"
                onClick={() => (user ? setAddOpen(true) : navigate('/auth'))}
                aria-label="Add new story"
                title="Add new story"
                className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bn-teal-btn flex items-center justify-center border-2 border-[var(--bn-card)] shadow cursor-pointer hover:scale-110 transition-transform"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <span className="text-[11px] font-medium text-[var(--bn-text-secondary)] w-16 truncate text-center">
              {hasMyStories ? 'Your Story' : 'Add Story'}
            </span>
          </div>

          {/* One Concentric Circle Per Other Builder */}
          {otherGroups.map((group) => {
            const hasProject = group.stories.some((s) => Boolean(s.project_id));
            return (
              <motion.button
                key={group.authorId}
                type="button"
                whileHover={{ y: -2, scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => openStoryForAuthor(group.stories[0].id)}
                className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
              >
                <div
                  className={`w-16 h-16 rounded-full p-[2.5px] flex items-center justify-center transition-shadow duration-200 group-hover:shadow-[0_0_16px_rgba(216,207,188,0.42)] ${
                    hasProject ? 'bn-story-ring-featured' : 'bn-story-ring'
                  }`}
                >
                  <div className="w-full h-full rounded-full p-[2.5px] bg-[var(--bn-card)] flex items-center justify-center">
                    <div className="w-full h-full rounded-full overflow-hidden bg-[var(--bn-bg-secondary)] flex items-center justify-center">
                      {group.author?.avatar_url ? (
                        <img
                          src={group.author.avatar_url}
                          alt={group.author.full_name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-xs font-bold text-[#FFFBF4]">
                          {getInitials(group.author?.full_name || 'B')}
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] font-medium text-[var(--bn-text-secondary)] w-16 truncate text-center">
                  {group.author?.full_name?.split(' ')[0] || 'Builder'}
                </span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Full-Screen Full-Fit Story Viewer */}
      <AnimatePresence>
        {activeStory && viewerIndex !== null && (
          <div className="fixed inset-0 z-[85] flex items-center justify-center bg-[#0C0D0A]/94 backdrop-blur-md p-3 sm:p-6">
            <motion.div
              key={activeStory.id}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.22 }}
              className="relative w-full max-w-lg h-[84vh] max-h-[780px] rounded-3xl overflow-hidden bg-[#191A13] border border-[var(--bn-border)] shadow-2xl flex flex-col justify-between"
            >
              {activeStory.media_type === 'image' && (
                <img
                  src={activeStory.media_url}
                  alt=""
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 w-full h-full object-cover opacity-20 blur-2xl scale-110"
                />
              )}

              {/* Top Progress (scoped to current author's stories) + Header + Owner Delete/Add */}
              <div className="relative z-20 p-4 space-y-3 bg-gradient-to-b from-[#11120D]/92 to-transparent">
                <div className="flex gap-1.5">
                  {activeAuthorStories.map((s, idx) => (
                    <div key={s.id} className="h-1 flex-1 rounded-full bg-white/20 overflow-hidden">
                      <motion.div
                        initial={{ width: idx < activeAuthorStoryPos ? '100%' : '0%' }}
                        animate={{
                          width:
                            idx < activeAuthorStoryPos
                              ? '100%'
                              : idx === activeAuthorStoryPos
                                ? '100%'
                                : '0%',
                        }}
                        transition={{
                          duration: idx === activeAuthorStoryPos ? (s.media_type === 'video' ? 6 : 5) : 0,
                          ease: 'linear',
                        }}
                        className="h-full bg-gradient-to-r from-[#FFFBF4] via-[#D8CFBC] to-[#565449]"
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between gap-2">
                  <Link
                    to={`/profile/${activeStory.author?.username}`}
                    onClick={() => setViewerIndex(null)}
                    className="flex items-center gap-2.5 min-w-0"
                  >
                    <Avatar src={activeStory.author?.avatar_url} name={activeStory.author?.full_name || 'Builder'} size="sm" circle />
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-[#F7FAFC] truncate">
                        {isViewingOwnStory ? 'Your Story' : activeStory.author?.full_name}
                      </p>
                      <p className="text-[10px] text-[#A1A1AA]">{timeAgo(activeStory.created_at)}</p>
                    </div>
                  </Link>

                  <div className="flex items-center gap-1.5">
                    {isViewingOwnStory && (
                      <>
                        <button
                          type="button"
                          onClick={() => {
                            setViewerIndex(null);
                            setAddOpen(true);
                          }}
                          className="p-2 rounded-full bg-white/10 text-[#FAFAFA] hover:bg-white/25 cursor-pointer"
                          aria-label="Add another story"
                          title="Add another story"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={deletingId === activeStory.id}
                          onClick={() => setConfirmDeleteStory(activeStory)}
                          className="p-2 rounded-full bg-white/10 text-[#E47C83] hover:bg-[#E47C83]/25 cursor-pointer disabled:opacity-50"
                          aria-label="Delete story"
                          title="Delete this story"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setViewerIndex(null)}
                      className="p-2 rounded-full bg-white/10 text-[#F7FAFC] hover:bg-white/20 cursor-pointer"
                      aria-label="Close story viewer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Center Media Stage */}
              <div className="relative z-10 flex-1 min-h-0 flex items-center justify-center px-10 py-2">
                {activeStory.media_type === 'video' ? (
                  <video
                    src={activeStory.media_url}
                    autoPlay
                    muted
                    loop
                    playsInline
                    className="max-w-full max-h-full rounded-2xl object-contain shadow-xl bg-black"
                  />
                ) : (
                  <img
                    src={activeStory.media_url}
                    alt={activeStory.caption || 'Story'}
                    className="max-w-full max-h-full rounded-2xl object-contain shadow-xl"
                  />
                )}

                <button
                  type="button"
                  onClick={() => setViewerIndex(Math.max(0, viewerIndex - 1))}
                  disabled={viewerIndex === 0}
                  className="absolute left-2 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/45 text-white hover:bg-black/75 disabled:opacity-25 cursor-pointer"
                  aria-label="Previous story"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    viewerIndex + 1 < viewerSequence.length ? setViewerIndex(viewerIndex + 1) : setViewerIndex(null)
                  }
                  className="absolute right-2 top-1/2 -translate-y-1/2 z-20 p-2 rounded-full bg-black/45 text-white hover:bg-black/75 cursor-pointer"
                  aria-label="Next story"
                >
                  <ChevronRight className="w-5 h-5" />
                </button>
              </div>

              {/* Bottom Caption & Reactions + Story Like Heart */}
              <div className="relative z-20 p-4 space-y-2.5 bg-gradient-to-t from-[#050507]/95 via-[#050507]/75 to-transparent">
                <div className="pointer-events-none absolute inset-x-0 bottom-14 flex items-center justify-center overflow-visible z-30">
                  <AnimatePresence>
                    {particles.map((p) => (
                      <motion.span
                        key={p.id}
                        initial={{ opacity: 0, x: p.startX, y: 0, scale: 0.4, rotate: 0 }}
                        animate={{
                          opacity: [0, 1, 1, 0],
                          x: p.startX + p.driftX,
                          y: p.riseY,
                          scale: [0.4, p.scale, p.scale * 0.9],
                          rotate: p.rotate,
                        }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: p.duration, ease: 'easeOut' }}
                        className="absolute text-xl sm:text-2xl select-none drop-shadow-md"
                      >
                        {p.symbol}
                      </motion.span>
                    ))}
                  </AnimatePresence>
                </div>

                {activeStory.project_title && (
                  <Link
                    to={`/projects/${activeStory.project_id}`}
                    onClick={() => setViewerIndex(null)}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[var(--bn-gold-tint)] border border-[var(--bn-gold)]/50 text-[11px] font-semibold text-[#F2D69B]"
                  >
                    <Sparkles className="w-3 h-3" />
                    {activeStory.project_title}
                  </Link>
                )}
                {activeStory.caption && (
                  <p className="text-xs sm:text-sm text-[#F7FAFC] leading-snug">{activeStory.caption}</p>
                )}

                <div className="flex items-center justify-between gap-2 pt-0.5">
                  <div className="flex items-center gap-2">
                    {STORY_EMOJIS.map((emoji, idx) => {
                      const count = activeStory.reactions?.[emoji]?.length || 0;
                      const reacted = Boolean(user && activeStory.reactions?.[emoji]?.includes(user.id));
                      return (
                        <motion.button
                          key={emoji}
                          type="button"
                          whileTap={{ scale: 0.85 }}
                          onClick={() => handleReact(activeStory.id, emoji, idx)}
                          className={`px-3 py-1.5 rounded-full text-xs border cursor-pointer transition-colors ${
                            reacted
                              ? 'bg-white/25 border-white/60 text-white'
                              : 'bg-white/10 border-white/15 text-[#E4E4E7] hover:border-white/45'
                          }`}
                        >
                          {emoji} {count > 0 ? count : ''}
                        </motion.button>
                      );
                    })}
                  </div>

                  {(() => {
                    const heartUsers = activeStory.reactions?.['❤️'] || [];
                    const isHeartLiked = Boolean(user && heartUsers.includes(user.id));
                    return (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.82 }}
                        onClick={() => handleStoryLike(activeStory.id)}
                        aria-label="Like story"
                        className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border cursor-pointer transition-colors ${
                          isHeartLiked
                            ? 'bg-[#E47C83]/25 border-[#E47C83] text-[#F7FAFC]'
                            : 'bg-white/10 border-white/20 text-[#F7FAFC] hover:border-[#E47C83]/70'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 transition-transform ${
                            isHeartLiked ? 'fill-[#E47C83] text-[#E47C83] scale-110' : 'text-white'
                          }`}
                        />
                        {heartUsers.length > 0 && <span>{heartUsers.length}</span>}
                      </motion.button>
                    );
                  })()}
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Add Story Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Share a 24h Builder Story" maxWidth="max-w-md">
        <form onSubmit={handleCreateStory} className="space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleFilePick(f);
            }}
            className="p-5 rounded-2xl bn-surface-secondary border-2 border-dashed border-[var(--bn-border)] text-center space-y-2.5"
          >
            {mediaUrl ? (
              mediaType === 'video' ? (
                <video src={mediaUrl} controls muted className="w-full max-h-52 rounded-xl bg-black" />
              ) : (
                <img src={mediaUrl} alt="Story preview" className="w-full max-h-52 rounded-xl object-contain" />
              )
            ) : (
              <div className="flex flex-col items-center gap-2 py-4">
                <Upload className="w-7 h-7 text-[var(--bn-teal-secondary)]" />
                <p className="text-xs text-[var(--bn-text-muted)]">Drag & drop a screenshot or short demo clip</p>
              </div>
            )}
            <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bn-card)] border border-[var(--bn-border)] text-xs font-medium cursor-pointer hover:border-[var(--bn-teal)]">
              <ImageIcon className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
              {uploading ? 'Uploading...' : mediaUrl ? 'Replace Media' : 'Choose Image or Video'}
              <input
                type="file"
                accept="image/*,video/mp4,video/webm"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleFilePick(f);
                }}
              />
            </label>
          </div>

          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="What are you shipping right now?"
            className="w-full rounded-xl bn-input px-3 py-2 text-sm"
          />

          <select
            value={projectId}
            onChange={(e) => setProjectId(e.target.value)}
            className="w-full rounded-xl bn-input px-3 py-2 text-sm"
          >
            <option value="">Tag a project (optional)</option>
            {myProjects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.title}
              </option>
            ))}
          </select>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={submitting || uploading} disabled={!mediaUrl}>
              Publish Story
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteStory)}
        onClose={() => !deletingId && setConfirmDeleteStory(null)}
        onConfirm={() => confirmDeleteStory && handleDeleteStory(confirmDeleteStory.id)}
        title="Delete Story"
        message="Do you want to delete this story? This action cannot be undone."
        confirmLabel="Delete"
        danger
        loading={Boolean(deletingId)}
      />
    </>
  );
}
