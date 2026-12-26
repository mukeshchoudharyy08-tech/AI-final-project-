import React, { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Laptop, Moon, Plus, Sun, X } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { profilesApi, getAuthToken } from '../../services/api';
import { getInitials } from '../../utils/format';

export function BrandLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-1.5 sm:gap-2.5 select-none">
      <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gradient-to-br from-[#2B2B23] to-[#11120D] flex items-center justify-center border border-[#D8CFBC]/45 shadow-md shrink-0 relative">
        <svg viewBox="0 0 24 24" className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFFBF4]" fill="none" stroke="currentColor" strokeWidth="2.2">
          <path d="M4 7l8-4 8 4v10l-8 4-8-4V7z" />
          <path d="M12 3v18" strokeOpacity="0.65" />
          <path d="M4 7l8 5 8-5" />
        </svg>
        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#D8CFBC] shadow-[0_0_8px_rgba(216,207,188,0.65)]" />
      </div>
      {!compact && (
        <div className="leading-none">
          <span className="font-display font-bold tracking-tight text-sm sm:text-lg text-[var(--bn-text)]">
            BUILD<span className="text-[var(--bn-teal)]">NEST</span>
          </span>
          <p className="hidden sm:block text-[10px] text-[var(--bn-text-muted)] tracking-wide mt-0.5">
            Where Ideas Meet Builders
          </p>
        </div>
      )}
    </div>
  );
}

export function ThemeToggle({ compact = false }: { compact?: boolean }) {
  const { theme, resolvedTheme, setTheme, cycleTheme } = useTheme();

  const handleCycle = () => {
    const next = cycleTheme();
    if (getAuthToken()) {
      profilesApi.updateMe({ theme_preference: next }).catch(() => {});
    }
  };

  const handleSelect = (id: 'dark' | 'light' | 'system') => {
    setTheme(id);
    if (getAuthToken()) {
      profilesApi.updateMe({ theme_preference: id }).catch(() => {});
    }
  };

  if (compact) {
    return (
      <button
        type="button"
        onClick={handleCycle}
        title={`Theme: ${theme} (${resolvedTheme}) — click to switch`}
        aria-label="Toggle theme"
        className="p-2 rounded-xl bn-surface-secondary text-[var(--bn-text-secondary)] hover:text-[var(--bn-teal-secondary)] hover:border-[var(--bn-teal)]/60 transition-colors cursor-pointer"
      >
        {theme === 'system' ? (
          <Laptop className="w-4 h-4" />
        ) : resolvedTheme === 'dark' ? (
          <Moon className="w-4 h-4" />
        ) : (
          <Sun className="w-4 h-4 text-[var(--bn-gold)]" />
        )}
      </button>
    );
  }

  return (
    <div className="inline-flex items-center p-1 rounded-xl bn-surface-secondary gap-1" role="group" aria-label="Theme Switcher">
      {([
        { id: 'dark', icon: Moon, label: 'Dark' },
        { id: 'light', icon: Sun, label: 'Light' },
        { id: 'system', icon: Laptop, label: 'System' },
      ] as const).map((opt) => {
        const Icon = opt.icon;
        const active = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            onClick={() => handleSelect(opt.id)}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-all cursor-pointer ${
              active
                ? 'bn-teal-gradient shadow-sm'
                : 'text-[var(--bn-text-muted)] hover:text-[var(--bn-text)]'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Avatar({
  src,
  name,
  size = 'md',
  online = false,
  storyRing = false,
  circle = false,
}: {
  src?: string;
  name: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  online?: boolean;
  storyRing?: boolean;
  circle?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [src]);

  const sizes = {
    xs: 'w-7 h-7 text-[11px]',
    sm: 'w-9 h-9 text-xs',
    md: 'w-11 h-11 text-sm',
    lg: 'w-16 h-16 text-lg',
    xl: 'w-24 h-24 text-2xl',
  };
  const radius = circle ? 'rounded-full' : 'rounded-2xl';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 ${sizes[size]} ${
        storyRing ? `p-[2px] ${radius} bn-story-ring` : ''
      }`}
    >
      {src && !imgFailed ? (
        <img
          src={src}
          alt={name}
          onError={() => setImgFailed(true)}
          className={`w-full h-full ${radius} object-cover border border-[var(--bn-border)] bg-[var(--bn-bg-secondary)] block`}
        />
      ) : (
        <div className={`w-full h-full ${radius} bn-navy-gradient border border-white/15 flex items-center justify-center font-bold text-[#FAFAFA]`}>
          {getInitials(name)}
        </div>
      )}
      {online && (
        <span
          className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-[var(--bn-success)] border-2 border-[var(--bn-card)]"
          title="Online"
        />
      )}
    </div>
  );
}

export function Badge({
  children,
  variant = 'default',
  className = '',
}: {
  children: React.ReactNode;
  variant?: 'default' | 'teal' | 'cyan' | 'primary' | 'gold' | 'success' | 'warning' | 'danger' | 'demo';
  className?: string;
}) {
  const styles = {
    default: 'bg-[var(--bn-bg-secondary)] text-[var(--bn-text-secondary)] border-[var(--bn-border)]',
    teal: 'bg-[var(--bn-teal-tint)] text-[var(--bn-teal-secondary)] border-[var(--bn-teal)]/40',
    cyan: 'bg-[var(--bn-teal-tint)] text-[var(--bn-teal-secondary)] border-[var(--bn-teal)]/40',
    primary: 'bg-[var(--bn-navy)] text-[#F7FAFC] border-[var(--bn-teal)]/40',
    gold: 'bg-[var(--bn-gold-tint)] text-[var(--bn-gold)] border-[var(--bn-gold)]/45',
    success: 'bg-[var(--bn-success)]/15 text-[var(--bn-success)] border-[var(--bn-success)]/35',
    warning: 'bg-[var(--bn-gold-tint)] text-[var(--bn-warning)] border-[var(--bn-warning)]/40',
    danger: 'bg-[var(--bn-error)]/15 text-[var(--bn-error)] border-[var(--bn-error)]/35',
    demo: 'bg-[var(--bn-bg-secondary)] text-[var(--bn-text-muted)] border-[var(--bn-border)]',
  };
  return (
    <span
      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  className = '',
  loading = false,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline' | 'gold';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
}) {
  const variants = {
    primary: 'bn-teal-btn hover:brightness-105',
    secondary: 'bn-grey-btn border border-[var(--bn-border)] hover:border-white/25',
    outline: 'bg-transparent text-[var(--bn-text)] border border-[var(--bn-border)] hover:bg-[var(--bn-teal-tint)] hover:border-white/25',
    ghost: 'bg-transparent text-[var(--bn-text-secondary)] border border-transparent hover:bg-[var(--bn-bg-secondary)]',
    danger: 'bn-danger-btn hover:brightness-105',
    gold: 'bg-gradient-to-r from-[#F2D69B]/20 to-[#E5BE72]/15 text-[var(--bn-gold)] border border-[var(--bn-gold)]/45 hover:brightness-110',
  };
  const sizes = {
    sm: 'px-3 py-1.5 text-xs rounded-xl',
    md: 'px-4 py-2 text-sm rounded-xl',
    lg: 'px-5 py-2.5 text-sm rounded-xl',
  };

  return (
    <button
      {...props}
      disabled={props.disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-[transform,opacity,border-color,filter,box-shadow] duration-150 hover:-translate-y-[1px] active:scale-[0.97] disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {loading && (
        <span className="w-3.5 h-3.5 rounded-full border-2 border-current border-t-transparent animate-spin" />
      )}
      {children}
    </button>
  );
}

export function Card({
  children,
  className = '',
  hover = false,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div className={`bn-surface rounded-2xl ${hover ? 'bn-card-hover' : ''} ${className}`}>
      {children}
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  children,
  maxWidth = 'max-w-xl',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[95] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/80 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 12 }}
            transition={{ duration: 0.22 }}
            className={`relative z-10 w-full ${maxWidth} bn-surface rounded-2xl shadow-2xl max-h-[90vh] flex flex-col overflow-hidden`}
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--bn-border)]">
              <h3 className="font-display font-bold text-base text-[var(--bn-text)]">{title}</h3>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-xl text-[var(--bn-text-muted)] hover:text-[var(--bn-text)] hover:bg-[var(--bn-bg-secondary)] cursor-pointer"
                aria-label="Close dialog"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 overflow-y-auto">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function ConfirmModal({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = false,
  loading = false,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="max-w-md">
      <p className="text-sm text-[var(--bn-text-secondary)] leading-relaxed mb-5">{message}</p>
      <div className="flex justify-end gap-2.5">
        <Button variant="secondary" onClick={onClose} disabled={loading}>
          Cancel
        </Button>
        <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} loading={loading}>
          {confirmLabel}
        </Button>
      </div>
    </Modal>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="p-10 text-center flex flex-col items-center justify-center">
      <div className="w-12 h-12 rounded-2xl bn-surface-secondary flex items-center justify-center text-[var(--bn-teal-secondary)] mb-4">
        {icon}
      </div>
      <h3 className="font-display font-bold text-base text-[var(--bn-text)] mb-1.5">{title}</h3>
      <p className="text-sm text-[var(--bn-text-muted)] max-w-md mb-5">{description}</p>
      {action}
    </Card>
  );
}

