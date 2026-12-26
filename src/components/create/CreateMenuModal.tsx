import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Briefcase,
  Film,
  Flame,
  Lightbulb,
  PenSquare,
  Rocket,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

export function CreateMenuModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const go = (path: string) => {
    onClose();
    if (!user) {
      navigate(`/auth?redirect=${encodeURIComponent(path)}`);
      return;
    }
    navigate(path);
  };

  const options = [
    {
      title: 'Create Post',
      desc: 'Share build logs, screenshots, GitHub repos, or updates',
      icon: PenSquare,
      action: () => go('/feed?compose=post'),
      accent: 'teal',
    },
    {
      title: 'Upload Reel',
      desc: 'Post a vertical coding, robotics, or startup demo video',
      icon: Film,
      action: () => go('/feed?compose=reel'),
      accent: 'teal',
    },
    {
      title: 'Share Project Update',
      desc: 'Tag one of your projects with a milestone report',
      icon: Flame,
      action: () => go('/feed?compose=progress'),
      accent: 'teal',
    },
    {
      title: 'Launch Startup',
      desc: 'Publish your startup profile, problem, solution & stack',
      icon: Rocket,
      action: () => go('/create-project?category=startup'),
      accent: 'gold',
    },
    {
      title: 'Publish Opportunity',
      desc: 'Recruit co-founders, developers, designers, or interns',
      icon: Briefcase,
      action: () => go('/opportunities?create=1'),
      accent: 'teal',
    },
    {
      title: 'Create Community',
      desc: 'Start a city or technology builder circle',
      icon: Users,
      action: () => go('/communities?create=1'),
      accent: 'teal',
    },
    {
      title: 'Share Idea',
      desc: 'Publish an early concept to attract feedback & teammates',
      icon: Lightbulb,
      action: () => go('/create-project?category=business_idea'),
      accent: 'gold',
    },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 16 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 16 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 w-full max-w-xl bn-surface rounded-2xl shadow-2xl overflow-hidden"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--bn-border)]">
              <div>
                <h2 className="font-display font-bold text-base text-[var(--bn-text)]">Create on BUILDNEST</h2>
                <p className="text-xs text-[var(--bn-text-muted)]">Choose what you want to share or launch</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-[var(--bn-text-muted)] hover:text-[var(--bn-text)] hover:bg-[var(--bn-bg-secondary)] cursor-pointer"
                aria-label="Close create menu"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[75vh] overflow-y-auto">
              {options.map((item, idx) => {
                const Icon = item.icon;
                const isGold = item.accent === 'gold';
                return (
                  <motion.button
                    key={item.title}
                    type="button"
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.025, duration: 0.18 }}
                    onClick={item.action}
                    className="flex items-start gap-3 p-3.5 rounded-xl bn-surface-secondary hover:border-[var(--bn-teal)]/65 text-left transition-all cursor-pointer group"
                  >
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                        isGold
                          ? 'bg-[var(--bn-gold-tint)] text-[var(--bn-gold)] border-[var(--bn-gold)]/40'
                          : 'bg-[var(--bn-teal-tint)] text-[var(--bn-teal-secondary)] border-[var(--bn-teal)]/35'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[var(--bn-text)] group-hover:text-[var(--bn-teal-secondary)]">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[var(--bn-text-muted)] leading-snug mt-0.5">{item.desc}</p>
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
