import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BarChart3, Flag, FolderKanban, Globe2, Shield, Trash2, Users } from 'lucide-react';
import { adminApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import type { Community, Message, Project, Report, UserProfile } from '../types';
import { timeAgo } from '../utils/format';
import { Badge, Button, Card, SkeletonCard } from '../components/ui/Primitives';

export function AdminPage() {
  const { showToast } = useToast();
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'stats' | 'users' | 'projects' | 'reports' | 'chat' | 'communities'>('reports');

  const [stats, setStats] = useState<Record<string, number>>({});
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [projects, setProjects] = useState<Array<Project & { owner_username: string; owner_full_name: string }>>([]);
  const [reports, setReports] = useState<Array<Report & { reporter_username: string; reporter_full_name: string }>>([]);
  const [communities, setCommunities] = useState<Array<Community & { owner_username: string; owner_full_name: string }>>([]);
  const [worldMessages, setWorldMessages] = useState<Array<Message & { sender_username: string; sender_full_name: string; room_name: string }>>([]);

  const load = async () => {
    setLoading(true);
    try {
      const res = await adminApi.overview();
      setStats(res.stats);
      setUsers(res.users);
      setProjects(res.projects);
      setReports(res.reports);
      setCommunities(res.communities);
      setWorldMessages(res.world_messages);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Admin load failed', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <SkeletonCard />;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-extrabold flex items-center gap-2">
            <Shield className="w-6 h-6 text-[var(--bn-gold)]" />
            Platform Admin & Safety Console
          </h1>
          <p className="text-xs sm:text-sm text-[var(--bn-text-muted)]">
            Protected moderation, user safety, report triage, world chat oversight, and platform analytics.
          </p>
        </div>
        <Button size="sm" variant="secondary" onClick={load}>
          Refresh
        </Button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Users', value: stats.users || 0 },
          { label: 'Projects', value: stats.projects || 0 },
          { label: 'Openings', value: stats.opportunities || 0 },
          { label: 'Applications', value: stats.applications || 0 },
          { label: 'Pending Reports', value: stats.pending_reports || 0 },
        ].map((s) => (
          <Card key={s.label} className="p-4">
            <p className="text-xs text-[var(--bn-text-muted)]">{s.label}</p>
            <p className="font-display text-2xl font-extrabold text-[var(--bn-teal-secondary)] mt-1">{s.value}</p>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'reports' as const, label: `Reports (${reports.length})`, icon: Flag },
          { id: 'users' as const, label: `Users (${users.length})`, icon: Users },
          { id: 'projects' as const, label: `Projects (${projects.length})`, icon: FolderKanban },
          { id: 'chat' as const, label: `World Chat (${worldMessages.length})`, icon: Globe2 },
          { id: 'communities' as const, label: `Communities (${communities.length})`, icon: BarChart3 },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer ${
                tab === t.id ? 'bn-teal-gradient text-[#F7FAFC]' : 'bn-surface text-[var(--bn-text-secondary)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'reports' && (
        <Card className="p-4 space-y-3">
          {reports.length === 0 ? (
            <p className="text-sm text-[var(--bn-text-muted)] py-6 text-center">No moderation reports submitted yet.</p>
          ) : (
            reports.map((r) => (
              <div key={r.id} className="p-3.5 rounded-xl bn-surface-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={r.status === 'pending' ? 'warning' : r.status === 'resolved' ? 'success' : 'default'}>
                      {r.status}
                    </Badge>
                    <Badge variant="primary">{r.target_type}</Badge>
                    <span className="text-xs font-semibold">{r.reason}</span>
                  </div>
                  <p className="text-xs text-[var(--bn-text-secondary)]">{r.details || 'No extra details'}</p>
                  <p className="text-[11px] text-[var(--bn-text-muted)]">
                    Reported by @{r.reporter_username} · Target ID: {r.target_id} · {timeAgo(r.created_at)}
                  </p>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  {(['reviewed', 'resolved', 'dismissed'] as Report['status'][]).map((st) => (
                    <Button
                      key={st}
                      size="sm"
                      variant={r.status === st ? 'primary' : 'secondary'}
                      onClick={async () => {
                        await adminApi.updateReport(r.id, st);
                        setReports((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: st } : x)));
                        showToast(`Report marked ${st}`, 'success');
                      }}
                    >
                      {st}
                    </Button>
                  ))}
                </div>
              </div>
            ))
          )}
        </Card>
      )}

      {tab === 'users' && (
        <Card className="p-4 space-y-2.5">
          {users.map((u) => (
            <div key={u.id} className="p-3 rounded-xl bn-surface-secondary flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Link to={`/profile/${u.username}`} className="text-sm font-bold hover:text-[var(--bn-teal-secondary)]">
                    {u.full_name}
                  </Link>
                  <Badge variant={u.role === 'admin' ? 'gold' : 'primary'}>{u.role}</Badge>
                  {u.is_suspended && <Badge variant="danger">Suspended</Badge>}
                  {u.is_demo && <Badge variant="demo">Demo</Badge>}
                </div>
                <p className="text-xs text-[var(--bn-text-muted)]">
                  @{u.username} · {u.email} · {u.city || 'Remote'}
                </p>
              </div>
              {u.role !== 'admin' && (
                <Button
                  size="sm"
                  variant={u.is_suspended ? 'secondary' : 'danger'}
                  onClick={async () => {
                    const res = await adminApi.toggleSuspend(u.id, !u.is_suspended);
                    setUsers((prev) => prev.map((x) => (x.id === u.id ? { ...x, is_suspended: res.is_suspended } : x)));
                    showToast(res.is_suspended ? 'Account suspended' : 'Account unsuspended', 'info');
                  }}
                >
                  {u.is_suspended ? 'Unsuspend' : 'Suspend'}
                </Button>
              )}
            </div>
          ))}
        </Card>
      )}

      {tab === 'projects' && (
        <Card className="p-4 space-y-2.5">
          {projects.map((p) => (
            <div key={p.id} className="p-3 rounded-xl bn-surface-secondary flex flex-wrap items-center justify-between gap-3">
              <div>
                <Link to={`/projects/${p.id}`} className="text-sm font-bold hover:text-[var(--bn-teal-secondary)]">
                  {p.title}
                </Link>
                <p className="text-xs text-[var(--bn-text-muted)]">
                  by @{p.owner_username} · {p.is_published ? 'Published' : 'Unpublished'}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    const res = await adminApi.toggleProjectPublish(p.id, !p.is_published);
                    setProjects((prev) => prev.map((x) => (x.id === p.id ? { ...x, is_published: res.is_published } : x)));
                  }}
                >
                  {p.is_published ? 'Unpublish' : 'Publish'}
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    await adminApi.deleteProject(p.id);
                    setProjects((prev) => prev.filter((x) => x.id !== p.id));
                    showToast('Project removed by admin', 'info');
                  }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </div>
          ))}
        </Card>
      )}

      {tab === 'chat' && (
        <Card className="p-4 space-y-2.5">
          {worldMessages.map((m) => (
            <div key={m.id} className="p-3 rounded-xl bn-surface-secondary flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[var(--bn-teal-secondary)]">
                  {m.sender_full_name} (@{m.sender_username}) · #{m.room_name}
                </p>
                <p className="text-xs text-[var(--bn-text-secondary)] mt-0.5 truncate">{m.is_deleted ? '[Deleted]' : m.content}</p>
              </div>
              {!m.is_deleted && (
                <Button
                  size="sm"
                  variant="danger"
                  onClick={async () => {
                    await adminApi.deleteMessage(m.id);
                    setWorldMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, is_deleted: true } : x)));
                    showToast('Message removed', 'info');
                  }}
                >
                  Remove
                </Button>
              )}
            </div>
          ))}
        </Card>
      )}

      {tab === 'communities' && (
        <Card className="p-4 space-y-2.5">
          {communities.map((c) => (
            <div key={c.id} className="p-3 rounded-xl bn-surface-secondary flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold">{c.name}</p>
                <p className="text-xs text-[var(--bn-text-muted)]">
                  Owner: @{c.owner_username} · {c.members_count} members
                </p>
              </div>
              <Button
                size="sm"
                variant="danger"
                onClick={async () => {
                  await adminApi.deleteCommunity(c.id);
                  setCommunities((prev) => prev.filter((x) => x.id !== c.id));
                }}
              >
                <Trash2 className="w-4 h-4" />
              </Button>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}
