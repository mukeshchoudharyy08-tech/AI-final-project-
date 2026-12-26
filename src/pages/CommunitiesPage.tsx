import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, MapPin, Plus, Search, Shield, Users } from 'lucide-react';
import { communitiesApi, postsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Community, Post } from '../types';
import { Avatar, Badge, Button, Card, EmptyState, Modal, SkeletonCard } from '../components/ui/Primitives';
import { PostCard } from '../components/feed/PostCard';

export function CommunitiesPage() {
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('all');
  const [createOpen, setCreateOpen] = useState(searchParams.get('create') === '1');

  const [selected, setSelected] = useState<Community | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [members, setMembers] = useState<Array<{ id: string; username: string; full_name: string; avatar_url: string; role: string }>>([]);
  const [newPostContent, setNewPostContent] = useState('');
  const [newPostType, setNewPostType] = useState<'discussion' | 'resource' | 'question'>('discussion');

  const loadCommunities = async () => {
    setLoading(true);
    try {
      const res = await communitiesApi.list({ q, category });
      setCommunities(res.communities);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCommunities();
  }, [category]);

  const openCommunity = async (comm: Community) => {
    setSelected(comm);
    const [pRes, mRes] = await Promise.all([
      postsApi.list({ community_id: comm.id, limit: '20' }),
      communitiesApi.members(comm.id),
    ]);
    setPosts(pRes.posts);
    setMembers(mRes.members as typeof members);
  };

  const handleToggleJoin = async (comm: Community) => {
    if (!user) return navigate('/auth');
    try {
      const res = await communitiesApi.toggleMembership(comm.id);
      setCommunities((prev) =>
        prev.map((c) => (c.id === comm.id ? { ...c, is_member: res.is_member, members_count: res.members_count } : c))
      );
      if (selected?.id === comm.id) {
        setSelected((s) => (s ? { ...s, is_member: res.is_member, members_count: res.members_count } : s));
      }
      showToast(res.is_member ? `Joined ${comm.name}!` : `Left ${comm.name}.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const handlePublishDiscussion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return navigate('/auth');
    if (!selected || !newPostContent.trim()) return;
    try {
      const res = await postsApi.create({
        content: newPostContent.trim(),
        post_type: newPostType,
        category: selected.category,
        community_id: selected.id,
      });
      setPosts((prev) => [res.post, ...prev]);
      setNewPostContent('');
      showToast('Published to community!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to publish', 'error');
    }
  };

  if (selected) {
    return (
      <div className="space-y-5 max-w-4xl mx-auto">
        <button
          type="button"
          onClick={() => setSelected(null)}
          className="inline-flex items-center gap-1.5 text-xs text-[var(--bn-teal-secondary)] hover:underline cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          All Communities
        </button>

        <Card className="p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="font-display text-2xl font-extrabold">{selected.name}</h1>
                <Badge variant="teal">{selected.category}</Badge>
                {selected.is_demo && <Badge variant="demo">Demo</Badge>}
              </div>
              <p className="text-sm text-[var(--bn-text-secondary)] mt-1">{selected.description}</p>
              <p className="text-xs text-[var(--bn-text-muted)] mt-2 flex items-center gap-3">
                <span>{selected.members_count} members</span>
                {selected.city && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                    {selected.city}
                  </span>
                )}
              </p>
            </div>
            <Button variant={selected.is_member ? 'secondary' : 'primary'} onClick={() => handleToggleJoin(selected)}>
              {selected.is_member ? 'Leave Community' : 'Join Community'}
            </Button>
          </div>
        </Card>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 space-y-4">
            {user && (
              <Card className="p-4">
                <form onSubmit={handlePublishDiscussion} className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--bn-teal-secondary)]">Share with {selected.name}</span>
                    <select
                      value={newPostType}
                      onChange={(e) => setNewPostType(e.target.value as typeof newPostType)}
                      className="rounded-lg bn-input px-2.5 py-1 text-xs"
                    >
                      <option value="discussion">Discussion</option>
                      <option value="resource">Resource</option>
                      <option value="question">Question</option>
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={newPostContent}
                    onChange={(e) => setNewPostContent(e.target.value)}
                    placeholder="Ask a question, share a helpful resource, or start a build discussion..."
                    className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={!newPostContent.trim()}>
                      Post to Community
                    </Button>
                  </div>
                </form>
              </Card>
            )}

            {posts.length === 0 ? (
              <EmptyState
                icon={<Users className="w-5 h-5" />}
                title="No community posts yet"
                description="Kick off a discussion, share a resource, or ask a question!"
              />
            ) : (
              posts.map((p, idx) => (
                <PostCard key={p.id} post={p} index={idx} onPostDeleted={() => setPosts((prev) => prev.filter((x) => x.id !== p.id))} />
              ))
            )}
          </div>

          <Card className="p-5 h-fit space-y-3">
            <h3 className="font-display font-bold text-sm">Members & Moderators ({members.length})</h3>
            <div className="space-y-2.5">
              {members.map((m) => (
                <Link key={m.id} to={`/profile/${m.username}`} className="flex items-center justify-between gap-2 hover:bg-[var(--bn-bg-secondary)] p-1.5 rounded-xl">
                  <div className="flex items-center gap-2 min-w-0">
                    <Avatar src={m.avatar_url} name={m.full_name} size="xs" />
                    <span className="text-xs font-medium truncate">{m.full_name}</span>
                  </div>
                  {m.role !== 'member' && (
                    <Badge variant="gold">
                      <Shield className="w-2.5 h-2.5" />
                      {m.role}
                    </Badge>
                  )}
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Communities & Circles</h1>
          <p className="text-xs sm:text-sm text-[var(--bn-text-muted)]">
            Join builders in Startup Builders, AI & ML, Robotics, College Innovators, and Product Design.
          </p>
        </div>
        <Button size="sm" onClick={() => (user ? setCreateOpen(true) : navigate('/auth'))}>
          <Plus className="w-4 h-4" />
          Create Community
        </Button>
      </div>

      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadCommunities();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[var(--bn-teal-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search communities..."
              className="w-full rounded-xl bn-input pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-xl bn-input px-3 py-2 text-xs"
          >
            <option value="all">All Topics</option>
            <option value="Startups">Startups</option>
            <option value="AI & ML">AI & ML</option>
            <option value="Robotics">Robotics</option>
            <option value="College">College</option>
            <option value="Design">Design</option>
            <option value="Open Source">Open Source</option>
          </select>
          <Button type="submit" size="sm">
            Search
          </Button>
        </form>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {communities.map((c) => (
            <Card key={c.id} hover className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <button
                      type="button"
                      onClick={() => openCommunity(c)}
                      className="font-display font-bold text-base hover:text-[var(--bn-teal-secondary)] text-left cursor-pointer"
                    >
                      {c.name}
                    </button>
                    <p className="text-xs text-[var(--bn-teal-secondary)]">
                      {c.category} {c.city ? `· ${c.city}` : ''}
                    </p>
                  </div>
                  {c.is_demo && <Badge variant="demo">Demo</Badge>}
                </div>
                <p className="text-xs text-[var(--bn-text-secondary)] line-clamp-2">{c.description}</p>
              </div>
              <div className="pt-3 border-t border-[var(--bn-border-subtle)] flex items-center justify-between text-xs">
                <span className="text-[var(--bn-text-muted)]">{c.members_count} members</span>
                <div className="flex gap-2">
                  <Button size="sm" variant="secondary" onClick={() => openCommunity(c)}>
                    Open
                  </Button>
                  <Button
                    size="sm"
                    variant={c.is_member ? 'outline' : 'primary'}
                    onClick={() => handleToggleJoin(c)}
                  >
                    {c.is_member ? 'Joined' : 'Join'}
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      <CreateCommunityModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false);
          loadCommunities();
        }}
      />
    </div>
  );
}

function CreateCommunityModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { showToast } = useToast();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Startups');
  const [city, setCity] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await communitiesApi.create({ name, description, category, city });
      showToast('Community created!', 'success');
      setName('');
      setDescription('');
      onCreated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to create community', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Create a Community" maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <input
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Community name (e.g., Navi Mumbai Robotics)"
          className="w-full rounded-xl bn-input px-3 py-2 text-sm"
        />
        <div className="grid grid-cols-2 gap-3">
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl bn-input px-3 py-2 text-sm">
            <option value="Startups">Startups</option>
            <option value="AI & ML">AI & ML</option>
            <option value="Robotics">Robotics</option>
            <option value="College">College</option>
            <option value="Design">Design</option>
            <option value="Open Source">Open Source</option>
          </select>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (optional)"
            className="rounded-xl bn-input px-3 py-2 text-sm"
          />
        </div>
        <textarea
          required
          minLength={10}
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What is this community focused on?"
          className="w-full rounded-xl bn-input px-3 py-2 text-sm"
        />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            Create
          </Button>
        </div>
      </form>
    </Modal>
  );
}
