import React, { useState } from 'react';
import { safetyApi } from '../../services/api';
import { useToast } from '../../context/ToastContext';
import type { Report } from '../../types';
import { Button, Modal } from '../ui/Primitives';

const REASONS = [
  'Spam or misleading promotion',
  'Harassment or abusive behavior',
  'Scam or deceptive compensation',
  'Inappropriate or unsafe content',
  'Impersonation or fake identity',
];

export function ReportModal({
  open,
  onClose,
  targetType,
  targetId,
  targetLabel,
}: {
  open: boolean;
  onClose: () => void;
  targetType: Report['target_type'];
  targetId: string;
  targetLabel?: string;
}) {
  const [reason, setReason] = useState(REASONS[0]);
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await safetyApi.report({ target_type: targetType, target_id: targetId, reason, details });
      showToast('Report submitted to BuildNest Trust & Safety.', 'success');
      setDetails('');
      onClose();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to submit report', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={`Report ${targetLabel || targetType}`} maxWidth="max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1.5">Reason</label>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-xl bn-input px-3 py-2 text-sm"
          >
            {REASONS.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1.5">
            Additional context (optional)
          </label>
          <textarea
            rows={3}
            value={details}
            onChange={(e) => setDetails(e.target.value)}
            placeholder="Share details that help moderators review this report..."
            className="w-full rounded-xl bn-input px-3 py-2 text-sm"
          />
        </div>
        <div className="flex justify-end gap-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="danger" loading={submitting}>
            Submit Report
          </Button>
        </div>
      </form>
    </Modal>
  );
}
