import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Briefcase,
  Compass,
  Cpu,
  Flame,
  Globe,
  MapPin,
  Rocket,
  Search,
  Sparkles,
  Users,
} from 'lucide-react';
import { communitiesApi, opportunitiesApi, profilesApi, projectsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import type { Community, Opportunity, Project, UserProfile } from '../types';
import { PROJECT_CATEGORIES, PROJECT_STAGES } from '../utils/constants';
import { formatLabel } from '../utils/format';
import { Avatar, Badge, Button, Card, SkeletonCard } from '../components/ui/Primitives';

const TECH_CATEGORIES = [
  { id: 'ai_ml', label: 'AI & Machine Learning', icon: Sparkles },
  { id: 'robotics_hardware', label: 'Robotics & Hardware', icon: Cpu },
  { id: 'startup', label: 'Startups', icon: Rocket },
  { id: 'web_development', label: 'Web & Cloud', icon: Globe },
  { id: 'open_source', label: 'Open Source', icon: Flame },
  { id: 'college_project', label: 'College Innovators', icon: Users },
];

export function ExplorePage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [q, setQ] = useState('');
  const [city, setCity] = useState('');
  const [skill, setSkill] = useState('');
  const [category, setCategory] = useState('all');
  const [stage, setStage] = useState('all');
  const [workMode, setWorkMode] = useState('all');
  const [sort, setSort] = useState<'popular' | 'recent'>('popular');

  const [trendingBuilders, setTrendingBuilders] = useState<UserProfile[]>([]);
  const [popularProjects, setPopularProjects] = useState<Project[]>([]);
  const [newStartups, setNewStartups] = useState<Project[]>([]);
  const [nearbyInnovators, setNearbyInnovators] = useState<UserProfile[]>([]);
  const [featuredOpps, setFeaturedOpps] = useState<Opportunity[]>([]);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);

  const loadExplore = async () => {
    setLoading(true);
    try {
      const [pplRes, popRes, newRes, nearRes, oppRes, commRes] = await Promise.all([
        profilesApi.list({ q, city, skill, limit: '6' }),
        projectsApi.list({ q, city, skill, category, stage, work_mode: workMode, sort, limit: '6' }),
        projectsApi.list({ category: 'startup', sort: 'recent', limit: '4' }),
        profilesApi.list({ city: city || user?.city || 'Navi Mumbai', limit: '4' }),
        opportunitiesApi.list({ q, city, skill, work_mode: workMode, status: 'open' }),
        communitiesApi.list({ q }),
      ]);
      setTrendingBuilders(pplRes.profiles);
      setPopularProjects(popRes.projects);
      setNewStartups(newRes.projects);
      setNearbyInnovators(nearRes.profiles);
      setFeaturedOpps(oppRes.opportunities.slice(0, 4));
      setCommunities(commRes.communities.slice(0, 4));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExplore();
  }, [category, stage, workMode, sort]);

  return (
    <div className="space-y-7">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold flex items-center gap-2">
            <Compass className="w-6 h-6 text-[var(--bn-teal-secondary)]" />
            Explore BUILDNEST
          </h1>
          <p className="text-xs sm:text-sm text-[var(--bn-text-muted)]">
            Discover trending builders, startups, technology categories, nearby innovators, and live opportunities.
          </p>
        </div>
        <Button size="sm" className="whitespace-nowrap shrink-0" onClick={() => navigate('/projects')}>
          Browse All Projects
        </Button>
      </div>

      {/* Category Tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {TECH_CATEGORIES.map((cat) => {
          const Icon = cat.icon;
          const active = category === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(active ? 'all' : cat.id)}
              className={`p-3.5 rounded-2xl border text-left transition-all cursor-pointer ${
                active
                  ? 'bn-teal-gradient border-white/20'
                  : 'bn-surface hover:border-[var(--bn-teal)]/55'
              }`}
            >
              <Icon className={`w-5 h-5 mb-2 ${active ? 'text-[#F0D39A]' : 'text-[var(--bn-teal-secondary)]'}`} />
              <p className="text-xs font-bold leading-snug">{cat.label}</p>
            </button>
          );
        })}
      </div>

      {/* Filter Bar */}
      <Card className="p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadExplore();
          }}
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5"
        >
          <div className="relative sm:col-span-2 lg:col-span-5 min-w-0">
            <Search className="w-4 h-4 text-[var(--bn-teal-secondary)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search builders, projects, tech..."
              className="w-full min-w-0 rounded-xl bn-input pl-9 pr-3 py-2 text-xs"
            />
          </div>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Location (city)"
            className="w-full min-w-0 lg:col-span-3 rounded-xl bn-input px-3 py-2 text-xs"
          />
          <input
            type="text"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
            placeholder="Skill (ROS2, React)"
            className="w-full min-w-0 lg:col-span-4 rounded-xl bn-input px-3 py-2 text-xs"
          />
          <select
            value={stage}
            onChange={(e) => setStage(e.target.value)}
            className="w-full min-w-0 lg:col-span-4 rounded-xl bn-input px-3 py-2 text-xs"
          >
            <option value="all">All Stages</option>
            {PROJECT_STAGES.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as 'popular' | 'recent')}
            className="w-full min-w-0 lg:col-span-4 rounded-xl bn-input px-3 py-2 text-xs"
          >
            <option value="popular">Sort: Popular</option>
            <option value="recent">Sort: Recent</option>
          </select>
          <div className="sm:col-span-2 lg:col-span-4 flex justify-end">
            <Button type="submit" size="sm" className="w-full">
              Apply Filters
            </Button>
          </div>
        </form>
        <div className="flex flex-wrap items-center gap-2 mt-3 text-xs">
          <span className="text-[var(--bn-text-muted)]">Mode:</span>
          {(['all', 'remote', 'onsite', 'hybrid'] as const).map((wm) => (
            <button
              key={wm}
              type="button"
              onClick={() => setWorkMode(wm)}
              className={`px-2.5 py-1 rounded-lg capitalize cursor-pointer border ${
                workMode === wm
                  ? 'bg-[var(--bn-teal-tint)] border-[var(--bn-teal)] text-[var(--bn-teal-secondary)] font-semibold'
                  : 'bn-surface-secondary text-[var(--bn-text-muted)]'
              }`}
            >
              {wm === 'all' ? 'All Modes' : wm}
            </button>
          ))}
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="ml-auto rounded-lg bn-input px-2.5 py-1 text-xs"
          >
            <option value="all">All Categories</option>
            {PROJECT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </Card>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : (
        <>
          {/* Popular Projects */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Popular Projects</h2>
              <Link to="/projects" className="text-xs text-[var(--bn-teal-secondary)] hover:underline">
                View all →
              </Link>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {popularProjects.map((proj, idx) => (
                <motion.div
                  key={proj.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.04 }}
                >
                  <Card hover className="overflow-hidden h-full flex flex-col">
                    {proj.cover_url && (
                      <Link to={`/projects/${proj.id}`} className="block h-36 bg-[var(--bn-bg-secondary)]">
                        <img src={proj.cover_url} alt={proj.title} loading="lazy" className="w-full h-full object-cover" />
                      </Link>
                    )}
                    <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <Link to={`/projects/${proj.id}`} className="font-display font-bold text-sm hover:text-[var(--bn-teal-secondary)] truncate">
                            {proj.title}
                          </Link>
                          <Badge variant="gold">{formatLabel(proj.stage)}</Badge>
                        </div>
                        <p className="text-xs text-[var(--bn-text-muted)] line-clamp-2">{proj.tagline || proj.description}</p>
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-[var(--bn-text-muted)] pt-2 border-t border-[var(--bn-border-subtle)]">
                        <span>{proj.city || 'Remote'}</span>
                        <span className="text-[var(--bn-teal-secondary)] font-semibold">{proj.likes_count} likes</span>
                      </div>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </div>
          </section>

          {/* Trending Builders & Nearby Innovators */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="space-y-3">
              <h2 className="font-display font-bold text-lg">Trending Builders</h2>
              <div className="space-y-2.5">
                {trendingBuilders.slice(0, 4).map((b) => (
                  <Card key={b.id} hover className="p-3.5 flex items-center justify-between gap-3">
                    <Link to={`/profile/${b.username}`} className="flex items-center gap-3 min-w-0">
                      <Avatar src={b.avatar_url} name={b.full_name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{b.full_name}</p>
                        <p className="text-xs text-[var(--bn-text-muted)] truncate">{b.headline || `@${b.username}`}</p>
                      </div>
                    </Link>
                    <Badge variant="teal">{formatLabel(b.account_identity)}</Badge>
                  </Card>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
                  Nearby Innovators
                </h2>
                <Badge variant="teal">{city || user?.city || 'Navi Mumbai'}</Badge>
              </div>
              <div className="space-y-2.5">
                {nearbyInnovators.map((b) => (
                  <Card key={b.id} hover className="p-3.5 flex items-center justify-between gap-3">
                    <Link to={`/profile/${b.username}`} className="flex items-center gap-3 min-w-0">
                      <Avatar src={b.avatar_url} name={b.full_name} size="sm" />
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{b.full_name}</p>
                        <p className="text-xs text-[var(--bn-text-muted)] truncate">{b.city} · {b.skills.slice(0, 3).join(', ')}</p>
                      </div>
                    </Link>
                    <Link to={`/profile/${b.username}`} className="text-xs font-semibold text-[var(--bn-teal-secondary)] hover:underline">
                      View
                    </Link>
                  </Card>
                ))}
              </div>
            </section>
          </div>

          {/* New Startups & Featured Opportunities */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <section className="space-y-3">
              <h2 className="font-display font-bold text-lg">New Startups</h2>
              <div className="space-y-2.5">
                {newStartups.map((s) => (
                  <Card key={s.id} hover className="p-4 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <Avatar src={s.logo_url} name={s.title} size="sm" />
                      <div className="min-w-0">
                        <Link to={`/projects/${s.id}`} className="text-sm font-bold hover:text-[var(--bn-teal-secondary)] truncate block">
                          {s.title}
                        </Link>
                        <p className="text-xs text-[var(--bn-text-muted)] truncate">{s.tagline}</p>
                      </div>
                    </div>
                    <Badge variant="gold">{formatLabel(s.stage)}</Badge>
                  </Card>
                ))}
              </div>
            </section>

            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-lg flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
                  Featured Opportunities
                </h2>
                <Link to="/opportunities" className="text-xs text-[var(--bn-teal-secondary)] hover:underline">
                  All roles →
                </Link>
              </div>
              <div className="space-y-2.5">
                {featuredOpps.map((o) => (
                  <Card key={o.id} hover className="p-4 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <Link to="/opportunities" className="text-sm font-bold hover:text-[var(--bn-teal-secondary)] truncate block">
                        {o.title}
                      </Link>
                      <p className="text-xs text-[var(--bn-text-muted)] truncate">
                        {o.project?.title} · {o.city || 'Remote'}
                      </p>
                    </div>
                    <Badge variant={o.compensation_type === 'paid' ? 'success' : 'gold'}>
                      {formatLabel(o.compensation_type)}
                    </Badge>
                  </Card>
                ))}
              </div>
            </section>
          </div>

          {/* Popular Communities */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-lg">Popular Communities</h2>
              <Link to="/communities" className="text-xs text-[var(--bn-teal-secondary)] hover:underline">
                Explore circles →
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {communities.map((c) => (
                <Card key={c.id} hover className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge variant="teal">{c.category}</Badge>
                    <span className="text-[11px] text-[var(--bn-text-muted)]">{c.members_count} members</span>
                  </div>
                  <Link to="/communities" className="font-display font-bold text-sm hover:text-[var(--bn-teal-secondary)] block">
                    {c.name}
                  </Link>
                  <p className="text-xs text-[var(--bn-text-muted)] line-clamp-2">{c.description}</p>
                </Card>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
