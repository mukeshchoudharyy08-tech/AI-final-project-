import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Clock, Search, X } from 'lucide-react';
import { searchApi } from '../services/api';
import type { Community, Opportunity, Post, Project, UserProfile } from '../types';
import { formatLabel } from '../utils/format';
import { Avatar, Badge, Button, Card, EmptyState, SkeletonCard } from '../components/ui/Primitives';

const RECENT_KEY = 'buildnest_recent_searches';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [q, setQ] = useState(searchParams.get('q') || '');
  const [type, setType] = useState('all');
  const [city, setCity] = useState('');
  const [loading, setLoading] = useState(false);

  const [recent, setRecent] = useState<string[]>(() => {
    try {
      return JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    } catch {
      return [];
    }
  });

  const [results, setResults] = useState<{
    people: UserProfile[];
    projects: Project[];
    opportunities: Opportunity[];
    posts: Post[];
    communities: Community[];
    skills: string[];
  }>({ people: [], projects: [], opportunities: [], posts: [], communities: [], skills: [] });

  const runSearch = async (queryText: string) => {
    setLoading(true);
    try {
      const res = await searchApi.search({ q: queryText, type, city });
      setResults(res);
      if (queryText.trim()) {
        const next = [queryText.trim(), ...recent.filter((r) => r !== queryText.trim())].slice(0, 6);
        setRecent(next);
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch(searchParams.get('q') || '');
  }, [type]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchParams(q ? { q } : {});
    runSearch(q);
  };

  const totalCount =
    results.people.length +
    results.projects.length +
    results.opportunities.length +
    results.posts.length +
    results.communities.length;

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Global Search & Smart Discovery</h1>
        <p className="text-xs sm:text-sm text-[var(--bn-text-muted)]">
          Search people, startups, projects, opportunities, posts, skills, and communities.
        </p>
      </div>

      <Card className="p-4 space-y-3">
        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-[var(--bn-teal-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Try: ROS2, React, Navi Mumbai, GridPulse..."
              className="w-full rounded-xl bn-input pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="City filter"
            className="rounded-xl bn-input px-3 py-2 text-sm"
          />
          <Button type="submit">Search</Button>
        </form>

        <div className="flex flex-wrap gap-2">
          {(['all', 'people', 'projects', 'opportunities', 'posts', 'communities', 'skills'] as const).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setType(t)}
              className={`px-3 py-1 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                type === t ? 'bn-teal-gradient text-[#F7FAFC]' : 'bn-surface-secondary text-[var(--bn-text-secondary)]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {recent.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-[var(--bn-text-muted)] inline-flex items-center gap-1">
              <Clock className="w-3 h-3" />
              Recent:
            </span>
            {recent.map((item) => (
              <span key={item} className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bn-surface-secondary">
                <button
                  type="button"
                  onClick={() => {
                    setQ(item);
                    runSearch(item);
                  }}
                  className="hover:text-[var(--bn-teal-secondary)] cursor-pointer"
                >
                  {item}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const next = recent.filter((r) => r !== item);
                    setRecent(next);
                    localStorage.setItem(RECENT_KEY, JSON.stringify(next));
                  }}
                  aria-label={`Remove ${item}`}
                >
                  <X className="w-3 h-3 opacity-60 hover:opacity-100" />
                </button>
              </span>
            ))}
          </div>
        )}
      </Card>

      {loading ? (
        <SkeletonCard />
      ) : totalCount === 0 && results.skills.length === 0 ? (
        <EmptyState
          icon={<Search className="w-6 h-6" />}
          title="No matches found"
          description="Try another skill, city, startup name, or builder username."
        />
      ) : (
        <div className="space-y-5">
          {results.skills.length > 0 && (
            <Card className="p-4 space-y-2">
              <h2 className="font-display font-bold text-sm">Matching Skills</h2>
              <div className="flex flex-wrap gap-2">
                {results.skills.map((s) => (
                  <Badge key={s} variant="teal">
                    {s}
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          {results.people.length > 0 && (
            <Card className="p-4 space-y-3">
              <h2 className="font-display font-bold text-sm">Builders & Founders ({results.people.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.people.map((p) => (
                  <Link
                    key={p.id}
                    to={`/profile/${p.username}`}
                    className="flex items-center gap-3 p-2.5 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]"
                  >
                    <Avatar src={p.avatar_url} name={p.full_name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{p.full_name}</p>
                      <p className="text-xs text-[var(--bn-text-muted)] truncate">
                        @{p.username} · {p.city || 'Remote'}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {results.projects.length > 0 && (
            <Card className="p-4 space-y-3">
              <h2 className="font-display font-bold text-sm">Startups & Projects ({results.projects.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.projects.map((pr) => (
                  <Link
                    key={pr.id}
                    to={`/projects/${pr.id}`}
                    className="p-3 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)] block space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-bold truncate">{pr.title}</p>
                      <Badge variant="gold">{formatLabel(pr.stage)}</Badge>
                    </div>
                    <p className="text-xs text-[var(--bn-text-muted)] line-clamp-1">{pr.tagline}</p>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {results.opportunities.length > 0 && (
            <Card className="p-4 space-y-3">
              <h2 className="font-display font-bold text-sm">Opportunities ({results.opportunities.length})</h2>
              <div className="space-y-2">
                {results.opportunities.map((o) => (
                  <Link
                    key={o.id}
                    to="/opportunities"
                    className="flex items-center justify-between p-3 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]"
                  >
                    <div>
                      <p className="text-sm font-semibold">{o.title}</p>
                      <p className="text-xs text-[var(--bn-text-muted)]">{o.project?.title}</p>
                    </div>
                    <Badge variant="primary">{formatLabel(o.compensation_type)}</Badge>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {results.communities.length > 0 && (
            <Card className="p-4 space-y-3">
              <h2 className="font-display font-bold text-sm">Communities ({results.communities.length})</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {results.communities.map((c) => (
                  <Link key={c.id} to="/communities" className="p-3 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]">
                    <p className="text-sm font-bold">{c.name}</p>
                    <p className="text-xs text-[var(--bn-text-muted)] line-clamp-1">{c.description}</p>
                  </Link>
                ))}
              </div>
            </Card>
          )}

          {results.posts.length > 0 && (
            <Card className="p-4 space-y-3">
              <h2 className="font-display font-bold text-sm">Posts ({results.posts.length})</h2>
              <div className="space-y-2">
                {results.posts.map((post) => (
                  <Link key={post.id} to="/feed" className="block p-3 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]">
                    <p className="text-xs font-semibold text-[var(--bn-teal-secondary)]">{post.author?.full_name}</p>
                    <p className="text-xs text-[var(--bn-text-secondary)] line-clamp-2 mt-0.5">{post.content}</p>
                  </Link>
                ))}
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
