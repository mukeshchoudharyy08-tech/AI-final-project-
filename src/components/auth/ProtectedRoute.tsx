import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export function ProtectedRoute({
  children,
  requireAdmin = false,
}: {
  children: React.ReactNode;
  requireAdmin?: boolean;
}) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen bg-[var(--bn-bg)] flex flex-col items-center justify-center gap-3">
        <div className="w-10 h-10 rounded-2xl bn-teal-gradient animate-pulse border border-[var(--bn-teal)]/50" />
        <p className="text-sm text-[var(--bn-text-muted)]">Loading BUILDNEST...</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to={`/auth?redirect=${encodeURIComponent(location.pathname + location.search)}`} replace />;
  }

  if (requireAdmin && user.role !== 'admin' && user.role !== 'moderator') {
    return <Navigate to="/feed" replace />;
  }

  return <>{children}</>;
}
