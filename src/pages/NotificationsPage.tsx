import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Bell, CheckCheck, Settings } from 'lucide-react';
import { notificationsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import type { Notification } from '../types';
import { timeAgo } from '../utils/format';
import { Avatar, Badge, Button, Card, EmptyState, SkeletonCard } from '../components/ui/Primitives';

export function NotificationsPage() {
  const { setUnreadNotifications } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await notificationsApi.list();
      setNotifications(res.notifications);
      setUnreadNotifications(res.unread_count);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleMarkAll = async () => {
    await notificationsApi.markAllRead();
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    setUnreadNotifications(0);
    showToast('All notifications marked as read.', 'success');
  };

  const handleOpen = async (n: Notification) => {
    if (!n.is_read) {
      await notificationsApi.markRead(n.id);
      setNotifications((prev) => prev.map((x) => (x.id === n.id ? { ...x, is_read: true } : x)));
      setUnreadNotifications((c) => Math.max(0, c - 1));
    }
    navigate(n.link || '/feed');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold">Notifications</h1>
          <p className="text-xs sm:text-sm text-[var(--bn-text-muted)]">
            Likes, comments, connection requests, applications, mentions, and direct messages.
          </p>
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={handleMarkAll}>
            <CheckCheck className="w-4 h-4" />
            Mark all read
          </Button>
          <Link to="/settings">
            <Button size="sm" variant="ghost">
              <Settings className="w-4 h-4" />
              Preferences
            </Button>
          </Link>
        </div>
      </div>

      {loading ? (
        <SkeletonCard />
      ) : notifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-6 h-6" />}
          title="You're all caught up"
          description="When builders interact with your posts, projects, or applications, notifications appear here in real time."
        />
      ) : (
        <div className="space-y-2.5">
          {notifications.map((n, idx) => (
            <motion.div
              key={n.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: Math.min(idx * 0.03, 0.2) }}
            >
              <Card
                className={`p-4 flex items-center justify-between gap-3 transition-colors ${
                  !n.is_read ? 'border-[var(--bn-teal)] bg-[var(--bn-teal-tint)]/35' : 'hover:border-[var(--bn-teal)]/45'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleOpen(n)}
                  className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                >
                  <Avatar src={n.actor?.avatar_url} name={n.actor?.full_name || 'BUILDNEST'} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-semibold truncate">{n.title}</p>
                      {!n.is_read && <Badge variant="gold">New</Badge>}
                    </div>
                    <p className="text-xs text-[var(--bn-text-secondary)] mt-0.5">{n.body}</p>
                    <p className="text-[11px] text-[var(--bn-text-muted)] mt-1">{timeAgo(n.created_at)}</p>
                  </div>
                </button>
              </Card>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}
