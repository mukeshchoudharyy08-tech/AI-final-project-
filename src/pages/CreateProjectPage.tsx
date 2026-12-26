import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Image as ImageIcon, Rocket, Save, Video } from 'lucide-react';
import { projectsApi, uploadsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { ProjectCategory, ProjectStage, WorkMode } from '../types';
import { PROJECT_CATEGORIES, PROJECT_STAGES } from '../utils/constants';
import { Button, Card, TagInput } from '../components/ui/Primitives';

const DRAFT_KEY = 'buildnest_project_draft';

export function CreateProjectPage() {
  const [searchParams] = useSearchParams();
  const editId = searchParams.get('edit');
  const initialCat = (searchParams.get('category') as ProjectCategory) || 'startup';
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [tagline, setTagline] = useState('');
  const [description, setDescription] = useState('');
  const [problemStatement, setProblemStatement] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [category, setCategory] = useState<ProjectCategory>(initialCat);
  const [stage, setStage] = useState<ProjectStage>('idea');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [city, setCity] = useState(user?.city || '');
  const [stateName, setStateName] = useState(user?.state || '');
  const [country, setCountry] = useState(user?.country || 'India');
  const [workMode, setWorkMode] = useState<WorkMode>('remote');
  const [teamSize, setTeamSize] = useState(1);
  const [techStack, setTechStack] = useState<string[]>([]);
  const [requiredSkills, setRequiredSkills] = useState<string[]>([]);
  const [githubUrl, setGithubUrl] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [collaborationType, setCollaborationType] = useState('Co-building & Open Collaboration');
  const [hiringRequirements, setHiringRequirements] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (editId) {
      projectsApi
        .get(editId)
        .then((res) => {
          const p = res.project;
          setTitle(p.title);
          setTagline(p.tagline);
          setDescription(p.description);
          setProblemStatement(p.problem_statement);
          setProposedSolution(p.proposed_solution);
          setCategory(p.category);
          setStage(p.stage);
          setLogoUrl(p.logo_url);
          setCoverUrl(p.cover_url);
          setDemoVideoUrl(p.demo_video_url);
          setCity(p.city);
          setStateName(p.state);
          setCountry(p.country);
          setWorkMode(p.work_mode);
          setTeamSize(p.team_size);
          setTechStack(p.tech_stack);
          setRequiredSkills(p.required_skills);
          setGithubUrl(p.github_url);
          setWebsiteUrl(p.website_url);
          setCollaborationType(p.collaboration_type);
          setHiringRequirements(p.hiring_requirements);
          setIsPublished(p.is_published);
        })
        .catch(() => showToast('Failed to load project for editing', 'error'));
    } else {
      try {
        const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
        if (draft && draft.title) {
          setTitle(draft.title || '');
          setTagline(draft.tagline || '');
          setDescription(draft.description || '');
          setCategory(draft.category || initialCat);
        }
      } catch {
        // ignore
      }
    }
  }, [editId]);

  const handleSaveDraft = () => {
    localStorage.setItem(DRAFT_KEY, JSON.stringify({ title, tagline, description, category }));
    showToast('Draft saved locally!', 'info');
  };

  const handleUpload = async (file: File, setter: (url: string) => void) => {
    try {
      const res = await uploadsApi.uploadFile(file);
      setter(res.url);
      showToast('Media uploaded!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Upload failed', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        tagline,
        description,
        problem_statement: problemStatement,
        proposed_solution: proposedSolution,
        category,
        stage,
        logo_url: logoUrl,
        cover_url: coverUrl,
        demo_video_url: demoVideoUrl,
        city,
        state: stateName,
        country,
        work_mode: workMode,
        team_size: teamSize,
        tech_stack: techStack,
        required_skills: requiredSkills,
        github_url: githubUrl,
        website_url: websiteUrl,
        collaboration_type: collaborationType,
        hiring_requirements: hiringRequirements,
        is_published: isPublished,
      };
      if (editId) {
        const res = await projectsApi.update(editId, payload);
        showToast('Project updated!', 'success');
        navigate(`/projects/${res.project.id}`);
      } else {
        const res = await projectsApi.create(payload);
        localStorage.removeItem(DRAFT_KEY);
        showToast('Project published to BUILDNEST!', 'success');
        navigate(`/projects/${res.project.id}`);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save project', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs text-[var(--bn-teal-secondary)] hover:underline cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        Back
      </button>

      <Card className="p-6 sm:p-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-extrabold">
              {editId ? 'Edit Project / Startup' : 'Launch a Project or Startup'}
            </h1>
            <p className="text-xs sm:text-sm text-[var(--bn-text-muted)] mt-1">
              Publish your idea, college capstone, robotics build, open-source repo, or startup to attract collaborators.
            </p>
          </div>
          {!editId && (
            <Button type="button" variant="secondary" size="sm" onClick={handleSaveDraft}>
              <Save className="w-3.5 h-3.5" />
              Save Draft
            </Button>
          )}
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Project Title *</label>
              <input
                type="text"
                required
                minLength={2}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., GridPulse OS"
                className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Short Tagline</label>
              <input
                type="text"
                value={tagline}
                onChange={(e) => setTagline(e.target.value)}
                placeholder="One-line value proposition"
                className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ProjectCategory)}
                className="w-full rounded-xl bn-input px-3 py-2.5 text-sm"
              >
                {PROJECT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Current Stage</label>
              <select
                value={stage}
                onChange={(e) => setStage(e.target.value as ProjectStage)}
                className="w-full rounded-xl bn-input px-3 py-2.5 text-sm"
              >
                {PROJECT_STAGES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Work Mode</label>
              <select
                value={workMode}
                onChange={(e) => setWorkMode(e.target.value as WorkMode)}
                className="w-full rounded-xl bn-input px-3 py-2.5 text-sm"
              >
                <option value="remote">Remote</option>
                <option value="onsite">On-site</option>
                <option value="hybrid">Hybrid</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
              Detailed Description *
            </label>
            <textarea
              required
              minLength={10}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Explain what you are building, why it matters, and your roadmap..."
              className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Problem Being Solved</label>
              <textarea
                rows={3}
                value={problemStatement}
                onChange={(e) => setProblemStatement(e.target.value)}
                placeholder="What pain point does this address?"
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Proposed Solution</label>
              <textarea
                rows={3}
                value={proposedSolution}
                onChange={(e) => setProposedSolution(e.target.value)}
                placeholder="How does your architecture or product solve it?"
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
          </div>

          {/* Drag & Drop Media Uploads */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleUpload(f, setLogoUrl);
              }}
              className="p-3 rounded-xl bn-surface-secondary space-y-2"
            >
              <p className="text-xs font-medium">Project Logo</p>
              {logoUrl && <img src={logoUrl} alt="Logo preview" className="w-14 h-14 rounded-xl object-cover" />}
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--bn-teal-secondary)] cursor-pointer">
                <ImageIcon className="w-3.5 h-3.5" />
                Upload or Drop Logo
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f, setLogoUrl);
                  }}
                />
              </label>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleUpload(f, setCoverUrl);
              }}
              className="p-3 rounded-xl bn-surface-secondary space-y-2"
            >
              <p className="text-xs font-medium">Cover Image</p>
              {coverUrl && <img src={coverUrl} alt="Cover preview" className="w-full h-16 rounded-xl object-cover" />}
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--bn-teal-secondary)] cursor-pointer">
                <ImageIcon className="w-3.5 h-3.5" />
                Upload or Drop Cover
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f, setCoverUrl);
                  }}
                />
              </label>
            </div>

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                const f = e.dataTransfer.files?.[0];
                if (f) handleUpload(f, setDemoVideoUrl);
              }}
              className="p-3 rounded-xl bn-surface-secondary space-y-2"
            >
              <p className="text-xs font-medium">Demo Video</p>
              {demoVideoUrl && <video src={demoVideoUrl} muted className="w-full h-16 rounded-xl object-cover bg-black" />}
              <label className="inline-flex items-center gap-1.5 text-xs text-[var(--bn-teal-secondary)] cursor-pointer">
                <Video className="w-3.5 h-3.5" />
                Upload or Drop Video
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload(f, setDemoVideoUrl);
                  }}
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Navi Mumbai"
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">State</label>
              <input
                type="text"
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="Maharashtra"
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Country</label>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Team Size</label>
              <input
                type="number"
                min={1}
                value={teamSize}
                onChange={(e) => setTeamSize(Number(e.target.value) || 1)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
          </div>

          <TagInput label="Technology Stack" values={techStack} onChange={setTechStack} placeholder="e.g., React, Python, ROS2" />
          <TagInput label="Required Skills" values={requiredSkills} onChange={setRequiredSkills} placeholder="e.g., UI/UX, Embedded C" />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">GitHub URL</label>
              <input
                type="url"
                value={githubUrl}
                onChange={(e) => setGithubUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Website URL</label>
              <input
                type="url"
                value={websiteUrl}
                onChange={(e) => setWebsiteUrl(e.target.value)}
                placeholder="https://..."
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
                Collaboration Requirements
              </label>
              <input
                type="text"
                value={collaborationType}
                onChange={(e) => setCollaborationType(e.target.value)}
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
                Hiring Requirements
              </label>
              <input
                type="text"
                value={hiringRequirements}
                onChange={(e) => setHiringRequirements(e.target.value)}
                placeholder="e.g., Seeking co-founder & frontend intern"
                className="w-full rounded-xl bn-input px-3 py-2 text-sm"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs text-[var(--bn-text-secondary)] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="accent-zinc-300"
            />
            Publish immediately to BUILDNEST Discover (uncheck to save as private draft)
          </label>

          <div className="flex justify-end gap-2.5 pt-2">
            <Button type="button" variant="secondary" onClick={() => navigate(-1)}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              <Rocket className="w-4 h-4" />
              {editId ? 'Save Project Updates' : 'Publish Project'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
