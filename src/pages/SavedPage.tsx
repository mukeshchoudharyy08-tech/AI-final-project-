import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bookmark, Compass } from 'lucide-react';
import { postsApi, projectsApi } from '../services/api';
import type { Post, Project } from '../types';
import { formatLabel } from '../utils/format';
import { Avatar, Badge, Button, Card, EmptyState, SkeletonCard } from '../components/ui/Primitives';
import { PostCard } from '../components/feed/PostCard';

export function SavedPage() {
  const navigate = useNavigate();
  const [tab, setTab] = useState<'posts' | 'projects'>('posts');
  const [posts, setPosts] = useState<Post[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    Promise.all([
      postsApi.list({ bookmarked: '1', limit: '30' }),
      projectsApi.list({ saved: '1', limit: '30' }),
    ])
      .then(([pRes, prRes]) => {
        setPosts(pRes.posts);
        setProjects(prRes.projects);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold flex items-center gap-2">
          <Bookmark className="w-6 h-6 text-[var(--bn-gold)]" />
          Saved Collection
        </h1>
        <p className="text-xs sm:text-sm text-[var(--bn-text-muted)]">
          Bookmarked posts, reels, and saved startup projects in one place.
        </p>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('posts')}
          className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
            tab === 'posts' ? 'text-[#FFFBF4]' : 'bn-surface text-[var(--bn-text-secondary)] hover:border-[#D8CFBC]/45'
          }`}
        >
          {tab === 'posts' && (
            <motion.span
              layoutId="bn-saved-tab"
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="absolute inset-0 rounded-xl bn-teal-gradient border border-[#D8CFBC]/45 -z-0"
            />
          )}
          <span className="relative z-10">Saved Posts ({posts.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setTab('projects')}
          className={`relative px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
            tab === 'projects' ? 'text-[#FFFBF4]' : 'bn-surface text-[var(--bn-text-secondary)] hover:border-[#D8CFBC]/45'
          }`}
        >
          {tab === 'projects' && (
            <motion.span
              layoutId="bn-saved-tab"
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
              className="absolute inset-0 rounded-xl bn-teal-gradient border border-[#D8CFBC]/45 -z-0"
            />
          )}
          <span className="relative z-10">Saved Projects ({projects.length})</span>
        </button>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : tab === 'posts' ? (
        posts.length === 0 ? (
          <EmptyState
            icon={<Bookmark className="w-6 h-6" />}
            title="No bookmarked posts yet"
            description="Bookmark posts or reels from the feed to revisit them here."
            action={<Button onClick={() => navigate('/feed')}>Browse Home Feed</Button>}
          />
        ) : (
          <div className="space-y-4">
            {posts.map((p, idx) => (
              <PostCard key={p.id} post={p} index={idx} />
            ))}
          </div>
        )
      ) : projects.length === 0 ? (
        <EmptyState
          icon={<Compass className="w-6 h-6" />}
          title="No saved projects yet"
          description="Save startups or projects from Discover to track them here."
          action={<Button onClick={() => navigate('/projects')}>Discover Projects</Button>}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.map((proj) => (
            <Card key={proj.id} hover className="p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <Avatar src={proj.logo_url} name={proj.title} size="sm" />
                  <Link to={`/projects/${proj.id}`} className="font-display font-bold text-base hover:text-[var(--bn-teal-secondary)] truncate">
                    {proj.title}
                  </Link>
                </div>
                <Badge variant="gold">{formatLabel(proj.stage)}</Badge>
              </div>
              <p className="text-xs text-[var(--bn-text-muted)] line-clamp-2">{proj.tagline || proj.description}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
