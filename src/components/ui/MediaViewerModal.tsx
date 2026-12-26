import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';

export function MediaViewerModal({
  open,
  onClose,
  mediaUrl,
  mediaType = 'image',
  caption,
}: {
  open: boolean;
  onClose: () => void;
  mediaUrl: string;
  mediaType?: 'image' | 'video';
  caption?: string;
}) {
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center p-3 sm:p-6">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#050507]/94 backdrop-blur-md"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="relative z-10 max-w-4xl w-full flex flex-col items-center gap-3"
          >
            <button
              type="button"
              onClick={onClose}
              className="self-end p-2 rounded-full bg-[var(--bn-card)] text-[#F7FAFC] border border-[var(--bn-border)] hover:border-[var(--bn-teal)] cursor-pointer"
              aria-label="Close media viewer"
            >
              <X className="w-5 h-5" />
            </button>
            {mediaType === 'video' ? (
              <video
                src={mediaUrl}
                controls
                playsInline
                className="max-h-[78vh] w-full rounded-2xl border border-[var(--bn-border)] bg-black"
              />
            ) : (
              <img
                src={mediaUrl}
                alt={caption || 'Media preview'}
                className="max-h-[78vh] w-auto max-w-full rounded-2xl border border-[var(--bn-border)] object-contain"
              />
            )}
            {caption && <p className="text-sm text-[#D4D4D8] text-center">{caption}</p>}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
