import React, { useState } from 'react';
import { opportunitiesApi, uploadsApi } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import type { Opportunity } from '../../types';
import { formatLabel } from '../../utils/format';
import { Badge, Button, Modal, TagInput } from '../ui/Primitives';

export function ApplyModal({
  open,
  opportunity,
  onClose,
  onApplied,
}: {
  open: boolean;
  opportunity: Opportunity;
  onClose: () => void;
  onApplied: () => void;
}) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [resumeUrl, setResumeUrl] = useState(user?.resume_url || '');
  const [portfolioUrl, setPortfolioUrl] = useState(user?.portfolio_url || user?.github_url || '');
  const [skills, setSkills] = useState<string[]>(user?.skills?.slice(0, 6) || []);
  const [intro, setIntro] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleResumeUpload = async (file: File) => {
    try {
      const up = await uploadsApi.uploadFile(file);
      setResumeUrl(up.url);
      showToast('Resume attached!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Resume upload failed', 'error');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (intro.trim().length < 10) {
      showToast('Please write at least 10 characters in your introduction.', 'error');
      return;
    }
    setSubmitting(true);
    try {
      await opportunitiesApi.apply(opportunity.id, {
        resume_url: resumeUrl,
        portfolio_url: portfolioUrl,
        relevant_skills: skills,
        intro: intro.trim(),
        cover_letter: coverLetter.trim(),
      });
      showToast('Application submitted successfully!', 'success');
      onApplied();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not submit application', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Apply: ${opportunity.title}`} maxWidth="max-w-lg">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="p-3.5 rounded-xl bn-surface-secondary flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-xs font-semibold text-[var(--bn-teal-secondary)]">{opportunity.project?.title}</p>
            <p className="text-[11px] text-[var(--bn-text-muted)]">
              {formatLabel(opportunity.work_mode)} · {opportunity.city || 'Remote'}
            </p>
          </div>
          <Badge variant={opportunity.compensation_type === 'paid' ? 'success' : 'gold'}>
            {formatLabel(opportunity.compensation_type)}
            {opportunity.compensation_amount ? `: ${opportunity.compensation_amount}` : ''}
          </Badge>
        </div>

        {opportunity.application_instructions && (
          <p className="text-xs text-[var(--bn-text-secondary)] bn-surface-secondary rounded-xl p-3">
            <strong>Founder note:</strong> {opportunity.application_instructions}
          </p>
        )}

        <div>
          <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
            Short Introduction *
          </label>
          <textarea
            required
            rows={3}
            value={intro}
            onChange={(e) => setIntro(e.target.value)}
            placeholder="Why are you excited about this project and what relevant experience do you bring?"
            className="w-full rounded-xl bn-input px-3 py-2 text-sm"
          />
        </div>

        <TagInput label="Relevant Skills" values={skills} onChange={setSkills} />

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
              Portfolio / GitHub URL
            </label>
            <input
              type="url"
              value={portfolioUrl}
              onChange={(e) => setPortfolioUrl(e.target.value)}
              placeholder="https://github.com/..."
              className="w-full rounded-xl bn-input px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
              Resume Link or PDF
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={resumeUrl}
                onChange={(e) => setResumeUrl(e.target.value)}
                placeholder="https://... or upload PDF"
                className="flex-1 min-w-0 rounded-xl bn-input px-3 py-2 text-sm"
              />
              <label className="px-2.5 py-2 rounded-xl bn-surface-secondary text-xs cursor-pointer hover:border-[var(--bn-teal)] shrink-0">
                PDF
                <input
                  type="file"
                  accept="application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleResumeUpload(f);
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">
            Cover Letter (Optional)
          </label>
          <textarea
            rows={2}
            value={coverLetter}
            onChange={(e) => setCoverLetter(e.target.value)}
            placeholder="Additional details, availability, or links to demos..."
            className="w-full rounded-xl bn-input px-3 py-2 text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={submitting}>
            Submit Application
          </Button>
        </div>
      </form>
    </Modal>
  );
}
