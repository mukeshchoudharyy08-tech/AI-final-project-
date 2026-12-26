import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Bookmark,
  Briefcase,
  Compass,
  Heart,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { messagesApi, opportunitiesApi, profilesApi, projectsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Opportunity, Project, UserProfile } from '../types';
import { INDIAN_TECH_HUBS, PROJECT_CATEGORIES, PROJECT_STAGES } from '../utils/constants';
import { formatLabel } from '../utils/format';
import { Avatar, Badge, Button, Card, EmptyState, SkeletonCard } from '../components/ui/Primitives';

export function DiscoverPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [section, setSection] = useState<'projects' | 'people' | 'nearby'>('projects');
  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [stateFilter, setStateFilter] = useState('');
  const [country, setCountry] = useState('');
  const [category, setCategory] = useState('all');
  const [stage, setStage] = useState('all');
  const [workMode, setWorkMode] = useState('all');
  const [skill, setSkill] = useState('');
  const [sort, setSort] = useState<'recent' | 'popular'>('recent');
  const [savedOnly, setSavedOnly] = useState(false);

  const [projects, setProjects] = useState<Project[]>([]);
  const [people, setPeople] = useState<UserProfile[]>([]);
  const [nearbyOpps, setNearbyOpps] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = async () => {
    setLoading(true);
    try {
      if (section === 'projects') {
        const res = await projectsApi.list({
          q,
          city,
          state: stateFilter,
          country,
          category,
          stage,
          work_mode: workMode,
          skill,
          sort,
          saved: savedOnly ? '1' : '',
        });
        setProjects(res.projects);
      } else if (section === 'people') {
        const res = await profilesApi.list({
          q,
          city,
          state: stateFilter,
          country,
          skill,
        });
        setPeople(res.profiles);
      } else {
        const targetCity = city || user?.city || 'Navi Mumbai';
        const [projRes, pplRes, oppRes] = await Promise.all([
          projectsApi.list({ city: targetCity, state: stateFilter }),
          profilesApi.list({ city: targetCity, state: stateFilter }),
          opportunitiesApi.list({ city: targetCity, state: stateFilter }),
        ]);
        setProjects(projRes.projects);
        setPeople(pplRes.profiles);
        setNearbyOpps(oppRes.opportunities);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Discovery load failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [section, category, stage, workMode, sort, savedOnly]);

  const handleSaveProject = async (projId: string) => {
    if (!user) return navigate('/auth');
    try {
      const res = await projectsApi.toggleSave(projId);
      setProjects((prev) =>
        prev.map((p) => (p.id === projId ? { ...p, is_saved: res.saved, saves_count: res.saves_count } : p))
      );
      showToast(res.saved ? 'Project saved!' : 'Removed from saved projects.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save', 'error');
    }
  };

  const handleFollow = async (targetId: string) => {
    if (!user) return navigate('/auth');
    try {
      const res = await profilesApi.toggleFollow(targetId);
      setPeople((prev) =>
        prev.map((p) => (p.id === targetId ? { ...p, is_following: res.following } : p))
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to follow', 'error');
    }
  };

  const handleMessageUser = async (targetId: string) => {
    if (!user) return navigate('/auth');
    try {
      const res = await messagesApi.startDirectChat(targetId);
      navigate(`/messages?c=${res.conversation_id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot start chat', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Projects & Location Discovery</h1>
          <p className="text-xs sm:text-sm text-[var(--bn-text-muted)]">
            Discover startups, robotics builds, college innovations, and nearby collaborators.
          </p>
        </div>
        <Button size="sm" onClick={() => navigate('/create-project')}>
          <Plus className="w-4 h-4" />
          Publish Project
        </Button>
      </div>

      {/* Section Switcher */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSection('projects')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
            section === 'projects' ? 'bn-teal-gradient text-[#F7FAFC]' : 'bn-surface text-[var(--bn-text-secondary)]'
          }`}
        >
          <Sparkles className="w-4 h-4" />
          Startups & Projects
        </button>
        <button
          type="button"
          onClick={() => setSection('people')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
            section === 'people' ? 'bn-teal-gradient text-[#F7FAFC]' : 'bn-surface text-[var(--bn-text-secondary)]'
          }`}
        >
          <Users className="w-4 h-4" />
          Builders & Founders
        </button>
        <button
          type="button"
          onClick={() => setSection('nearby')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
            section === 'nearby' ? 'bn-teal-gradient text-[#F7FAFC]' : 'bn-surface text-[var(--bn-text-secondary)]'
          }`}
        >
          <MapPin className="w-4 h-4" />
          Location & Nearby
        </button>
      </div>

      {/* Quick City Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <span className="text-[11px] font-medium text-[var(--bn-text-muted)] shrink-0">Hubs:</span>
        <button
          type="button"
          onClick={() => {
            setCity('');
            setStateFilter('');
          }}
          className={`px-2.5 py-1 rounded-lg text-xs cursor-pointer shrink-0 border ${
            !city
              ? 'bg-[var(--bn-teal-tint)] border-[var(--bn-teal)] text-[var(--bn-teal-secondary)] font-semibold'
              : 'bn-surface-secondary text-[var(--bn-text-secondary)]'
          }`}
        >
          All / Remote
        </button>
        {INDIAN_TECH_HUBS.map((hub) => (
          <button
            key={hub.city}
            type="button"
            onClick={() => {
              setCity(hub.city);
              setStateFilter('');
            }}
            className={`px-2.5 py-1 rounded-lg text-xs cursor-pointer shrink-0 border ${
              city.toLowerCase() === hub.city.toLowerCase()
                ? 'bg-[var(--bn-teal-tint)] border-[var(--bn-teal)] text-[var(--bn-teal-secondary)] font-semibold'
                : 'bn-surface-secondary text-[var(--bn-text-secondary)] hover:border-[var(--bn-teal)]/50'
            }`}
          >
            {hub.city}
          </button>
        ))}
      </div>

      {/* Filters Panel */}
      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadData();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          <div className="relative">
            <Search className="w-4 h-4 text-[var(--bn-teal-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search keywords..."
              className="w-full rounded-xl bn-input pl-9 pr-3 py-2 text-xs"
            />
          </div>

          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City (e.g., Navi Mumbai, Pune)"
            className="rounded-xl bn-input px-3 py-2 text-xs"
          />

          <input
            type="text"
            value={stateFilter}
            onChange={(e) => setStateFilter(e.target.value)}
            placeholder="State (e.g., Maharashtra)"
            className="rounded-xl bn-input px-3 py-2 text-xs"
          />

          <input
            type="text"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="Skill (e.g., ROS2, React, Python)"
            className="rounded-xl bn-input px-3 py-2 text-xs"
          />

          {section === 'projects' && (
            <>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="rounded-xl bn-input px-3 py-2 text-xs"
              >
                <option value="all">All Categories</option>
                {PROJECT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>

              <select
                value={stage}
                onChange={(e) => setStage(e.target.value)}
                className="rounded-xl bn-input px-3 py-2 text-xs"
              >
                <option value="all">All Stages</option>
                {PROJECT_STAGES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>

              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value)}
                className="rounded-xl bn-input px-3 py-2 text-xs"
              >
                <option value="all">Remote & On-site</option>
                <option value="remote">Remote</option>
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
              </select>

              <div className="flex gap-2">
                <select
                  value={sort}
                  onChange={(e) => setSort(e.target.value as 'recent' | 'popular')}
                  className="flex-1 rounded-xl bn-input px-3 py-2 text-xs"
                >
                  <option value="recent">Recently Published</option>
                  <option value="popular">Most Popular</option>
                </select>
                {user && (
                  <button
                    type="button"
                    onClick={() => setSavedOnly((v) => !v)}
                    className={`px-3 py-2 rounded-xl text-xs border cursor-pointer ${
                      savedOnly ? 'bg-[var(--bn-gold-tint)] border-[var(--bn-gold)] text-[var(--bn-gold)]' : 'bn-surface-secondary'
                    }`}
                  >
                    Saved
                  </button>
                )}
              </div>
            </>
          )}

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => {
                setQ('');
                setCity('');
                setStateFilter('');
                setCountry('');
                setSkill('');
                setCategory('all');
                setStage('all');
                setWorkMode('all');
                setSavedOnly(false);
              }}
            >
              Reset
            </Button>
            <Button type="submit" size="sm">
              Apply Filters
            </Button>
          </div>
        </form>
      </Card>

      {/* Results */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : section === 'projects' ? (
        projects.length === 0 ? (
          <EmptyState
            icon={<Compass className="w-6 h-6" />}
            title="No projects match those filters"
            description="Try broadening your city, stage, or skill filters, or publish your own project."
            action={<Button onClick={() => navigate('/create-project')}>Create Project</Button>}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {projects.map((proj, idx) => (
              <motion.div
                key={proj.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: Math.min(idx * 0.04, 0.2) }}
              >
                <Card hover className="overflow-hidden h-full flex flex-col">
                  {proj.cover_url && (
                    <Link to={`/projects/${proj.id}`} className="block h-40 bg-[var(--bn-bg-secondary)] overflow-hidden group">
                      <img
                        src={proj.cover_url}
                        alt={proj.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      />
                    </Link>
                  )}
                  <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <Avatar src={proj.logo_url} name={proj.title} size="sm" />
                          <div className="min-w-0">
                            <Link
                              to={`/projects/${proj.id}`}
                              className="font-display font-bold text-base hover:text-[var(--bn-teal-secondary)] truncate block"
                            >
                              {proj.title}
                            </Link>
                            <p className="text-[11px] text-[var(--bn-text-muted)] truncate">
                              by {proj.owner?.full_name} · {formatLabel(proj.category)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <Badge variant="gold">{formatLabel(proj.stage)}</Badge>
                          {proj.is_demo && <Badge variant="demo">Demo</Badge>}
                        </div>
                      </div>

                      <p className="text-xs text-[var(--bn-text-secondary)] line-clamp-2 leading-relaxed">
                        {proj.tagline || proj.description}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {proj.tech_stack.slice(0, 4).map((t) => (
                          <Badge key={t} variant="teal">{t}</Badge>
                        ))}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-[var(--bn-border-subtle)] flex items-center justify-between text-xs">
                      <div className="flex flex-wrap items-center gap-3 text-[var(--bn-text-muted)]">
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                          {proj.city || 'Remote'}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5" />
                          {proj.team_size}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5" />
                          {proj.likes_count}
                        </span>
                        {(proj.open_positions_count || 0) > 0 && (
                          <span className="text-[var(--bn-teal-secondary)] font-semibold">
                            {proj.open_positions_count} roles
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSaveProject(proj.id)}
                          aria-label="Save project"
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            proj.is_saved
                              ? 'text-[var(--bn-gold)] bg-[var(--bn-gold-tint)]'
                              : 'text-[var(--bn-text-muted)] hover:bg-[var(--bn-bg-secondary)]'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${proj.is_saved ? 'fill-current' : ''}`} />
                        </button>
                        <Link
                          to={`/projects/${proj.id}`}
                          className="px-3 py-1.5 rounded-lg bn-teal-btn font-medium"
                        >
                          Inspect
                        </Link>
                      </div>
                    </div>
                  </div>
                </Card>
              </motion.div>
            ))}
          </div>
        )
      ) : section === 'people' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {people.map((person) => (
            <Card key={person.id} hover className="p-5 flex flex-col justify-between gap-4">
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Link to={`/profile/${person.username}`}>
                      <Avatar src={person.avatar_url} name={person.full_name} size="md" />
                    </Link>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <Link
                          to={`/profile/${person.username}`}
                          className="font-display font-bold text-sm hover:text-[var(--bn-teal-secondary)] truncate"
                        >
                          {person.full_name}
                        </Link>
                        {person.is_demo && <Badge variant="demo">Demo</Badge>}
                      </div>
                      <p className="text-xs text-[var(--bn-teal-secondary)]">@{person.username}</p>
                    </div>
                  </div>
                  <Badge variant="primary">{formatLabel(person.account_identity)}</Badge>
                </div>

                <p className="text-xs text-[var(--bn-text-secondary)] line-clamp-2">{person.headline || person.bio}</p>

                <div className="flex flex-wrap gap-1.5">
                  {person.skills.slice(0, 5).map((s) => (
                    <Badge key={s} variant="teal">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--bn-border-subtle)] flex items-center justify-between gap-2 text-xs">
                <span className="inline-flex items-center gap-1 text-[var(--bn-text-muted)]">
                  <MapPin className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                  {person.city ? `${person.city}${person.state ? `, ${person.state}` : ''}` : 'Location Hidden / Remote'}
                </span>
                <div className="flex gap-1.5">
                  {user?.id !== person.id && (
                    <>
                      <Button size="sm" variant="secondary" onClick={() => handleMessageUser(person.id)}>
                        <MessageSquare className="w-3.5 h-3.5" />
                      </Button>
                      <Button size="sm" variant={person.is_following ? 'secondary' : 'primary'} onClick={() => handleFollow(person.id)}>
                        {person.is_following ? 'Following' : 'Follow'}
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          <Card className="p-4 bn-surface-secondary flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <MapPin className="w-5 h-5 text-[var(--bn-teal-secondary)]" />
              <div>
                <p className="text-sm font-bold">Nearby Ecosystem: {city || user?.city || 'Navi Mumbai'}</p>
                <p className="text-xs text-[var(--bn-text-muted)]">
                  Exact home addresses and coordinates are never exposed. Showing city/state-level builders and startups.
                </p>
              </div>
            </div>
            <Button size="sm" variant="outline" onClick={() => navigate('/messages')}>
              Join City Chat Rooms
            </Button>
          </Card>

          <div className="space-y-3">
            <h2 className="font-display font-bold text-base">Nearby Builders ({people.length})</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {people.map((p) => (
                <Card key={p.id} className="p-4 space-y-2">
                  <div className="flex items-center gap-2.5">
                    <Avatar src={p.avatar_url} name={p.full_name} size="sm" />
                    <div className="min-w-0">
                      <Link to={`/profile/${p.username}`} className="text-sm font-semibold hover:text-[var(--bn-teal-secondary)] truncate block">
                        {p.full_name}
                      </Link>
                      <p className="text-[11px] text-[var(--bn-text-muted)] truncate">
                        {formatLabel(p.account_identity)} · {p.city}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--bn-text-secondary)] line-clamp-2">{p.headline}</p>
                </Card>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display font-bold text-base">Nearby Startups & Projects ({projects.length})</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {projects.map((pr) => (
                <Card key={pr.id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar src={pr.logo_url} name={pr.title} size="sm" />
                    <div className="min-w-0">
                      <Link to={`/projects/${pr.id}`} className="text-sm font-bold hover:text-[var(--bn-teal-secondary)] truncate block">
                        {pr.title}
                      </Link>
                      <p className="text-xs text-[var(--bn-text-muted)] truncate">{pr.tagline}</p>
                    </div>
                  </div>
                  <Badge variant="teal">{pr.city || 'Remote'}</Badge>
                </Card>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
              Nearby Opportunities ({nearbyOpps.length})
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {nearbyOpps.map((o) => (
                <Card key={o.id} className="p-4 space-y-1.5">
                  <Link to="/opportunities" className="text-sm font-bold hover:text-[var(--bn-teal-secondary)] block">
                    {o.title}
                  </Link>
                  <p className="text-xs text-[var(--bn-text-muted)]">
                    {o.project?.title} · {formatLabel(o.compensation_type)}{' '}
                    {o.compensation_amount ? `(${o.compensation_amount})` : ''}
                  </p>
                </Card>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
