import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Briefcase,
  Calendar,
  CheckCircle2,
  MapPin,
  MessageSquare,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { messagesApi, opportunitiesApi, projectsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Application, ApplicationStatus, CompensationType, Opportunity, OpportunityRole, Project, WorkMode } from '../types';
import { COMPENSATION_TYPES, OPPORTUNITY_ROLES } from '../utils/constants';
import { formatLabel, timeAgo } from '../utils/format';
import { Avatar, Badge, Button, Card, ConfirmModal, EmptyState, Modal, SkeletonCard, TagInput } from '../components/ui/Primitives';
import { ApplyModal } from '../components/opportunities/ApplyModal';

export function OpportunitiesPage() {
  const [searchParams] = useSearchParams();
  const initialTab = (searchParams.get('tab') as 'browse' | 'applied' | 'manage') || 'browse';
  const preselectProject = searchParams.get('project_id') || '';
  const openCreate = searchParams.get('create') === '1';

  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [tab, setTab] = useState<'browse' | 'applied' | 'manage'>(initialTab);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [myApplications, setMyApplications] = useState<Application[]>([]);
  const [myOpportunities, setMyOpportunities] = useState<Opportunity[]>([]);
  const [myProjects, setMyProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState('');
  const [roleFilter, setRoleFilter] = useState('all');
  const [compFilter, setCompFilter] = useState('all');
  const [workModeFilter, setWorkModeFilter] = useState('all');
  const [cityFilter, setCityFilter] = useState('');

  const [applyTarget, setApplyTarget] = useState<Opportunity | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(openCreate);
  const [applicantsTarget, setApplicantsTarget] = useState<Opportunity | null>(null);
  const [applicants, setApplicants] = useState<Application[]>([]);
  const [confirmDeleteOpp, setConfirmDeleteOpp] = useState<Opportunity | null>(null);
  const [deletingOpp, setDeletingOpp] = useState(false);

  const loadBrowse = async () => {
    setLoading(true);
    try {
      const res = await opportunitiesApi.list({
        q,
        role: roleFilter,
        compensation_type: compFilter,
        work_mode: workModeFilter,
        city: cityFilter,
      });
      setOpportunities(res.opportunities);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load opportunities', 'error');
    } finally {
      setLoading(false);
    }
  };

  const loadMine = async () => {
    if (!user) return;
    setLoading(true);
    try {
      if (tab === 'applied') {
        const res = await opportunitiesApi.myApplications();
        setMyApplications(res.applications);
      } else if (tab === 'manage') {
        const [oppRes, projRes] = await Promise.all([
          opportunitiesApi.list({ owner_id: user.id, status: 'all' }),
          projectsApi.list({ owner_id: user.id, include_unpublished: '1' }),
        ]);
        setMyOpportunities(oppRes.opportunities);
        setMyProjects(projRes.projects);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (tab === 'browse') loadBrowse();
    else loadMine();
  }, [tab, roleFilter, compFilter, workModeFilter, user?.id]);

  useEffect(() => {
    if (user && openCreate) {
      projectsApi.list({ owner_id: user.id, include_unpublished: '1' }).then((r) => setMyProjects(r.projects)).catch(() => {});
    }
  }, [user?.id, openCreate]);

  const openApplicantsDrawer = async (opp: Opportunity) => {
    setApplicantsTarget(opp);
    try {
      const res = await opportunitiesApi.listApplicationsForOpportunity(opp.id);
      setApplicants(res.applications);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to load applicants', 'error');
    }
  };

  const handleStatusChange = async (appId: string, status: ApplicationStatus) => {
    try {
      await opportunitiesApi.updateApplicationStatus(appId, status);
      setApplicants((prev) => prev.map((a) => (a.id === appId ? { ...a, status } : a)));
      showToast(`Candidate marked as ${formatLabel(status)}!`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Status update failed', 'error');
    }
  };

  const handleContactCandidate = async (candidateId: string) => {
    try {
      const res = await messagesApi.startDirectChat(candidateId);
      navigate(`/messages?c=${res.conversation_id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot start chat', 'error');
    }
  };

  const statusBadgeVariant = (status: ApplicationStatus) => {
    if (status === 'accepted') return 'success';
    if (status === 'shortlisted') return 'teal';
    if (status === 'rejected') return 'danger';
    if (status === 'under_review') return 'warning';
    return 'default';
  };

  const compBadgeVariant = (type: CompensationType) => {
    if (type === 'paid') return 'success';
    if (type === 'equity' || type === 'revenue_share') return 'gold';
    if (type === 'unpaid' || type === 'volunteer') return 'warning';
    return 'teal';
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Opportunities & Hiring</h1>
          <p className="text-xs sm:text-sm text-[var(--bn-text-muted)]">
            Transparent paid, equity, revenue-share, and volunteer openings across startups and college projects.
          </p>
        </div>
        <Button
          size="sm"
          onClick={() => {
            if (!user) return navigate('/auth');
            projectsApi.list({ owner_id: user.id, include_unpublished: '1' }).then((r) => setMyProjects(r.projects));
            setCreateModalOpen(true);
          }}
        >
          <Plus className="w-4 h-4" />
          Post Opportunity
        </Button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setTab('browse')}
          className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
            tab === 'browse' ? 'bn-teal-gradient text-[#F7FAFC]' : 'bn-surface text-[var(--bn-text-secondary)]'
          }`}
        >
          Browse Roles
        </button>
        {user && (
          <>
            <button
              type="button"
              onClick={() => setTab('applied')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'applied' ? 'bn-teal-gradient text-[#F7FAFC]' : 'bn-surface text-[var(--bn-text-secondary)]'
              }`}
            >
              My Applications
            </button>
            <button
              type="button"
              onClick={() => setTab('manage')}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold cursor-pointer ${
                tab === 'manage' ? 'bn-teal-gradient text-[#F7FAFC]' : 'bn-surface text-[var(--bn-text-secondary)]'
              }`}
            >
              Manage Openings & Applicants
            </button>
          </>
        )}
      </div>

      {tab === 'browse' && (
        <>
          <Card className="p-4">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                loadBrowse();
              }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3"
            >
              <div className="relative lg:col-span-2">
                <Search className="w-4 h-4 text-[var(--bn-teal-secondary)] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="search"
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Search role, project, or skill..."
                  className="w-full rounded-xl bn-input pl-9 pr-3 py-2 text-xs"
                />
              </div>
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="rounded-xl bn-input px-3 py-2 text-xs"
              >
                <option value="all">All Roles</option>
                {OPPORTUNITY_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
              <select
                value={compFilter}
                onChange={(e) => setCompFilter(e.target.value)}
                className="rounded-xl bn-input px-3 py-2 text-xs"
              >
                <option value="all">All Compensation</option>
                {COMPENSATION_TYPES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={cityFilter}
                  onChange={(e) => setCityFilter(e.target.value)}
                  placeholder="City"
                  className="flex-1 min-w-0 rounded-xl bn-input px-3 py-2 text-xs"
                />
                <Button type="submit" size="sm">
                  Go
                </Button>
              </div>
            </form>
          </Card>

          {loading ? (
            <div className="space-y-4">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : opportunities.length === 0 ? (
            <EmptyState
              icon={<Briefcase className="w-6 h-6" />}
              title="No matching openings"
              description="Adjust your role or compensation filters to explore more openings."
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {opportunities.map((opp) => (
                <Card key={opp.id} hover className="p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar src={opp.project?.logo_url} name={opp.project?.title || 'Project'} size="md" />
                        <div className="min-w-0">
                          <h2 className="font-display font-bold text-base truncate">{opp.title}</h2>
                          <Link
                            to={`/projects/${opp.project_id}`}
                            className="text-xs text-[var(--bn-teal-secondary)] hover:underline truncate block"
                          >
                            {opp.project?.title} · {formatLabel(opp.role_category)}
                          </Link>
                        </div>
                      </div>
                      <Badge variant={compBadgeVariant(opp.compensation_type)}>
                        {formatLabel(opp.compensation_type)}
                      </Badge>
                    </div>

                    {opp.compensation_amount && (
                      <p className="text-xs font-semibold text-[var(--bn-text)] bn-surface-secondary rounded-xl px-3 py-1.5 inline-block">
                        Compensation: {opp.compensation_amount}
                      </p>
                    )}

                    <p className="text-xs text-[var(--bn-text-secondary)] line-clamp-3 leading-relaxed">
                      {opp.responsibilities}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {opp.required_skills.map((s) => (
                        <Badge key={s} variant="teal">
                          {s}
                        </Badge>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[var(--bn-border-subtle)] flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex flex-wrap items-center gap-3 text-[var(--bn-text-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                        {opp.city || 'Global'} ({formatLabel(opp.work_mode)})
                      </span>
                      <span>{opp.openings_count} opening(s)</span>
                      {opp.deadline && (
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5" />
                          Due {opp.deadline}
                        </span>
                      )}
                    </div>

                    {user?.id === opp.owner_id ? (
                      <Button size="sm" variant="secondary" onClick={() => setTab('manage')}>
                        Manage ({opp.applications_count || 0})
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        variant={opp.has_applied ? 'secondary' : 'primary'}
                        disabled={opp.has_applied}
                        onClick={() => (user ? setApplyTarget(opp) : navigate('/auth'))}
                      >
                        {opp.has_applied ? 'Applied' : 'Apply Now'}
                      </Button>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === 'applied' && (
        <div className="space-y-3">
          {loading ? (
            <SkeletonCard />
          ) : myApplications.length === 0 ? (
            <EmptyState
              icon={<CheckCircle2 className="w-6 h-6" />}
              title="No applications submitted yet"
              description="Browse open startup, robotics, AI, and college roles to apply."
              action={<Button onClick={() => setTab('browse')}>Browse Opportunities</Button>}
            />
          ) : (
            myApplications.map((app) => (
              <Card key={app.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-bold text-base">{app.opportunity?.title}</h3>
                    <Badge variant={statusBadgeVariant(app.status)}>{formatLabel(app.status)}</Badge>
                  </div>
                  <Link
                    to={`/projects/${app.opportunity?.project_id}`}
                    className="text-xs text-[var(--bn-teal-secondary)] hover:underline block"
                  >
                    {app.opportunity?.project?.title}
                  </Link>
                  <p className="text-xs text-[var(--bn-text-secondary)] line-clamp-2">{app.intro}</p>
                  <p className="text-[11px] text-[var(--bn-text-muted)]">Submitted {timeAgo(app.created_at)}</p>
                </div>
                <div className="text-xs text-right shrink-0">
                  <p className="text-[var(--bn-text)] font-medium">
                    {app.opportunity?.compensation_type ? formatLabel(app.opportunity.compensation_type) : ''}
                  </p>
                  <p className="text-[var(--bn-text-muted)]">{app.opportunity?.compensation_amount}</p>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {tab === 'manage' && (
        <div className="space-y-4">
          {loading ? (
            <SkeletonCard />
          ) : myOpportunities.length === 0 ? (
            <EmptyState
              icon={<Users className="w-6 h-6" />}
              title="You haven't posted any opportunities yet"
              description="Create an opening linked to one of your projects to recruit co-founders, developers, designers, or interns."
              action={
                <Button onClick={() => setCreateModalOpen(true)}>
                  <Plus className="w-4 h-4" />
                  Post Your First Role
                </Button>
              }
            />
          ) : (
            myOpportunities.map((opp) => (
              <Card key={opp.id} className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-bold text-base">{opp.title}</h3>
                    <Badge variant={opp.status === 'open' ? 'success' : 'warning'}>{opp.status.toUpperCase()}</Badge>
                  </div>
                  <p className="text-xs text-[var(--bn-teal-secondary)]">{opp.project?.title}</p>
                  <p className="text-xs text-[var(--bn-text-muted)]">
                    {formatLabel(opp.compensation_type)} {opp.compensation_amount ? `· ${opp.compensation_amount}` : ''} ·{' '}
                    {opp.applications_count || 0} applicant(s)
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" onClick={() => openApplicantsDrawer(opp)}>
                    <Users className="w-4 h-4" />
                    Review Applicants ({opp.applications_count || 0})
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      const nextStatus = opp.status === 'open' ? 'closed' : 'open';
                      await opportunitiesApi.update(opp.id, { status: nextStatus });
                      loadMine();
                    }}
                  >
                    {opp.status === 'open' ? 'Close' : 'Reopen'}
                  </Button>
                  <Button
                    size="sm"
                    variant="danger"
                    onClick={() => setConfirmDeleteOpp(opp)}
                    aria-label="Delete opportunity"
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </Card>
            ))
          )}
        </div>
      )}

      {applyTarget && (
        <ApplyModal
          open={Boolean(applyTarget)}
          opportunity={applyTarget}
          onClose={() => setApplyTarget(null)}
          onApplied={() => {
            setApplyTarget(null);
            loadBrowse();
          }}
        />
      )}

      <CreateOpportunityModal
        open={createModalOpen}
        projects={myProjects}
        preselectedProjectId={preselectProject}
        onClose={() => setCreateModalOpen(false)}
        onCreated={() => {
          setCreateModalOpen(false);
          if (tab === 'manage') loadMine();
          else loadBrowse();
        }}
      />

      <Modal
        open={Boolean(applicantsTarget)}
        onClose={() => setApplicantsTarget(null)}
        title={`Applicants · ${applicantsTarget?.title || ''}`}
        maxWidth="max-w-2xl"
      >
        <div className="space-y-3">
          {applicants.length === 0 ? (
            <p className="text-sm text-[var(--bn-text-muted)] text-center py-6">No applications received yet.</p>
          ) : (
            applicants.map((app) => (
              <div key={app.id} className="p-4 rounded-xl bn-surface-secondary space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Avatar src={app.applicant?.avatar_url} name={app.applicant?.full_name || 'Applicant'} size="md" />
                    <div>
                      <Link
                        to={`/profile/${app.applicant?.username}`}
                        className="font-display font-bold text-sm hover:text-[var(--bn-teal-secondary)]"
                      >
                        {app.applicant?.full_name}
                      </Link>
                      <p className="text-xs text-[var(--bn-text-muted)]">
                        @{app.applicant?.username} · {app.applicant?.city}
                      </p>
                    </div>
                  </div>
                  <Badge variant={statusBadgeVariant(app.status)}>{formatLabel(app.status)}</Badge>
                </div>

                <p className="text-xs text-[var(--bn-text-secondary)]">{app.intro}</p>
                {app.cover_letter && <p className="text-xs text-[var(--bn-text-muted)] italic">{app.cover_letter}</p>}

                <div className="flex flex-wrap gap-1.5">
                  {app.relevant_skills.map((s) => (
                    <Badge key={s} variant="teal">
                      {s}
                    </Badge>
                  ))}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--bn-border-subtle)]">
                  <div className="flex gap-2 text-xs">
                    {app.portfolio_url && (
                      <a href={app.portfolio_url} target="_blank" rel="noreferrer" className="text-[var(--bn-teal-secondary)] hover:underline">
                        Portfolio
                      </a>
                    )}
                    {app.resume_url && (
                      <a href={app.resume_url} target="_blank" rel="noreferrer" className="text-[var(--bn-teal-secondary)] hover:underline">
                        Resume
                      </a>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(['under_review', 'shortlisted', 'accepted', 'rejected'] as ApplicationStatus[]).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => handleStatusChange(app.id, st)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer ${
                          app.status === st
                            ? 'bn-teal-btn border-[var(--bn-teal)]'
                            : 'bn-surface hover:border-[var(--bn-teal)]'
                        }`}
                      >
                        {formatLabel(st)}
                      </button>
                    ))}
                    <Button size="sm" variant="outline" onClick={() => handleContactCandidate(app.applicant_id)}>
                      <MessageSquare className="w-3.5 h-3.5" />
                      Message
                    </Button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </Modal>

      <ConfirmModal
        open={Boolean(confirmDeleteOpp)}
        onClose={() => !deletingOpp && setConfirmDeleteOpp(null)}
        onConfirm={async () => {
          if (!confirmDeleteOpp) return;
          setDeletingOpp(true);
          try {
            await opportunitiesApi.remove(confirmDeleteOpp.id);
            setConfirmDeleteOpp(null);
            showToast('Opportunity deleted.', 'info');
            loadMine();
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed to delete opportunity', 'error');
          } finally {
            setDeletingOpp(false);
          }
        }}
        title="Delete Opportunity"
        message="Do you want to delete this opportunity? This action cannot be undone."
        confirmLabel="Delete"
        danger
        loading={deletingOpp}
      />
    </div>
  );
}

function CreateOpportunityModal({
  open,
  projects,
  preselectedProjectId,
  onClose,
  onCreated,
}: {
  open: boolean;
  projects: Project[];
  preselectedProjectId?: string;
  onClose: () => void;
  onCreated: () => void;
}) {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [projectId, setProjectId] = useState(preselectedProjectId || projects[0]?.id || '');
  const [title, setTitle] = useState('');
  const [roleCategory, setRoleCategory] = useState<OpportunityRole>('developer');
  const [skills, setSkills] = useState<string[]>([]);
  const [responsibilities, setResponsibilities] = useState('');
  const [openingsCount, setOpeningsCount] = useState(1);
  const [experienceLevel, setExperienceLevel] = useState('Beginner / Student Friendly');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [workMode, setWorkMode] = useState<WorkMode>('remote');
  const [compType, setCompType] = useState<CompensationType>('paid');
  const [compAmount, setCompAmount] = useState('');
  const [deadline, setDeadline] = useState('');
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!projectId && projects.length > 0) setProjectId(preselectedProjectId || projects[0].id);
  }, [projects, preselectedProjectId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!projectId) {
      showToast('Create a project first before posting an opportunity.', 'error');
      return;
    }
    setSaving(true);
    try {
      await opportunitiesApi.create({
        project_id: projectId,
        title,
        role_category: roleCategory,
        required_skills: skills,
        responsibilities,
        openings_count: openingsCount,
        experience_level: experienceLevel,
        city,
        state: stateName,
        work_mode: workMode,
        compensation_type: compType,
        compensation_amount: compAmount,
        deadline: deadline || null,
        application_instructions: instructions,
      });
      showToast('Opportunity published!', 'success');
      onCreated();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to publish opportunity', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title="Post a Project Opportunity" maxWidth="max-w-xl">
      {projects.length === 0 ? (
        <div className="space-y-4 text-center py-4">
          <p className="text-sm text-[var(--bn-text-secondary)]">
            Every opportunity belongs to a project or startup. Publish your project first!
          </p>
          <Button onClick={() => navigate('/create-project')}>Create Project</Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Project *</label>
              <select
                required
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Role Type</label>
              <select
                value={roleCategory}
                onChange={(e) => setRoleCategory(e.target.value as OpportunityRole)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              >
                {OPPORTUNITY_ROLES.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Position Title *</label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Founding Full-Stack Engineer"
              className="w-full rounded-xl bn-input px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Responsibilities *</label>
            <textarea
              required
              minLength={10}
              rows={3}
              value={responsibilities}
              onChange={(e) => setResponsibilities(e.target.value)}
              placeholder="Outline key responsibilities and deliverables..."
              className="w-full rounded-xl bn-input px-3 py-2 text-sm"
            />
          </div>

          <TagInput label="Required Skills" values={skills} onChange={setSkills} />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Compensation Type *</label>
              <select
                value={compType}
                onChange={(e) => setCompType(e.target.value as CompensationType)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              >
                {COMPENSATION_TYPES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
                Compensation Details (Optional)
              </label>
              <input
                type="text"
                value={compAmount}
                onChange={(e) => setCompAmount(e.target.value)}
                placeholder="e.g., ₹35,000/mo, 10% Equity, or Stipend"
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Openings</label>
              <input
                type="number"
                min={1}
                value={openingsCount}
                onChange={(e) => setOpeningsCount(Number(e.target.value) || 1)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              >
                <option value="remote">Remote</option>
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Deadline</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="City (e.g., Pune)"
              className="rounded-xl bn-input px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={stateName}
              onChange={(e) => setStateName(e.target.value)}
              placeholder="State"
              className="rounded-xl bn-input px-3 py-2 text-sm"
            />
            <input
              type="text"
              value={experienceLevel}
              onChange={(e) => setExperienceLevel(e.target.value)}
              placeholder="Experience level"
              className="rounded-xl bn-input px-3 py-2 text-sm"
            />
          </div>

          <input
            type="text"
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="Application instructions (optional)"
            className="w-full rounded-xl bn-input px-3 py-2 text-sm"
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Publish Opportunity
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
