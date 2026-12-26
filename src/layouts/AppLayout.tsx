import React, { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Bell,
  Bookmark,
  Briefcase,
  Compass,
  Film,
  FolderKanban,
  Home,
  LogOut,
  MapPin,
  Menu,
  MessageSquare,
  Plus,
  Search,
  Settings,
  Shield,
  Sparkles,
  User,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { backendMode, communitiesApi, opportunitiesApi, profilesApi, projectsApi } from '../services/api';
import type { Community, Opportunity, Project, UserProfile } from '../types';
import { Avatar, Badge, BrandLogo, Button, ThemeToggle } from '../components/ui/Primitives';
import { CreateMenuModal } from '../components/create/CreateMenuModal';

export function AppLayout({ wide = false }: { wide?: boolean }) {
  const { user, unreadNotifications, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [createMenuOpen, setCreateMenuOpen] = useState(false);
  const [searchInput, setSearchInput] = useState('');

  // Right contextual sidebar data
  const [trendingProjects, setTrendingProjects] = useState<Project[]>([]);
  const [recommendedBuilders, setRecommendedBuilders] = useState<UserProfile[]>([]);
  const [nearbyStartups, setNearbyStartups] = useState<Project[]>([]);
  const [hotOpps, setHotOpps] = useState<Opportunity[]>([]);
  const [popularCommunities, setPopularCommunities] = useState<Community[]>([]);

  const isWidePage =
    wide ||
    location.pathname.startsWith('/messages') ||
    location.pathname.startsWith('/admin') ||
    location.pathname.startsWith('/settings') ||
    location.pathname.startsWith('/reels');

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (isWidePage) return;
    projectsApi.list({ sort: 'popular', limit: '3' }).then((r) => setTrendingProjects(r.projects.slice(0, 3))).catch(() => {});
    profilesApi.list({ limit: '4' }).then((r) => setRecommendedBuilders(r.profiles.filter((p) => p.id !== user?.id).slice(0, 3))).catch(() => {});
    projectsApi.list({ city: user?.city || 'Navi Mumbai', limit: '2' }).then((r) => setNearbyStartups(r.projects.slice(0, 2))).catch(() => {});
    opportunitiesApi.list({ status: 'open' }).then((r) => setHotOpps(r.opportunities.slice(0, 3))).catch(() => {});
    communitiesApi.list().then((r) => setPopularCommunities(r.communities.slice(0, 3))).catch(() => {});
  }, [isWidePage, user?.id, user?.city]);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchInput.trim()) {
      navigate(`/search?q=${encodeURIComponent(searchInput.trim())}`);
    } else {
      navigate('/search');
    }
  };

  const navItems = [
    { to: '/feed', label: 'Home', icon: Home },
    { to: '/explore', label: 'Explore', icon: Compass },
    { to: '/reels', label: 'Reels', icon: Film },
    { to: '/projects', label: 'Projects', icon: FolderKanban },
    { to: '/opportunities', label: 'Opportunities', icon: Briefcase },
    { to: '/communities', label: 'Communities', icon: Users },
    { to: '/messages', label: 'Messages', icon: MessageSquare },
    { to: '/notifications', label: 'Notifications', icon: Bell, badge: unreadNotifications },
    { to: '/saved', label: 'Saved', icon: Bookmark },
    ...(user ? [{ to: `/profile/${user.username}`, label: 'Profile', icon: User }] : []),
    { to: '/settings', label: 'Settings', icon: Settings },
    ...(user && (user.role === 'admin' || user.role === 'moderator')
      ? [{ to: '/admin', label: 'Admin', icon: Shield }]
      : []),
  ];

  const handleLogout = async () => {
    await logout();
    navigate('/auth');
  };

  return (
    <div className="min-h-screen bg-[var(--bn-bg)] text-[var(--bn-text)] flex flex-col relative">
      {/* Subtle architectural dot-mesh + animated Olive (#565449) & Bone (#D8CFBC) ambient lighting */}
      <div className="pointer-events-none fixed inset-0 bn-bg-mesh opacity-65 z-0" />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1, 1.09, 1], opacity: [0.35, 0.58, 0.35] }}
        transition={{ duration: 11, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none fixed -top-28 -left-24 w-[440px] h-[440px] rounded-full bg-[#565449]/25 blur-[115px] z-0"
      />
      <motion.div
        aria-hidden="true"
        animate={{ scale: [1.04, 0.95, 1.04], opacity: [0.22, 0.42, 0.22] }}
        transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
        className="pointer-events-none fixed top-24 -right-24 w-[460px] h-[460px] rounded-full bg-[#D8CFBC]/12 blur-[125px] z-0"
      />

      {/* Top Fixed Bar (never scrolls away on any route) */}
      <header className="fixed top-0 inset-x-0 z-40 bn-glass border-b">
        <div className="max-w-[1440px] mx-auto px-2.5 sm:px-5 h-16 flex items-center justify-between gap-1.5 sm:gap-3 min-w-0">
          <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden p-1.5 sm:p-2 rounded-xl text-[var(--bn-text-secondary)] hover:bg-[var(--bn-bg-secondary)] shrink-0 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/feed" className="shrink-0">
              <BrandLogo compact={false} />
            </Link>
          </div>

          <form onSubmit={handleGlobalSearch} className="hidden sm:flex flex-1 max-w-sm lg:max-w-md relative mx-2">
            <Search className="w-4 h-4 text-[var(--bn-teal-secondary)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search builders, startups, skills..."
              className="w-full rounded-xl bn-input pl-10 pr-4 py-2 text-sm"
            />
          </form>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <ThemeToggle compact />

            <Link
              to="/search"
              className="sm:hidden p-2 rounded-xl bn-surface-secondary text-[var(--bn-text-secondary)]"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </Link>

            {user ? (
              <>
                <div className="hidden sm:block">
                  <Button size="sm" onClick={() => setCreateMenuOpen(true)}>
                    <Plus className="w-4 h-4" />
                    Create
                  </Button>
                </div>
                <Link
                  to="/notifications"
                  className="relative p-2 rounded-xl bn-surface-secondary text-[var(--bn-text-secondary)] hover:border-[var(--bn-teal)]/60"
                  aria-label="Notifications"
                >
                  <Bell className="w-4 h-4" />
                  {unreadNotifications > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#D8CFBC] text-[#11120D] text-[10px] font-bold flex items-center justify-center shadow-[0_0_8px_rgba(216,207,188,0.45)]">
                      {unreadNotifications > 9 ? '9+' : unreadNotifications}
                    </span>
                  )}
                </Link>
                <Link to={`/profile/${user.username}`} className="flex items-center gap-2 pl-0.5 sm:pl-1">
                  <Avatar src={user.avatar_url} name={user.full_name} size="sm" online />
                </Link>
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <Button variant="secondary" size="sm" onClick={() => navigate('/auth')}>
                  Log in
                </Button>
                <Button size="sm" onClick={() => navigate('/auth?mode=signup')}>
                  Join
                </Button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Viewport-Fixed Left & Right Sidebars (zero scroll jitter / bounce at scroll bounds) */}
      <div className="hidden md:block fixed top-16 inset-x-0 z-30 pointer-events-none">
        <div className="max-w-[1440px] w-full mx-auto px-3 sm:px-5 pt-4 flex justify-between">
          {/* Tablet Rail + Desktop Left Sidebar */}
          <aside className="pointer-events-auto flex flex-col justify-between shrink-0 md:w-16 lg:w-64 h-[calc(100dvh-5.25rem)]">
            <nav className="space-y-1 overflow-y-auto no-scrollbar pr-0 lg:pr-1" aria-label="Primary Navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    title={item.label}
                    className={({ isActive }) =>
                      `relative flex items-center md:justify-center lg:justify-between md:w-11 md:h-11 md:mx-auto lg:w-full lg:h-auto lg:mx-0 lg:px-3.5 py-2 rounded-xl text-sm font-medium transition-colors ${
                        isActive
                          ? 'text-[#FFFBF4]'
                          : 'text-[var(--bn-text-secondary)] hover:bg-[var(--bn-bg-secondary)] hover:text-[var(--bn-text)]'
                      }`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        {isActive && (
                          <motion.span
                            layoutId="bn-sidebar-active"
                            transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                            className="absolute inset-0 rounded-xl bn-teal-gradient border border-[#D8CFBC]/45 -z-0"
                          />
                        )}
                        <span className="relative z-10 flex items-center gap-3">
                          <Icon className={`w-5 h-5 shrink-0 ${isActive ? 'text-[#D8CFBC]' : ''}`} />
                          <span className="hidden lg:inline">{item.label}</span>
                        </span>
                        {item.badge ? (
                          <span className="relative z-10 hidden lg:inline-flex px-2 py-0.5 text-[11px] font-bold rounded-full bg-[#D8CFBC] text-[#11120D]">
                            {item.badge}
                          </span>
                        ) : null}
                      </>
                    )}
                  </NavLink>
                );
              })}

              <div className="pt-2.5 flex justify-center lg:block">
                <Button
                  onClick={() => setCreateMenuOpen(true)}
                  className="md:w-11 md:h-11 md:px-0 lg:w-full lg:h-auto lg:px-4 justify-center py-2.5 rounded-xl font-semibold"
                  aria-label="Create"
                >
                  <Plus className="w-4 h-4 shrink-0" />
                  <span className="hidden lg:inline">Create</span>
                </Button>
              </div>
            </nav>

            {user && (
              <div className="bn-surface rounded-2xl p-3 hidden lg:block space-y-2.5 mt-3">
                <div className="flex items-center gap-2.5">
                  <Avatar src={user.avatar_url} name={user.full_name} size="sm" online />
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-semibold text-[var(--bn-text)] truncate">{user.full_name}</p>
                    <p className="text-[11px] text-[var(--bn-text-muted)] truncate">@{user.username}</p>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-[var(--bn-text-muted)]">
                  <span>{backendMode === 'supabase' ? 'Supabase Live' : 'Local SQLite'}</span>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1 text-[var(--bn-error)] hover:underline cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    Sign out
                  </button>
                </div>
              </div>
            )}
          </aside>

          {/* Right Contextual Discovery Sidebar (Desktop >= 1280px) */}
          {!isWidePage && (
            <aside className="pointer-events-auto hidden xl:flex flex-col gap-4 w-80 shrink-0 max-h-[calc(100dvh-5.25rem)] overflow-y-auto no-scrollbar pr-1">
            {/* Trending Projects */}
            <div className="bn-surface rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--bn-gold)]" />
                  <h3 className="font-display font-bold text-sm">Trending Projects</h3>
                </div>
                <Link to="/projects" className="text-xs text-[var(--bn-teal-secondary)] hover:underline">
                  See all
                </Link>
              </div>
              <div className="space-y-2">
                {trendingProjects.map((proj) => (
                  <Link
                    key={proj.id}
                    to={`/projects/${proj.id}`}
                    className="block p-2.5 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]/55 transition-colors"
                  >
                    <div className="flex items-center gap-2.5">
                      <Avatar src={proj.logo_url} name={proj.title} size="xs" />
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-semibold text-[var(--bn-text)] truncate">{proj.title}</p>
                        <p className="text-[11px] text-[var(--bn-text-muted)] truncate">
                          {proj.city || 'Remote'} · {proj.stage.toUpperCase()}
                        </p>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Recommended Builders */}
            <div className="bn-surface rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm">Recommended Builders</h3>
                <Link to="/explore" className="text-xs text-[var(--bn-teal-secondary)] hover:underline">
                  Explore
                </Link>
              </div>
              <div className="space-y-2">
                {recommendedBuilders.map((b) => (
                  <Link
                    key={b.id}
                    to={`/profile/${b.username}`}
                    className="flex items-center gap-2.5 p-2 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]/55 transition-colors"
                  >
                    <Avatar src={b.avatar_url} name={b.full_name} size="xs" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold truncate">{b.full_name}</p>
                      <p className="text-[11px] text-[var(--bn-text-muted)] truncate">{b.headline || b.city}</p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Nearby Startups */}
            {nearbyStartups.length > 0 && (
              <div className="bn-surface rounded-2xl p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
                    <h3 className="font-display font-bold text-sm">Nearby Startups</h3>
                  </div>
                  <Badge variant="teal">{user?.city || 'Navi Mumbai'}</Badge>
                </div>
                <div className="space-y-2">
                  {nearbyStartups.map((s) => (
                    <Link
                      key={s.id}
                      to={`/projects/${s.id}`}
                      className="block p-2.5 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]/55"
                    >
                      <p className="text-xs font-semibold truncate">{s.title}</p>
                      <p className="text-[11px] text-[var(--bn-text-muted)] truncate">{s.tagline}</p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Active Opportunities */}
            <div className="bn-surface rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Briefcase className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
                  <h3 className="font-display font-bold text-sm">Active Opportunities</h3>
                </div>
                <Link to="/opportunities" className="text-xs text-[var(--bn-teal-secondary)] hover:underline">
                  All
                </Link>
              </div>
              <div className="space-y-2">
                {hotOpps.map((opp) => (
                  <Link
                    key={opp.id}
                    to="/opportunities"
                    className="block p-2.5 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]/55"
                  >
                    <p className="text-xs font-semibold text-[var(--bn-text)] line-clamp-1">{opp.title}</p>
                    <div className="flex items-center justify-between mt-1 text-[11px] text-[var(--bn-text-muted)]">
                      <span className="truncate">{opp.project?.title}</span>
                      <span className="text-[var(--bn-gold)] font-medium capitalize shrink-0">
                        {opp.compensation_type.replace('_', ' ')}
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Popular Communities */}
            <div className="bn-surface rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="font-display font-bold text-sm">Popular Communities</h3>
                <Link to="/communities" className="text-xs text-[var(--bn-teal-secondary)] hover:underline">
                  Join
                </Link>
              </div>
              <div className="space-y-2">
                {popularCommunities.map((c) => (
                  <Link
                    key={c.id}
                    to="/communities"
                    className="flex items-center justify-between p-2.5 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]/55 text-xs"
                  >
                    <span className="font-semibold truncate">{c.name}</span>
                    <Badge variant="teal">{c.members_count}</Badge>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        )}
        </div>
      </div>

      {/* Center Feed / Workspace (scrolls independently between fixed rails) */}
      <div className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-5 pt-20 pb-24 md:pb-8">
        <main className={`min-w-0 md:pl-[88px] lg:pl-[280px] ${!isWidePage ? 'xl:pr-[344px]' : ''}`}>
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
          >
            <Outlet />
          </motion.div>
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bn-glass border-t px-2 py-1.5 flex items-center justify-around"
        aria-label="Mobile Navigation"
      >
        <NavLink
          to="/feed"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-medium ${
              isActive ? 'text-[var(--bn-teal-secondary)]' : 'text-[var(--bn-text-muted)]'
            }`
          }
        >
          <Home className="w-5 h-5" />
          Home
        </NavLink>
        <NavLink
          to="/explore"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-medium ${
              isActive ? 'text-[var(--bn-teal-secondary)]' : 'text-[var(--bn-text-muted)]'
            }`
          }
        >
          <Compass className="w-5 h-5" />
          Explore
        </NavLink>
        <button
          type="button"
          onClick={() => setCreateMenuOpen(true)}
          className="flex items-center justify-center w-11 h-11 -mt-4 rounded-2xl bn-teal-btn shadow-lg cursor-pointer"
          aria-label="Open create menu"
        >
          <Plus className="w-5 h-5" />
        </button>
        <NavLink
          to="/reels"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-medium ${
              isActive ? 'text-[var(--bn-teal-secondary)]' : 'text-[var(--bn-text-muted)]'
            }`
          }
        >
          <Film className="w-5 h-5" />
          Reels
        </NavLink>
        <NavLink
          to="/messages"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl text-[10px] font-medium ${
              isActive ? 'text-[var(--bn-teal-secondary)]' : 'text-[var(--bn-text-muted)]'
            }`
          }
        >
          <MessageSquare className="w-5 h-5" />
          Chat
        </NavLink>
      </nav>

      {/* Mobile Slide-out Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div className="fixed inset-0 z-50 md:hidden flex">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="relative z-10 w-72 max-w-[85vw] bn-surface h-full p-4 flex flex-col justify-between overflow-y-auto"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <BrandLogo />
                  <button
                    type="button"
                    onClick={() => setMobileMenuOpen(false)}
                    className="p-1.5 rounded-xl hover:bg-[var(--bn-bg-secondary)] cursor-pointer"
                    aria-label="Close menu"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                <div className="flex items-center justify-between px-1">
                  <span className="text-xs text-[var(--bn-text-muted)]">Appearance</span>
                  <ThemeToggle />
                </div>

                <nav className="space-y-1">
                  {navItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <NavLink
                        key={item.to}
                        to={item.to}
                        className={({ isActive }) =>
                          `flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium ${
                            isActive
                              ? 'bn-teal-gradient text-[#F7FAFC]'
                              : 'text-[var(--bn-text-secondary)] hover:bg-[var(--bn-bg-secondary)]'
                          }`
                        }
                      >
                        <span className="flex items-center gap-3">
                          <Icon className="w-4 h-4" />
                          {item.label}
                        </span>
                        {item.badge ? <Badge variant="gold">{item.badge}</Badge> : null}
                      </NavLink>
                    );
                  })}
                </nav>
              </div>

              {user ? (
                <div className="pt-4 border-t border-[var(--bn-border)] space-y-3">
                  <div className="flex items-center gap-2.5">
                    <Avatar src={user.avatar_url} name={user.full_name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold truncate">{user.full_name}</p>
                      <p className="text-xs text-[var(--bn-text-muted)] truncate">@{user.username}</p>
                    </div>
                  </div>
                  <Button variant="secondary" size="sm" className="w-full" onClick={handleLogout}>
                    <LogOut className="w-4 h-4" />
                    Sign Out
                  </Button>
                </div>
              ) : (
                <Button onClick={() => navigate('/auth')}>Sign In / Register</Button>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <CreateMenuModal open={createMenuOpen} onClose={() => setCreateMenuOpen(false)} />
    </div>
  );
}
