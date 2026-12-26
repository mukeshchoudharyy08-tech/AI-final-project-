import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Github,
  Globe,
  Heart,
  MapPin,
  MessageSquare,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import { messagesApi, postsApi, projectsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Opportunity, Post, Project } from '../types';
import { formatLabel } from '../utils/format';
import { Avatar, Badge, Button, Card, ConfirmModal, EmptyState, SkeletonCard } from '../components/ui/Primitives';
import { ReportModal } from '../components/safety/ReportModal';
import { ApplyModal } from '../components/opportunities/ApplyModal';
import { PostCard } from '../components/feed/PostCard';

export function ProjectDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [project, setProject] = useState<(Project & { group_chat_id?: string | null }) | null>(null);
  const [updates, setUpdates] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [applyOpp, setApplyOpp] = useState<Opportunity | null>(null);

  const loadProject = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const [res, postRes] = await Promise.all([
        projectsApi.get(id),
        postsApi.list({ tab: 'projects', limit: '20' }),
      ]);
      setProject(res.project);
      setUpdates(postRes.posts.filter((p) => p.project_id === id));
    } catch {
      setProject(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProject();
  }, [id]);

  const isOwner = Boolean(user && project && (user.id === project.owner_id || user.role === 'admin'));

  const handleSave = async () => {
    if (!user) return navigate('/auth');
    if (!project) return;
    const res = await projectsApi.toggleSave(project.id);
    setProject((p) => (p ? { ...p, is_saved: res.saved, saves_count: res.saves_count } : p));
    showToast(res.saved ? 'Saved project!' : 'Removed from saved projects.', 'info');
  };

  const handleLike = async () => {
    if (!user) return navigate('/auth');
    if (!project) return;
    const res = await projectsApi.toggleLike(project.id);
    setProject((p) => (p ? { ...p, is_liked: res.liked, likes_count: res.likes_count } : p));
  };

  const handleContactFounder = async () => {
    if (!user) return navigate('/auth');
    if (!project) return;
    try {
      const res = await messagesApi.startDirectChat(project.owner_id);
      navigate(`/messages?c=${res.conversation_id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to start conversation', 'error');
    }
  };

  const handleTogglePublish = async () => {
    if (!project) return;
    try {
      const res = await projectsApi.update(project.id, { is_published: !project.is_published });
      setProject((p) => (p ? { ...p, is_published: res.project.is_published } : p));
      showToast(res.project.is_published ? 'Project published!' : 'Project unpublished (draft).', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update status', 'error');
    }
  };

  const handleDelete = async () => {
    if (!project) return;
    try {
      await projectsApi.remove(project.id);
      showToast('Project deleted.', 'info');
      navigate('/projects');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Delete failed', 'error');
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <SkeletonCard />
        <SkeletonCard />
      </div>
    );
  }

  if (!project) {
    return (
      <EmptyState
        icon={<Briefcase className="w-6 h-6" />}
        title="Project not found"
        description="This project may have been unpublished or deleted."
        action={<Button onClick={() => navigate('/projects')}>Back to Projects</Button>}
      />
    );
  }

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs text-[var(--bn-teal-secondary)] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      {/* Hero Card */}
      <Card className="overflow-hidden">
        {project.cover_url && (
          <div className="h-48 sm:h-64 w-full bg-[var(--bn-bg-secondary)]">
            <img src={project.cover_url} alt={project.title} className="w-full h-full object-cover" />
          </div>
        )}
        <div className="p-5 sm:p-7 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <Avatar src={project.logo_url} name={project.title} size="lg" />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h1 className="font-display text-2xl sm:text-3xl font-extrabold">{project.title}</h1>
                  <Badge variant="gold">{formatLabel(project.stage)}</Badge>
                  <Badge variant="primary">{formatLabel(project.category)}</Badge>
                  {!project.is_published && <Badge variant="warning">Unpublished Draft</Badge>}
                  {project.is_demo && <Badge variant="demo">Demo</Badge>}
                </div>
                <p className="text-sm text-[var(--bn-text-secondary)]">{project.tagline}</p>
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--bn-text-muted)]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                    {[project.city, project.state, project.country].filter(Boolean).join(', ') || 'Global'} · {formatLabel(project.work_mode)}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                    Team size: {project.team_size}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                    {project.views_count} views
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <Button size="sm" variant={project.is_liked ? 'primary' : 'secondary'} onClick={handleLike}>
                <Heart className={`w-4 h-4 ${project.is_liked ? 'fill-current' : ''}`} />
                {project.likes_count}
              </Button>
              <Button size="sm" variant={project.is_saved ? 'gold' : 'secondary'} onClick={handleSave}>
                <Bookmark className={`w-4 h-4 ${project.is_saved ? 'fill-current' : ''}`} />
                {project.is_saved ? 'Saved' : 'Save'}
              </Button>
              {!isOwner && (
                <Button size="sm" onClick={handleContactFounder}>
                  <MessageSquare className="w-4 h-4" />
                  Contact Founder
                </Button>
              )}
              {isOwner && (
                <>
                  <Button size="sm" variant="secondary" onClick={() => navigate(`/create-project?edit=${project.id}`)}>
                    <Edit3 className="w-4 h-4" />
                    Edit
                  </Button>
                  <Button size="sm" variant="secondary" onClick={handleTogglePublish}>
                    {project.is_published ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    {project.is_published ? 'Unpublish' : 'Publish'}
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => setDeleteOpen(true)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </>
              )}
              {user && !isOwner && (
                <Button size="sm" variant="ghost" onClick={() => setReportOpen(true)} aria-label="Report project">
                  <Flag className="w-4 h-4 text-[var(--bn-gold)]" />
                </Button>
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {project.github_url && (
              <a
                href={project.github_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs hover:border-[var(--bn-teal)]"
              >
                <Github className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
                GitHub Repository
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            )}
            {project.website_url && (
              <a
                href={project.website_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs hover:border-[var(--bn-teal)]"
              >
                <Globe className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
                Live Website
                <ExternalLink className="w-3 h-3 opacity-60" />
              </a>
            )}
            {project.group_chat_id && (
              <Button size="sm" variant="outline" onClick={() => navigate(`/messages?c=${project.group_chat_id}`)}>
                <MessageSquare className="w-4 h-4" />
                Project Team Room
              </Button>
            )}
          </div>
        </div>
      </Card>

      {project.demo_video_url && (
        <Card className="p-5 space-y-3">
          <h2 className="font-display font-bold text-base">Product Demo Video</h2>
          <video src={project.demo_video_url} controls muted playsInline className="w-full max-h-96 rounded-xl bg-black" />
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 space-y-5">
          <Card className="p-5 space-y-4">
            <div>
              <h2 className="font-display font-bold text-base mb-1.5">Project Overview</h2>
              <p className="text-sm text-[var(--bn-text-secondary)] leading-relaxed whitespace-pre-wrap">{project.description}</p>
            </div>
            {project.problem_statement && (
              <div>
                <h3 className="font-display font-bold text-sm text-[var(--bn-teal-secondary)] mb-1">Problem Being Solved</h3>
                <p className="text-sm text-[var(--bn-text-secondary)] leading-relaxed">{project.problem_statement}</p>
              </div>
            )}
            {project.proposed_solution && (
              <div>
                <h3 className="font-display font-bold text-sm text-[var(--bn-teal-secondary)] mb-1">Proposed Solution</h3>
                <p className="text-sm text-[var(--bn-text-secondary)] leading-relaxed">{project.proposed_solution}</p>
              </div>
            )}
          </Card>

          {/* Opportunities */}
          <Card className="p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-bold text-base flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
                Open Positions ({project.opportunities?.length || 0})
              </h2>
              {isOwner && (
                <Button size="sm" variant="outline" onClick={() => navigate(`/opportunities?create=1&project_id=${project.id}`)}>
                  <Plus className="w-4 h-4" />
                  Post Role
                </Button>
              )}
            </div>

            {project.opportunities && project.opportunities.length > 0 ? (
              <div className="space-y-3">
                {project.opportunities.map((opp) => (
                  <div key={opp.id} className="p-4 rounded-xl bn-surface-secondary space-y-2">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-semibold text-sm">{opp.title}</p>
                        <p className="text-xs text-[var(--bn-text-muted)]">
                          {formatLabel(opp.work_mode)} · {opp.openings_count} opening(s) ·{' '}
                          <span className="text-[var(--bn-teal-secondary)] font-semibold">
                            {formatLabel(opp.compensation_type)}
                            {opp.compensation_amount ? ` — ${opp.compensation_amount}` : ''}
                          </span>
                        </p>
                      </div>
                      {!isOwner && opp.status === 'open' && (
                        <Button
                          size="sm"
                          variant={opp.has_applied ? 'secondary' : 'primary'}
                          disabled={opp.has_applied}
                          onClick={() => (user ? setApplyOpp(opp) : navigate('/auth'))}
                        >
                          {opp.has_applied ? 'Applied' : 'Apply Now'}
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-[var(--bn-text-secondary)]">{opp.responsibilities}</p>
                    <div className="flex flex-wrap gap-1.5">
                      {opp.required_skills.map((s) => (
                        <Badge key={s} variant="teal">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[var(--bn-text-muted)]">No open positions listed right now.</p>
            )}
          </Card>

          {/* Project Updates & Comments */}
          <div className="space-y-3">
            <h2 className="font-display font-bold text-base">Project Updates & Discussion ({updates.length})</h2>
            {updates.length === 0 ? (
              <Card className="p-5 text-xs text-[var(--bn-text-muted)]">
                No updates tagged to this project yet.
              </Card>
            ) : (
              updates.map((u, idx) => <PostCard key={u.id} post={u} index={idx} />)
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-5">
          <Card className="p-5 space-y-3">
            <h3 className="font-display font-bold text-sm">Founder / Owner</h3>
            {project.owner && (
              <Link to={`/profile/${project.owner.username}`} className="flex items-center gap-3 group">
                <Avatar src={project.owner.avatar_url} name={project.owner.full_name} size="md" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold group-hover:text-[var(--bn-teal-secondary)] truncate">{project.owner.full_name}</p>
                  <p className="text-xs text-[var(--bn-text-muted)] truncate">@{project.owner.username}</p>
                </div>
              </Link>
            )}
            {project.collaboration_type && (
              <div className="pt-2 border-t border-[var(--bn-border-subtle)] text-xs">
                <p className="text-[var(--bn-text-muted)]">Collaboration Type</p>
                <p className="font-medium mt-0.5">{project.collaboration_type}</p>
              </div>
            )}
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="font-display font-bold text-sm">Technology Stack</h3>
            <div className="flex flex-wrap gap-1.5">
              {project.tech_stack.map((t) => (
                <Badge key={t} variant="primary">
                  {t}
                </Badge>
              ))}
            </div>
            <h3 className="font-display font-bold text-sm pt-2">Required Skills</h3>
            <div className="flex flex-wrap gap-1.5">
              {project.required_skills.map((s) => (
                <Badge key={s} variant="teal">
                  {s}
                </Badge>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-3">
            <h3 className="font-display font-bold text-sm">Team Members ({project.members?.length || 1})</h3>
            <div className="space-y-2.5">
              {project.members?.map((m) => (
                <Link
                  key={m.id}
                  to={`/profile/${m.profile?.username}`}
                  className="flex items-center gap-2.5 hover:bg-[var(--bn-bg-secondary)] p-1.5 rounded-xl"
                >
                  <Avatar src={m.profile?.avatar_url} name={m.profile?.full_name || 'Member'} size="xs" />
                  <div className="min-w-0">
                    <p className="text-xs font-semibold truncate">{m.profile?.full_name}</p>
                    <p className="text-[11px] text-[var(--bn-teal-secondary)] truncate">{m.role}</p>
                  </div>
                </Link>
              ))}
            </div>
          </Card>
        </div>
      </div>

      <ConfirmModal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Project"
        message="Are you sure you want to permanently delete this project and its associated opportunities?"
        confirmLabel="Delete Project"
        danger
      />

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="project"
        targetId={project.id}
        targetLabel={project.title}
      />

      {applyOpp && (
        <ApplyModal
          open={Boolean(applyOpp)}
          opportunity={applyOpp}
          onClose={() => setApplyOpp(null)}
          onApplied={() => {
            setApplyOpp(null);
            loadProject();
          }}
        />
      )}
    </div>
  );
}
