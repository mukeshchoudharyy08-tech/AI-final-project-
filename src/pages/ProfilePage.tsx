import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Award,
  Briefcase,
  Camera,
  Check,
  Edit3,
  ExternalLink,
  Eye,
  FileText,
  Flag,
  Github,
  Globe,
  GraduationCap,
  Linkedin,
  Lock,
  MapPin,
  MessageSquare,
  Share2,
  ShieldAlert,
  UserCheck,
  UserPlus,
  UserX,
} from 'lucide-react';
import { messagesApi, postsApi, profilesApi, projectsApi, safetyApi, uploadsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Post, Project, UserProfile } from '../types';
import { ACCOUNT_IDENTITIES, AVAILABILITY_OPTIONS } from '../utils/constants';
import { formatLabel } from '../utils/format';
import { Avatar, Badge, Button, Card, EmptyState, Modal, SkeletonCard, TagInput } from '../components/ui/Primitives';
import { ImageCropperModal } from '../components/ui/ImageCropperModal';
import { ReportModal } from '../components/safety/ReportModal';
import { PostCard } from '../components/feed/PostCard';

export function ProfilePage() {
  const { username } = useParams<{ username: string }>();
  const { user, refreshUser, setUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [projects, setProjects] = useState<Project[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'overview' | 'projects' | 'posts'>('overview');
  const [editOpen, setEditOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  const isOwn = Boolean(user && profile && user.id === profile.id);

  const loadProfile = async () => {
    if (!username) return;
    setLoading(true);
    try {
      const res = await profilesApi.get(username);
      setProfile(res.profile);
      if (!res.profile.is_private_profile || (user && user.id === res.profile.id)) {
        const [projRes, postRes] = await Promise.all([
          projectsApi.list({ owner_id: res.profile.id, include_unpublished: user?.id === res.profile.id ? '1' : '' }),
          postsApi.list({ author_id: res.profile.id, limit: '15' }),
        ]);
        setProjects(projRes.projects);
        setPosts(postRes.posts);
      }
    } catch {
      setProfile(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadProfile();
  }, [username, user?.id]);

  const handleFollow = async () => {
    if (!user) return navigate('/auth');
    if (!profile) return;
    try {
      const res = await profilesApi.toggleFollow(profile.id);
      setProfile((p) =>
        p
          ? {
              ...p,
              is_following: res.following,
              followers_count: (p.followers_count || 0) + (res.following ? 1 : -1),
            }
          : p
      );
      showToast(res.following ? `Following ${profile.full_name}` : `Unfollowed ${profile.full_name}`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Action failed', 'error');
    }
  };

  const handleConnect = async () => {
    if (!user) return navigate('/auth');
    if (!profile) return;
    try {
      const res = await profilesApi.toggleConnect(profile.id);
      setProfile((p) => (p ? { ...p, connection_status: res.status } : p));
      showToast(
        res.status === 'accepted'
          ? 'Connection accepted!'
          : res.status === 'pending_sent'
            ? 'Connection request sent!'
            : 'Connection removed.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Connection failed', 'error');
    }
  };

  const handleMessage = async () => {
    if (!user) return navigate('/auth');
    if (!profile) return;
    try {
      const res = await messagesApi.startDirectChat(profile.id);
      navigate(`/messages?c=${res.conversation_id}`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cannot start chat', 'error');
    }
  };

  const handleShare = async () => {
    await navigator.clipboard?.writeText(window.location.href).catch(() => {});
    showToast('Profile link copied to clipboard!', 'success');
  };

  const handleBlock = async () => {
    if (!user) return navigate('/auth');
    if (!profile) return;
    try {
      const res = await safetyApi.toggleBlock(profile.id);
      showToast(res.blocked ? `${profile.full_name} blocked.` : 'User unblocked.', 'info');
      if (res.blocked) navigate('/feed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to block user', 'error');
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

  if (!profile) {
    return (
      <EmptyState
        icon={<UserX className="w-6 h-6" />}
        title="Builder profile unavailable"
        description="This profile does not exist, has been suspended, or is restricted."
        action={<Button onClick={() => navigate('/explore')}>Explore Builders</Button>}
      />
    );
  }

  if (profile.is_private_profile && !isOwn) {
    return (
      <Card className="p-8 text-center space-y-4">
        <div className="flex justify-center">
          <Avatar src={profile.avatar_url} name={profile.full_name} size="xl" />
        </div>
        <div>
          <h1 className="font-display text-2xl font-bold">{profile.full_name}</h1>
          <p className="text-sm text-[var(--bn-text-muted)]">@{profile.username}</p>
        </div>
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bn-surface-secondary text-sm">
          <Lock className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
          This builder profile is set to private.
        </div>
      </Card>
    );
  }

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-5">
      {/* Cover + Profile Header */}
      <Card className="overflow-hidden">
        <div className="h-36 sm:h-48 w-full bn-navy-gradient relative">
          {profile.banner_url && (
            <img src={profile.banner_url} alt="Cover banner" className="w-full h-full object-cover" />
          )}
        </div>
        <div className="px-5 sm:px-7 pb-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-4">
            <Avatar src={profile.avatar_url} name={profile.full_name} size="xl" storyRing />
            <div className="flex flex-wrap items-center gap-2">
              {isOwn ? (
                <Button size="sm" onClick={() => setEditOpen(true)}>
                  <Edit3 className="w-4 h-4" />
                  Edit Profile
                </Button>
              ) : (
                <>
                  <Button size="sm" variant={profile.is_following ? 'secondary' : 'primary'} onClick={handleFollow}>
                    {profile.is_following ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                    {profile.is_following ? 'Following' : 'Follow'}
                  </Button>
                  <Button size="sm" variant="secondary" onClick={handleConnect}>
                    {profile.connection_status === 'accepted'
                      ? 'Connected'
                      : profile.connection_status === 'pending_sent'
                        ? 'Requested'
                        : profile.connection_status === 'pending_received'
                          ? 'Accept Request'
                          : 'Connect'}
                  </Button>
                  <Button size="sm" variant="outline" onClick={handleMessage}>
                    <MessageSquare className="w-4 h-4" />
                    Message
                  </Button>
                </>
              )}
              <Button size="sm" variant="ghost" onClick={handleShare} aria-label="Share profile">
                <Share2 className="w-4 h-4" />
              </Button>
              {!isOwn && user && (
                <>
                  <Button size="sm" variant="ghost" onClick={() => setReportOpen(true)} title="Report user">
                    <Flag className="w-4 h-4 text-[var(--bn-gold)]" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={handleBlock} title="Block user">
                    <ShieldAlert className="w-4 h-4 text-[var(--bn-error)]" />
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-extrabold">{profile.full_name}</h1>
              <Badge variant="primary">{formatLabel(profile.account_identity)}</Badge>
              <Badge variant="gold">{formatLabel(profile.availability)}</Badge>
              {profile.is_demo && <Badge variant="demo">Demo</Badge>}
            </div>
            <p className="text-sm text-[var(--bn-teal-secondary)]">@{profile.username}</p>
            {profile.headline && <p className="text-sm sm:text-base text-[var(--bn-text)] font-medium">{profile.headline}</p>}
            {profile.bio && <p className="text-sm text-[var(--bn-text-secondary)] leading-relaxed max-w-3xl">{profile.bio}</p>}

            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-[var(--bn-text-muted)]">
              {(profile.city || profile.state) && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                  {[profile.city, profile.state, profile.country].filter(Boolean).join(', ')}
                </span>
              )}
              {profile.education && (
                <span className="inline-flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                  {profile.education}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Eye className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                {profile.profile_views} profile views
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-5 pt-2 text-xs">
              <span>
                <strong className="text-[var(--bn-text)]">{profile.followers_count || 0}</strong>{' '}
                <span className="text-[var(--bn-text-muted)]">Followers</span>
              </span>
              <span>
                <strong className="text-[var(--bn-text)]">{profile.following_count || 0}</strong>{' '}
                <span className="text-[var(--bn-text-muted)]">Following</span>
              </span>
              <span>
                <strong className="text-[var(--bn-text)]">{projects.length}</strong>{' '}
                <span className="text-[var(--bn-text-muted)]">Projects & Startups</span>
              </span>
            </div>

            <div className="flex flex-wrap gap-2 pt-3">
              {profile.github_url && (
                <a
                  href={profile.github_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs hover:border-[var(--bn-teal)]"
                >
                  <Github className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                  GitHub
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              )}
              {profile.linkedin_url && (
                <a
                  href={profile.linkedin_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs hover:border-[var(--bn-teal)]"
                >
                  <Linkedin className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                  LinkedIn
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              )}
              {profile.portfolio_url && (
                <a
                  href={profile.portfolio_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs hover:border-[var(--bn-teal)]"
                >
                  <Globe className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                  Portfolio
                  <ExternalLink className="w-3 h-3 opacity-60" />
                </a>
              )}
              {profile.resume_url && (
                <a
                  href={profile.resume_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bn-teal-tint)] border border-[var(--bn-teal)]/45 text-xs hover:brightness-105"
                >
                  <FileText className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                  Resume / CV
                </a>
              )}
            </div>
          </div>
        </div>
      </Card>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-[var(--bn-border-subtle)] pb-2">
        {(['overview', 'projects', 'posts'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold capitalize cursor-pointer transition-colors ${
              tab === t ? 'bn-teal-gradient text-[#F7FAFC]' : 'text-[var(--bn-text-muted)] hover:bg-[var(--bn-bg-secondary)]'
            }`}
          >
            {t === 'projects' ? `Projects (${projects.length})` : t === 'posts' ? `Posts (${posts.length})` : 'Portfolio & Resume'}
          </button>
        ))}
      </div>

      {tab === 'overview' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <Card className="p-5 space-y-4">
            <h2 className="font-display font-bold text-base">Skills & Stack</h2>
            <div className="flex flex-wrap gap-2">
              {profile.skills.length > 0 ? (
                profile.skills.map((s) => (
                  <Badge key={s} variant="teal">
                    {s}
                  </Badge>
                ))
              ) : (
                <p className="text-xs text-[var(--bn-text-muted)]">No skills listed yet.</p>
              )}
            </div>

            <h2 className="font-display font-bold text-base pt-2">Interests</h2>
            <div className="flex flex-wrap gap-2">
              {profile.interests.length > 0 ? (
                profile.interests.map((i) => <Badge key={i}>{i}</Badge>)
              ) : (
                <p className="text-xs text-[var(--bn-text-muted)]">No interests listed yet.</p>
              )}
            </div>
          </Card>

          <Card className="p-5 space-y-4">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Briefcase className="w-4 h-4 text-[var(--bn-teal-secondary)]" />
              Experience & Education
            </h2>
            <div className="space-y-3">
              {profile.experience.map((exp) => (
                <div key={exp.id} className="p-3 rounded-xl bn-surface-secondary">
                  <p className="text-sm font-semibold">{exp.title}</p>
                  <p className="text-xs text-[var(--bn-teal-secondary)]">{exp.organization}</p>
                  <p className="text-[11px] text-[var(--bn-text-muted)] mt-0.5">{exp.period}</p>
                </div>
              ))}
              {profile.education_history.map((edu) => (
                <div key={edu.id} className="p-3 rounded-xl bn-surface-secondary">
                  <p className="text-sm font-semibold">{edu.institution}</p>
                  <p className="text-xs text-[var(--bn-text-secondary)]">{edu.degree}</p>
                  <p className="text-[11px] text-[var(--bn-text-muted)] mt-0.5">{edu.year}</p>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-5 space-y-3 lg:col-span-2">
            <h2 className="font-display font-bold text-base flex items-center gap-2">
              <Award className="w-4 h-4 text-[var(--bn-gold)]" />
              Achievements & Certifications
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {profile.achievements.map((a, idx) => (
                <div key={idx} className="p-3 rounded-xl bn-surface-secondary text-xs flex items-start gap-2">
                  <Check className="w-4 h-4 text-[var(--bn-teal-secondary)] shrink-0 mt-0.5" />
                  <span>{a}</span>
                </div>
              ))}
              {profile.certifications.map((c, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-[var(--bn-gold-tint)] border border-[var(--bn-gold)]/40 text-xs flex items-start gap-2">
                  <Award className="w-4 h-4 text-[var(--bn-gold)] shrink-0 mt-0.5" />
                  <span>{c}</span>
                </div>
              ))}
              {profile.achievements.length === 0 && profile.certifications.length === 0 && (
                <p className="text-xs text-[var(--bn-text-muted)]">No achievements or certifications added yet.</p>
              )}
            </div>
          </Card>
        </div>
      )}

      {tab === 'projects' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {projects.length > 0 ? (
            projects.map((proj) => (
              <Card key={proj.id} hover className="p-5 flex flex-col justify-between gap-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <Avatar src={proj.logo_url} name={proj.title} size="sm" />
                      <div className="min-w-0">
                        <Link to={`/projects/${proj.id}`} className="font-display font-bold text-base hover:text-[var(--bn-teal-secondary)] truncate block">
                          {proj.title}
                        </Link>
                        <p className="text-xs text-[var(--bn-text-muted)]">{formatLabel(proj.category)}</p>
                      </div>
                    </div>
                    <Badge variant="gold">{formatLabel(proj.stage)}</Badge>
                  </div>
                  <p className="text-xs text-[var(--bn-text-secondary)] line-clamp-2">{proj.tagline || proj.description}</p>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[var(--bn-border-subtle)] text-xs">
                  <span className="text-[var(--bn-text-muted)]">{proj.is_published ? 'Published' : 'Unpublished Draft'}</span>
                  <Link to={`/projects/${proj.id}`} className="text-[var(--bn-teal-secondary)] font-medium hover:underline">
                    View Project →
                  </Link>
                </div>
              </Card>
            ))
          ) : (
            <div className="md:col-span-2">
              <EmptyState
                icon={<Briefcase className="w-5 h-5" />}
                title="No projects published yet"
                description={isOwn ? 'Launch your startup, college project, or open-source repo on BUILDNEST.' : 'This builder has not published any projects yet.'}
                action={isOwn ? <Button onClick={() => navigate('/create-project')}>Create Project</Button> : undefined}
              />
            </div>
          )}
        </div>
      )}

      {tab === 'posts' && (
        <div className="space-y-4">
          {posts.length > 0 ? (
            posts.map((post, idx) => (
              <PostCard key={post.id} post={post} index={idx} onPostDeleted={() => setPosts((p) => p.filter((x) => x.id !== post.id))} />
            ))
          ) : (
            <EmptyState
              icon={<MessageSquare className="w-5 h-5" />}
              title="No posts yet"
              description="Updates, project demos, and discussions shared by this builder will appear here."
            />
          )}
        </div>
      )}

      {isOwn && profile && (
        <EditProfileModal
          open={editOpen}
          profile={profile}
          onClose={() => setEditOpen(false)}
          onAvatarSaved={async (updated) => {
            setProfile(updated);
            setUser(updated);
            await refreshUser();
          }}
          onSaved={async () => {
            setEditOpen(false);
            await refreshUser();
            await loadProfile();
          }}
        />
      )}

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="user"
        targetId={profile.id}
        targetLabel={profile.full_name}
      />
    </motion.div>
  );
}

function EditProfileModal({
  open,
  profile,
  onClose,
  onAvatarSaved,
  onSaved,
}: {
  open: boolean;
  profile: UserProfile;
  onClose: () => void;
  onAvatarSaved: (updated: UserProfile) => Promise<void>;
  onSaved: () => Promise<void>;
}) {
  const { showToast } = useToast();
  const [fullName, setFullName] = useState(profile.full_name);
  const [headline, setHeadline] = useState(profile.headline);
  const [bio, setBio] = useState(profile.bio);
  const [city, setCity] = useState(profile.city);
  const [stateName, setStateName] = useState(profile.state);
  const [country, setCountry] = useState(profile.country);
  const [education, setEducation] = useState(profile.education);
  const [profession, setProfession] = useState(profile.profession);
  const [accountIdentity, setAccountIdentity] = useState(profile.account_identity);
  const [availability, setAvailability] = useState(profile.availability);
  const [skills, setSkills] = useState<string[]>(profile.skills);
  const [interests, setInterests] = useState<string[]>(profile.interests);
  const [achievements, setAchievements] = useState<string[]>(profile.achievements);
  const [certifications, setCertifications] = useState<string[]>(profile.certifications);
  const [githubUrl, setGithubUrl] = useState(profile.github_url);
  const [linkedinUrl, setLinkedinUrl] = useState(profile.linkedin_url);
  const [portfolioUrl, setPortfolioUrl] = useState(profile.portfolio_url);
  const [resumeUrl, setResumeUrl] = useState(profile.resume_url);
  const [avatarUrl, setAvatarUrl] = useState(profile.avatar_url);
  const [bannerUrl, setBannerUrl] = useState(profile.banner_url);
  const [cropFile, setCropFile] = useState<File | null>(null);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);

  // Sync form fields whenever modal opens or profile refreshes
  useEffect(() => {
    if (!open) return;
    setFullName(profile.full_name);
    setHeadline(profile.headline);
    setBio(profile.bio);
    setCity(profile.city);
    setStateName(profile.state);
    setCountry(profile.country);
    setEducation(profile.education);
    setProfession(profile.profession);
    setAccountIdentity(profile.account_identity);
    setAvailability(profile.availability);
    setSkills(profile.skills);
    setInterests(profile.interests);
    setAchievements(profile.achievements);
    setCertifications(profile.certifications);
    setGithubUrl(profile.github_url);
    setLinkedinUrl(profile.linkedin_url);
    setPortfolioUrl(profile.portfolio_url);
    setResumeUrl(profile.resume_url);
    setAvatarUrl(profile.avatar_url);
    setBannerUrl(profile.banner_url);
  }, [open, profile]);

  const handleAvatarCropped = async (file: File) => {
    setCropFile(null);
    setUploadingAvatar(true);
    try {
      const up = await uploadsApi.uploadFile(file);
      setAvatarUrl(up.url);
      // Persist immediately so PFP is saved & visible across the whole app even without scrolling to Save Changes
      const res = await profilesApi.updateMe({ avatar_url: up.url });
      await onAvatarSaved(res.profile);
      showToast('Profile picture updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    } finally {
      setUploadingAvatar(false);
    }
  };

  const handleBannerUpload = async (file: File) => {
    try {
      const up = await uploadsApi.uploadFile(file);
      setBannerUrl(up.url);
      const res = await profilesApi.updateMe({ banner_url: up.url });
      await onAvatarSaved(res.profile);
      showToast('Cover banner updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Banner upload failed', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await profilesApi.updateMe({
        full_name: fullName,
        headline,
        bio,
        city,
        state: stateName,
        country,
        education,
        profession,
        account_identity: accountIdentity,
        availability,
        skills,
        interests,
        achievements,
        certifications,
        github_url: githubUrl,
        linkedin_url: linkedinUrl,
        portfolio_url: portfolioUrl,
        resume_url: resumeUrl,
        avatar_url: avatarUrl,
        banner_url: bannerUrl,
      });
      showToast('Profile updated!', 'success');
      await onSaved();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to update profile', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Modal open={open} onClose={onClose} title="Edit Professional Profile" maxWidth="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex flex-wrap items-center gap-4">
            <Avatar src={avatarUrl} name={fullName} size="lg" circle />
            <div className="flex flex-wrap gap-2">
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs cursor-pointer hover:border-[var(--bn-teal)]">
                <Camera className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                {uploadingAvatar ? 'Saving Photo...' : 'Change Avatar'}
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) setCropFile(f);
                  }}
                />
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bn-surface-secondary text-xs cursor-pointer hover:border-[var(--bn-teal)]">
                <Camera className="w-3.5 h-3.5 text-[var(--bn-teal-secondary)]" />
                Upload Banner
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    e.target.value = '';
                    if (f) handleBannerUpload(f);
                  }}
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Identity</label>
              <select
                value={accountIdentity}
                onChange={(e) => setAccountIdentity(e.target.value as typeof accountIdentity)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              >
                {ACCOUNT_IDENTITIES.map((i) => (
                  <option key={i.value} value={i.value}>
                    {i.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Headline</label>
            <input type="text" value={headline} onChange={(e) => setHeadline(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Bio</label>
            <textarea rows={3} value={bio} onChange={(e) => setBio(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">City</label>
              <input type="text" value={city} onChange={(e) => setCity(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">State</label>
              <input type="text" value={stateName} onChange={(e) => setStateName(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Country</label>
              <input type="text" value={country} onChange={(e) => setCountry(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Education</label>
              <input type="text" value={education} onChange={(e) => setEducation(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Availability</label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as typeof availability)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              >
                {AVAILABILITY_OPTIONS.map((a) => (
                  <option key={a.value} value={a.value}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <TagInput label="Skills" values={skills} onChange={setSkills} />
          <TagInput label="Interests" values={interests} onChange={setInterests} />
          <TagInput label="Achievements" values={achievements} onChange={setAchievements} placeholder="Add an achievement" />
          <TagInput label="Certifications" values={certifications} onChange={setCertifications} placeholder="Add a certification" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">GitHub URL</label>
              <input type="text" placeholder="https://github.com/username" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">LinkedIn URL</label>
              <input type="text" placeholder="https://linkedin.com/in/username" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Portfolio URL</label>
              <input type="text" placeholder="https://yoursite.dev" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Resume / CV URL</label>
              <input type="text" placeholder="https://..." value={resumeUrl} onChange={(e) => setResumeUrl(e.target.value)} className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Changes
            </Button>
          </div>
        </form>
      </Modal>
      <ImageCropperModal
        open={Boolean(cropFile)}
        file={cropFile}
        onClose={() => setCropFile(null)}
        onCropComplete={handleAvatarCropped}
      />
    </>
  );
}
