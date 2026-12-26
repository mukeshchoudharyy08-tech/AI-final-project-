import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Check, Compass, Rocket, Users } from 'lucide-react';
import { communitiesApi, profilesApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { AVAILABILITY_OPTIONS } from '../utils/constants';
import type { Community } from '../types';
import { BrandLogo, Button, Card } from '../components/ui/Primitives';

export function OnboardingPage() {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [headline, setHeadline] = useState(user?.headline || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [availability, setAvailability] = useState(user?.availability || 'looking_for_collaborators');
  const [githubUrl, setGithubUrl] = useState(user?.github_url || '');
  const [linkedinUrl, setLinkedinUrl] = useState(user?.linkedin_url || '');
  const [portfolioUrl, setPortfolioUrl] = useState(user?.portfolio_url || '');
  const [communities, setCommunities] = useState<Community[]>([]);
  const [joinedIds, setJoinedIds] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    communitiesApi.list().then((res) => setCommunities(res.communities.slice(0, 4))).catch(() => {});
  }, []);

  const toggleCommunity = async (id: string) => {
    try {
      const res = await communitiesApi.toggleMembership(id);
      setJoinedIds((prev) => {
        const next = new Set(prev);
        if (res.is_member) next.add(id);
        else next.delete(id);
        return next;
      });
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to join community', 'error');
    }
  };

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await profilesApi.updateMe({
        headline,
        bio,
        availability,
        github_url: githubUrl,
        linkedin_url: linkedinUrl,
        portfolio_url: portfolioUrl,
        onboarding_completed: true,
      });
      await refreshUser();
      showToast('Your BUILDNEST profile is live!', 'success');
      navigate('/feed');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save onboarding', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bn-bg)] text-[var(--bn-text)] py-10 px-4 flex flex-col items-center justify-center">
      <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <BrandLogo />
          <button
            type="button"
            onClick={() => navigate('/feed')}
            className="text-xs text-[var(--bn-teal-secondary)] hover:underline cursor-pointer"
          >
            Skip to Feed
          </button>
        </div>

        <Card className="p-6 sm:p-8 space-y-6">
          <div>
            <h1 className="font-display text-2xl font-bold">Set up your builder presence</h1>
            <p className="text-sm text-[var(--bn-text-muted)] mt-1">
              Help founders, teammates, and nearby builders understand what you want to create.
            </p>
          </div>

          <form onSubmit={handleComplete} className="space-y-4">
            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1.5">
                Professional Headline
              </label>
              <input
                type="text"
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g., Full-Stack Engineer building AI developer tools in Navi Mumbai"
                className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1.5">Bio</label>
              <textarea
                rows={3}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell the community what you are learning, building, or looking for..."
                className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1.5">Availability</label>
              <select
                value={availability}
                onChange={(e) => setAvailability(e.target.value as typeof availability)}
                className="w-full rounded-xl bn-input px-3.5 py-2.5 text-sm"
              >
                {AVAILABILITY_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">GitHub URL</label>
                <input type="url" value={githubUrl} onChange={(e) => setGithubUrl(e.target.value)} placeholder="https://github.com/..." className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">LinkedIn URL</label>
                <input type="url" value={linkedinUrl} onChange={(e) => setLinkedinUrl(e.target.value)} placeholder="https://linkedin.com/in/..." className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Portfolio URL</label>
                <input type="url" value={portfolioUrl} onChange={(e) => setPortfolioUrl(e.target.value)} placeholder="https://..." className="w-full rounded-xl bn-input px-3 py-2 text-sm" />
              </div>
            </div>

            {communities.length > 0 && (
              <div className="pt-2 space-y-2.5">
                <p className="text-xs font-semibold text-[var(--bn-teal-secondary)] flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  Join Starter Communities
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {communities.map((c) => {
                    const joined = joinedIds.has(c.id) || c.is_member;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => toggleCommunity(c.id)}
                        className={`p-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          joined
                            ? 'bg-[var(--bn-teal-tint)] border-[var(--bn-teal)]'
                            : 'bn-surface-secondary hover:border-[var(--bn-teal)]/50'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold truncate">{c.name}</p>
                          <p className="text-[11px] text-[var(--bn-text-muted)] truncate">{c.category}</p>
                        </div>
                        {joined ? (
                          <Check className="w-4 h-4 text-[var(--bn-teal-secondary)] shrink-0" />
                        ) : (
                          <Compass className="w-4 h-4 text-[var(--bn-text-muted)] shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <Button type="submit" loading={saving} className="w-full py-2.5">
              <Rocket className="w-4 h-4" />
              Launch into BUILDNEST
            </Button>
          </form>
        </Card>
      </motion.div>
    </div>
  );
}