export function SkeletonCard() {
  return (
    <div className="bn-surface rounded-2xl p-5 animate-pulse space-y-3">
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-2xl bg-[var(--bn-bg-secondary)]" />
        <div className="space-y-2 flex-1">
          <div className="h-3.5 w-36 bg-[var(--bn-bg-secondary)] rounded" />
          <div className="h-2.5 w-24 bg-[var(--bn-bg-secondary)] rounded" />
        </div>
      </div>
      <div className="h-3 w-full bg-[var(--bn-bg-secondary)] rounded" />
      <div className="h-3 w-4/5 bg-[var(--bn-bg-secondary)] rounded" />
      <div className="h-36 w-full bg-[var(--bn-bg-secondary)] rounded-xl" />
    </div>
  );
}

export function TagInput({
  label,
  values,
  onChange,
  placeholder = 'Type and press Enter',
}: {
  label: string;
  values: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
}) {
  const [draft, setDraft] = useState('');

  const addTag = () => {
    const clean = draft.trim();
    if (!clean) return;
    if (!values.includes(clean)) {
      onChange([...values, clean]);
    }
    setDraft('');
  };

  return (
    <div>
      <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1.5">{label}</label>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ',') {
              e.preventDefault();
              addTag();
            }
          }}
          placeholder={placeholder}
          className="flex-1 rounded-xl bn-input px-3 py-2 text-sm"
        />
        <Button type="button" variant="secondary" size="sm" onClick={addTag}>
          <Plus className="w-4 h-4" />
          Add
        </Button>
      </div>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mt-2">
          {values.map((tag) => (
            <span
              key={tag}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--bn-teal-tint)] border border-[var(--bn-teal)]/35 text-xs text-[var(--bn-text)]"
            >
              {tag}
              <button
                type="button"
                onClick={() => onChange(values.filter((v) => v !== tag))}
                className="text-[var(--bn-teal-secondary)] hover:text-[var(--bn-text)] cursor-pointer"
                aria-label={`Remove ${tag}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
