import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Compass,
  FolderGit2,
  Hash,
  Image as ImageIcon,
  Layers,
  Rocket,
  Search,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react';
import { postsApi, projectsApi, uploadsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Post, Project } from '../types';
import { Avatar, Badge, Button, Card, EmptyState, SkeletonCard } from '../components/ui/Primitives';
import { PostCard } from '../components/feed/PostCard';
import { StoriesBar } from '../components/feed/StoriesBar';

type FeedTab = 'for_you' | 'following' | 'projects' | 'startups' | 'community';

export function FeedPage() {
  const [searchParams] = useSearchParams();
  const composeMode = searchParams.get('compose');
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<FeedTab>('for_you');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeHashtag, setActiveHashtag] = useState('');
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  // Composer state
  const [content, setContent] = useState('');
  const [postType, setPostType] = useState<Post['post_type']>(
    composeMode === 'reel' ? 'reel' : composeMode === 'progress' ? 'progress' : 'update'
  );
  const [category, setCategory] = useState('Startup');
  const [githubUrl, setGithubUrl] = useState('');
  const [projectId, setProjectId] = useState('');
  const [myProjects, setMyProjects] = useState<Project[]>([]);
  const [media, setMedia] = useState<Array<{ media_type: 'image' | 'video'; media_url: string }>>([]);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [publishing, setPublishing] = useState(false);

  useEffect(() => {
    if (composeMode === 'reel') setPostType('reel');
    else if (composeMode === 'progress') setPostType('progress');
  }, [composeMode]);

  const fetchPosts = async (nextPage = 1, append = false) => {
    if (!append) setLoading(true);
    try {
      const res = await postsApi.list({
        tab,
        q: searchQuery,
        hashtag: activeHashtag,
        page: String(nextPage),
        limit: '10',
      });
      setPosts((prev) => (append ? [...prev, ...res.posts] : res.posts));
      setHasMore(res.has_more);
      setPage(nextPage);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load feed', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPosts(1, false);
  }, [tab, activeHashtag]);

  useEffect(() => {
    if (user) {
      projectsApi.list({ owner_id: user.id, include_unpublished: '1' }).then((r) => setMyProjects(r.projects)).catch(() => {});
    }
  }, [user?.id]);

  const handleUploadMedia = async (file: File, type: 'image' | 'video') => {
    setUploadingMedia(true);
    try {
      const up = await uploadsApi.uploadFile(file);
      setMedia((prev) => [...prev, { media_type: type, media_url: up.url }]);
      if (type === 'video' && postType === 'update') setPostType('reel');
      showToast(`${type === 'video' ? 'Video' : 'Image'} attached!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadingMedia(false);
    }
  };

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('/auth');
    if (!content.trim()) return;
    setPublishing(true);
    try {
      const res = await postsApi.create({
        content: content.trim(),
        post_type: postType,
        category,
        project_id: projectId || null,
        github_url: githubUrl.trim(),
        media,
      });
      setPosts((prev) => [res.post, ...prev]);
      setContent('');
      setGithubUrl('');
      setProjectId('');
      setMedia([]);
      setPostType('update');
      showToast('Published to BUILDNEST feed!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to publish post', 'error');
    } finally {
      setPublishing(false);
    }
  };

  const tabs: Array<{ id: FeedTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'for_you', label: 'For You', icon: Sparkles },
    { id: 'following', label: 'Following', icon: Users },
    { id: 'projects', label: 'Projects', icon: FolderGit2 },
    { id: 'startups', label: 'Startups', icon: Rocket },
    { id: 'community', label: 'Community', icon: Compass },
  ];

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      {/* Compact Editorial Showcase Pulse Strip */}
      <motion.div
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="bn-surface rounded-2xl px-4 py-2.5 flex flex-wrap items-center justify-between gap-2"
      >
        <div className="flex items-center gap-2.5 text-xs">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--bn-teal)] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[var(--bn-teal)]" />
          </span>
          <span className="font-display font-semibold tracking-tight text-[var(--bn-text)]">
            Builder Showcase
          </span>
          <span className="hidden sm:inline text-[var(--bn-text-muted)]">
            — Where Ideas Meet <span className="font-editorial italic text-sm text-[var(--bn-teal-secondary)]">Builders</span>
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/projects')}
            className="text-[11px] font-medium px-2.5 py-1 rounded-lg bn-surface-secondary text-[var(--bn-text-secondary)] hover:border-[var(--bn-teal)]/50 transition-colors cursor-pointer"
          >
            Discover Startups
          </button>
          <button
            type="button"
            onClick={() => navigate('/opportunities')}
            className="text-[11px] font-medium px-2.5 py-1 rounded-lg bn-surface-secondary text-[var(--bn-teal-secondary)] hover:border-[var(--bn-teal)]/50 transition-colors cursor-pointer"
          >
            Open Roles
          </button>
        </div>
      </motion.div>

      {/* Stories Carousel */}
      <StoriesBar />

      {/* Inline Post Composer */}
      {user ? (
        <Card className="p-4 sm:p-5">
          <form
            onSubmit={handleCreatePost}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              const f = e.dataTransfer.files?.[0];
              if (f) handleUploadMedia(f, f.type.startsWith('video/') ? 'video' : 'image');
            }}
            className="space-y-3"
          >
            <div className="flex items-start gap-3">
              <Avatar src={user.avatar_url} name={user.full_name} size="md" />
              <textarea
                rows={3}
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="Share what you're building, drop a coding demo or screenshot, or announce a startup milestone... (#hashtags, @mentions)"
                className="flex-1 min-h-[92px] rounded-xl bn-input px-3.5 py-2.5 text-sm leading-relaxed resize-none"
              />
            </div>

            {media.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {media.map((m, idx) => (
                  <div key={idx} className="relative rounded-xl overflow-hidden border border-[var(--bn-border)] bg-black">
                    {m.media_type === 'video' ? (
                      <video src={m.media_url} muted playsInline className="w-full h-28 object-cover" />
                    ) : (
                      <img src={m.media_url} alt="Upload preview" className="w-full h-28 object-cover" />
                    )}
                    <button
                      type="button"
                      onClick={() => setMedia((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/70 text-white hover:bg-[var(--bn-error)] cursor-pointer"
                      aria-label="Remove attachment"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <select
                value={postType}
                onChange={(e) => setPostType(e.target.value as Post['post_type'])}
                className="rounded-xl bn-input px-3 py-1.5 text-xs"
              >
                <option value="update">Build Update</option>
                <option value="launch">Startup Launch</option>
                <option value="demo">Coding / Product Demo</option>
                <option value="progress">Progress Report</option>
                <option value="reel">Vertical Video / Reel</option>
                <option value="question">Question</option>
              </select>

              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl bn-input px-3 py-1.5 text-xs"
              >
                <option value="Startup">Startup</option>
                <option value="AI & ML">AI & ML</option>
                <option value="Robotics">Robotics</option>
                <option value="Web Dev">Web Dev</option>
                <option value="College Project">College Project</option>
                <option value="Design">Design</option>
                <option value="Open Source">Open Source</option>
              </select>

              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="rounded-xl bn-input px-3 py-1.5 text-xs"
              >
                <option value="">Tag project (optional)</option>
                {myProjects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs cursor-pointer hover:border-[var(--bn-teal)]">
                  <ImageIcon className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                  Image
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadMedia(f, 'image');
                    }}
                  />
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs cursor-pointer hover:border-[var(--bn-teal)]">
                  <Video className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                  Video / Reel
                  <input
                    type="file"
                    accept="video/mp4,video/webm"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadMedia(f, 'video');
                    }}
                  />
                </label>
                <input
                  type="url"
                  value={githubUrl}
                  onChange={(e) => setGithubUrl(e.target.value)}
                  placeholder="GitHub link (optional)"
                  className="rounded-xl bn-input px-3 py-1.5 text-xs w-44"
                />
              </div>

              <Button type="submit" size="sm" loading={publishing || uploadingMedia} disabled={!content.trim()}>
                Publish Post
              </Button>
            </div>
          </form>
        </Card>
      ) : (
        <Card className="p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div>
            <p className="font-display font-bold text-sm">Join the BUILDNEST Builder Network</p>
            <p className="text-xs text-[var(--bn-text-muted)]">
              Create an account to share progress logs, launch projects, and connect with collaborators.
            </p>
          </div>
          <Button size="sm" onClick={() => navigate('/auth?mode=signup')}>
            Create Free Account
          </Button>
        </Card>
      )}

      {/* Feed Category Tabs + Filter */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          {tabs.map((t) => {
            const Icon = t.icon;
            const active = tab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'text-[#FFFBF4]'
                    : 'bn-surface text-[var(--bn-text-secondary)] hover:border-[#D8CFBC]/45'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="bn-feed-tab-active"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="absolute inset-0 rounded-xl bn-teal-gradient border border-[#D8CFBC]/45 -z-0"
                  />
                )}
                <Icon className={`relative z-10 w-4 h-4 ${active ? 'text-[#D8CFBC]' : ''}`} />
                <span className="relative z-10">{t.label}</span>
              </button>
            );
          })}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchPosts(1, false);
          }}
          className="flex gap-2"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--bn-teal-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter feed by topic, #hashtag, or builder..."
              className="w-full rounded-xl bn-input pl-10 pr-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Filter
          </Button>
        </form>

        {activeHashtag && (
          <div className="flex items-center gap-2">
            <Badge variant="teal">
              <Hash className="w-3 h-3" />
              {activeHashtag}
            </Badge>
            <button
              type="button"
              onClick={() => setActiveHashtag('')}
              className="text-xs text-[var(--bn-text-muted)] hover:text-[var(--bn-text)] cursor-pointer"
            >
              Clear hashtag filter
            </button>
          </div>
        )}
      </div>

      {/* Feed List */}
      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : posts.length === 0 ? (
        <EmptyState
          icon={<Compass className="w-6 h-6" />}
          title="No posts match this view"
          description={
            tab === 'following'
              ? 'Follow builders from Explore to see their progress reports and project launches here.'
              : 'Try clearing your search or hashtag filter, or publish the first build update!'
          }
          action={
            <Button variant="secondary" onClick={() => navigate('/explore')}>
              <Layers className="w-4 h-4" />
              Explore Builders & Projects
            </Button>
          }
        />
      ) : (
        <div className="space-y-4">
          {posts.map((post, idx) => (
            <PostCard
              key={post.id}
              post={post}
              index={idx}
              onHashtagClick={(tag) => setActiveHashtag(tag)}
              onPostDeleted={() => setPosts((prev) => prev.filter((p) => p.id !== post.id))}
            />
          ))}

          {hasMore && (
            <div className="flex justify-center pt-2">
              <Button variant="secondary" onClick={() => fetchPosts(page + 1, true)}>
                Load More Updates
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
