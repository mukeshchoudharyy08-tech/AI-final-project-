import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  Camera,
  CheckCircle2,
  KeyRound,
  Lock,
  LogOut,
  Monitor,
  Palette,
  Shield,
  Trash2,
  User,
} from 'lucide-react';
import { authApi, backendMode, profilesApi, safetyApi, uploadsApi } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import type { SessionInfo, UserProfile } from '../types';
import { AVAILABILITY_OPTIONS } from '../utils/constants';
import { Avatar, Badge, Button, Card, ConfirmModal, Modal } from '../components/ui/Primitives';
import { ImageCropperModal } from '../components/ui/ImageCropperModal';

export function SettingsPage() {
  const { user, refreshUser, setUser, logout } = useAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [section, setSection] = useState<'account' | 'profile' | 'privacy' | 'notifications' | 'appearance' | 'security'>(
    'account'
  );

  const [newEmail, setNewEmail] = useState(user?.email || '');
  const [emailPassword, setEmailPassword] = useState('');
  const [currentPass, setCurrentPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [verifyCode, setVerifyCode] = useState('');
  const [devVerifyNotice, setDevVerifyNotice] = useState('');

  const [isPrivate, setIsPrivate] = useState(Boolean(user?.is_private_profile));
  const [whoCanMsg, setWhoCanMsg] = useState(user?.who_can_message || 'everyone');
  const [whoCanViewProj, setWhoCanViewProj] = useState(user?.who_can_view_projects || 'everyone');
  const [hideLocation, setHideLocation] = useState(Boolean(user?.hide_location));
  const [emailNotifs, setEmailNotifs] = useState(user?.email_notifications ?? true);
  const [inAppNotifs, setInAppNotifs] = useState(user?.in_app_notifications ?? true);
  const [msgNotifs, setMsgNotifs] = useState(user?.message_notifications ?? true);
  const [availability, setAvailability] = useState(user?.availability || 'looking_for_collaborators');

  const [blockedUsers, setBlockedUsers] = useState<UserProfile[]>([]);
  const [sessions, setSessions] = useState<SessionInfo[]>([]);

  const [logoutAllConfirm, setLogoutAllConfirm] = useState(false);
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [avatarCropFile, setAvatarCropFile] = useState<File | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);

  useEffect(() => {
    if (section === 'privacy') {
      safetyApi.listBlocked().then((r) => setBlockedUsers(r.blocked_users)).catch(() => {});
    } else if (section === 'security') {
      authApi.getSessions().then((r) => setSessions(r.sessions)).catch(() => {});
    }
  }, [section]);

  const handleSavePrivacyOrNotif = async () => {
    try {
      await profilesApi.updateMe({
        is_private_profile: isPrivate,
        who_can_message: whoCanMsg,
        who_can_view_projects: whoCanViewProj,
        hide_location: hideLocation,
        email_notifications: emailNotifs,
        in_app_notifications: inAppNotifs,
        message_notifications: msgNotifs,
        availability,
      });
      await refreshUser();
      showToast('Settings saved!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings', 'error');
    }
  };

  const handleEmailUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.updateEmail(newEmail, emailPassword);
      await refreshUser();
      setEmailPassword('');
      showToast('Email updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Email update failed', 'error');
    }
  };

  const handlePasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await authApi.updatePassword(currentPass, newPass);
      setCurrentPass('');
      setNewPass('');
      showToast('Password updated!', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Password change failed', 'error');
    }
  };

  const handleThemeChange = async (next: 'dark' | 'light' | 'system') => {
    setTheme(next);
    try {
      await profilesApi.updateMe({ theme_preference: next });
      showToast(`Theme set to ${next}.`, 'info');
    } catch {
      // local theme applied
    }
  };

  const handleLogoutAll = async () => {
    await authApi.logoutAll();
    await refreshUser();
    setLogoutAllConfirm(false);
    navigate('/auth');
  };

  const handleDeleteAccount = async () => {
    try {
      await authApi.deleteAccount(deletePassword);
      await refreshUser();
      showToast('Account permanently deleted.', 'info');
      navigate('/auth');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete account', 'error');
    }
  };

  const menu = [
    { id: 'account' as const, label: 'Account', icon: User },
    { id: 'profile' as const, label: 'Profile & Availability', icon: Shield },
    { id: 'privacy' as const, label: 'Privacy & Blocks', icon: Lock },
    { id: 'notifications' as const, label: 'Notifications', icon: Bell },
    { id: 'appearance' as const, label: 'Appearance', icon: Palette },
    { id: 'security' as const, label: 'Security & Sessions', icon: KeyRound },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div>
        <h1 className="font-display text-2xl font-extrabold">Settings</h1>
        <p className="text-xs text-[var(--bn-text-muted)]">
          Backend mode: {backendMode === 'supabase' ? 'Supabase Connected' : 'Local SQLite Development Mode'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
        <Card className="p-2.5 h-fit space-y-1">
          {menu.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs sm:text-sm font-medium cursor-pointer text-left ${
                  section === item.id ? 'bn-teal-gradient text-[#F7FAFC]' : 'text-[var(--bn-text-secondary)] hover:bg-[var(--bn-bg-secondary)]'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                {item.label}
              </button>
            );
          })}
        </Card>

        <div className="md:col-span-3 space-y-5">
          {section === 'account' && (
            <div className="space-y-5">
              <Card className="p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-display font-bold text-base">Account Information</h2>
                    <p className="text-xs text-[var(--bn-text-muted)]">
                      @{user?.username} · {user?.email}
                    </p>
                  </div>
                  <Badge variant={user?.is_verified_email ? 'success' : 'warning'}>
                    {user?.is_verified_email ? 'Verified Email' : 'Unverified Email'}
                  </Badge>
                </div>

                {!user?.is_verified_email && (
                  <div className="p-3 rounded-xl bn-surface-secondary space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs">Verify your email address</span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          const res = await authApi.requestVerification();
                          if (res.dev_verification_code) {
                            setDevVerifyNotice(`Code: ${res.dev_verification_code}`);
                            setVerifyCode(res.dev_verification_code);
                          }
                        }}
                      >
                        Generate Code
                      </Button>
                    </div>
                    {devVerifyNotice && <p className="text-xs text-[var(--bn-teal-secondary)]">{devVerifyNotice}</p>}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={verifyCode}
                        onChange={(e) => setVerifyCode(e.target.value)}
                        placeholder="Verification code"
                        className="flex-1 rounded-xl bn-input px-3 py-1.5 text-xs"
                      />
                      <Button
                        size="sm"
                        onClick={async () => {
                          await authApi.verifyEmail(verifyCode);
                          await refreshUser();
                          showToast('Email verified!', 'success');
                        }}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verify
                      </Button>
                    </div>
                  </div>
                )}

                <form onSubmit={handleEmailUpdate} className="space-y-3 pt-2 border-t border-[var(--bn-border-subtle)]">
                  <h3 className="text-sm font-semibold">Edit Email</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="email"
                      required
                      value={newEmail}
                      onChange={(e) => setNewEmail(e.target.value)}
                      placeholder="New email address"
                      className="rounded-xl bn-input px-3 py-2 text-sm"
                    />
                    <input
                      type="password"
                      required
                      value={emailPassword}
                      onChange={(e) => setEmailPassword(e.target.value)}
                      placeholder="Current password to confirm"
                      className="rounded-xl bn-input px-3 py-2 text-sm"
                    />
                  </div>
                  <Button type="submit" size="sm">
                    Update Email
                  </Button>
                </form>

                <form onSubmit={handlePasswordUpdate} className="space-y-3 pt-4 border-t border-[var(--bn-border-subtle)]">
                  <h3 className="text-sm font-semibold">Change Password</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="password"
                      required
                      value={currentPass}
                      onChange={(e) => setCurrentPass(e.target.value)}
                      placeholder="Current password"
                      className="rounded-xl bn-input px-3 py-2 text-sm"
                    />
                    <input
                      type="password"
                      required
                      minLength={8}
                      value={newPass}
                      onChange={(e) => setNewPass(e.target.value)}
                      placeholder="New password (min 8 chars)"
                      className="rounded-xl bn-input px-3 py-2 text-sm"
                    />
                  </div>
                  <Button type="submit" size="sm">
                    Update Password
                  </Button>
                </form>
              </Card>

              <Card className="p-5 border-[var(--bn-error)]/40 space-y-3">
                <h2 className="font-display font-bold text-base text-[var(--bn-error)]">Danger Zone: Delete Account</h2>
                <p className="text-xs text-[var(--bn-text-muted)]">
                  Permanently deletes your profile, projects, posts, messages, and applications. This cannot be undone.
                </p>
                <Button variant="danger" size="sm" onClick={() => setDeleteConfirmOpen(true)}>
                  <Trash2 className="w-4 h-4" />
                  Delete My Account
                </Button>
              </Card>
            </div>
          )}

          {section === 'profile' && (
            <Card className="p-5 space-y-5">
              <h2 className="font-display font-bold text-base">Profile & Portfolio</h2>

              {/* Direct Profile Picture Upload & Crop inside Settings */}
              <div className="p-4 rounded-xl bn-surface-secondary flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <Avatar src={user?.avatar_url} name={user?.full_name || 'Builder'} size="lg" circle />
                  <div>
                    <p className="text-sm font-semibold text-[var(--bn-text)]">Profile Picture</p>
                    <p className="text-xs text-[var(--bn-text-muted)]">
                      Upload and crop your builder avatar. Updates across feed, stories, and chat.
                    </p>
                  </div>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bn-teal-btn text-xs font-medium cursor-pointer hover:brightness-105">
                  <Camera className="w-3.5 h-3.5" />
                  {savingAvatar ? 'Updating...' : 'Change Photo'}
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={savingAvatar}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = '';
                      if (f) setAvatarCropFile(f);
                    }}
                  />
                </label>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Availability Status</label>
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
              <div className="flex gap-2">
                <Button size="sm" onClick={handleSavePrivacyOrNotif}>
                  Save Availability
                </Button>
                <Button size="sm" variant="secondary" onClick={() => navigate(`/profile/${user?.username}`)}>
                  Edit Full Portfolio & Resume
                </Button>
              </div>
            </Card>
          )}

          {section === 'privacy' && (
            <Card className="p-5 space-y-4">
              <h2 className="font-display font-bold text-base">Privacy Controls</h2>

              <label className="flex items-center justify-between p-3 rounded-xl bn-surface-secondary cursor-pointer">
                <div>
                  <p className="text-sm font-medium">Private Profile</p>
                  <p className="text-xs text-[var(--bn-text-muted)]">Hide detailed portfolio and activity from other users.</p>
                </div>
                <input
                  type="checkbox"
                  checked={isPrivate}
                  onChange={(e) => setIsPrivate(e.target.checked)}
                  className="accent-zinc-300 w-4 h-4"
                />
              </label>

              <label className="flex items-center justify-between p-3 rounded-xl bn-surface-secondary cursor-pointer">
                <div>
                  <p className="text-sm font-medium">Hide My Location</p>
                  <p className="text-xs text-[var(--bn-text-muted)]">Remove city & state from your public profile and posts.</p>
                </div>
                <input
                  type="checkbox"
                  checked={hideLocation}
                  onChange={(e) => setHideLocation(e.target.checked)}
                  className="accent-zinc-300 w-4 h-4"
                />
              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Who can message me</label>
                  <select
                    value={whoCanMsg}
                    onChange={(e) => setWhoCanMsg(e.target.value as typeof whoCanMsg)}
                    className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                  >
                    <option value="everyone">Everyone on BUILDNEST</option>
                    <option value="connections">Accepted connections only</option>
                    <option value="none">No direct messages</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--bn-text-secondary)] mb-1">Who can view my projects</label>
                  <select
                    value={whoCanViewProj}
                    onChange={(e) => setWhoCanViewProj(e.target.value as typeof whoCanViewProj)}
                    className="w-full rounded-xl bn-input px-3 py-2 text-sm"
                  >
                    <option value="everyone">Everyone</option>
                    <option value="connections">Connections only</option>
                    <option value="only_me">Only me</option>
                  </select>
                </div>
              </div>

              <Button size="sm" onClick={handleSavePrivacyOrNotif}>
                Save Privacy Settings
              </Button>

              <div className="pt-4 border-t border-[var(--bn-border-subtle)] space-y-2.5">
                <h3 className="text-sm font-bold">Blocked Users ({blockedUsers.length})</h3>
                {blockedUsers.length === 0 ? (
                  <p className="text-xs text-[var(--bn-text-muted)]">You have not blocked anyone.</p>
                ) : (
                  blockedUsers.map((b) => (
                    <div key={b.id} className="flex items-center justify-between p-2.5 rounded-xl bn-surface-secondary">
                      <span className="text-xs font-medium">
                        {b.full_name} (@{b.username})
                      </span>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          await safetyApi.toggleBlock(b.id);
                          setBlockedUsers((prev) => prev.filter((x) => x.id !== b.id));
                          showToast(`Unblocked ${b.full_name}`, 'info');
                        }}
                      >
                        Unblock
                      </Button>
                    </div>
                  ))
                )}
              </div>
            </Card>
          )}

          {section === 'notifications' && (
            <Card className="p-5 space-y-4">
              <h2 className="font-display font-bold text-base">Notification Preferences</h2>
              {[
                { label: 'Email Notifications', desc: 'Receive important account and application updates via email.', val: emailNotifs, set: setEmailNotifs },
                { label: 'In-App Notifications', desc: 'Show live alerts for likes, comments, follows, and applications.', val: inAppNotifs, set: setInAppNotifs },
                { label: 'Direct Message Notifications', desc: 'Alert me when new private or project team messages arrive.', val: msgNotifs, set: setMsgNotifs },
              ].map((item) => (
                <label key={item.label} className="flex items-center justify-between p-3 rounded-xl bn-surface-secondary cursor-pointer">
                  <div>
                    <p className="text-sm font-medium">{item.label}</p>
                    <p className="text-xs text-[var(--bn-text-muted)]">{item.desc}</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={item.val}
                    onChange={(e) => item.set(e.target.checked)}
                    className="accent-zinc-300 w-4 h-4"
                  />
                </label>
              ))}
              <Button size="sm" onClick={handleSavePrivacyOrNotif}>
                Save Preferences
              </Button>
            </Card>
          )}

          {section === 'appearance' && (
            <Card className="p-5 space-y-4">
              <h2 className="font-display font-bold text-base">Appearance</h2>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['dark', 'light', 'system'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => handleThemeChange(mode)}
                    className={`p-4 rounded-xl border text-left cursor-pointer transition-colors ${
                      theme === mode
                        ? 'bn-teal-gradient text-[#F7FAFC] border-[var(--bn-teal)]'
                        : 'bn-surface-secondary text-[var(--bn-text-secondary)] hover:border-[var(--bn-teal)]'
                    }`}
                  >
                    <p className="text-sm font-bold capitalize">{mode} Mode</p>
                    <p className="text-xs opacity-80 mt-1">
                      {mode === 'dark'
                        ? 'Deep Navy, Teal & selective Gold accents'
                        : mode === 'light'
                          ? 'Clean white cards on soft blue-grey canvas'
                          : 'Follow OS preference automatically'}
                    </p>
                  </button>
                ))}
              </div>
            </Card>
          )}

          {section === 'security' && (
            <Card className="p-5 space-y-4">
              <h2 className="font-display font-bold text-base">Active Sessions & Security</h2>
              <div className="space-y-2.5">
                {sessions.map((s) => (
                  <div key={s.id} className="flex items-center justify-between gap-3 p-3 rounded-xl bn-surface-secondary">
                    <div className="flex items-center gap-3 min-w-0">
                      <Monitor className="w-4 h-4 text-[var(--bn-teal-secondary)] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold truncate">{s.user_agent}</p>
                        <p className="text-[11px] text-[var(--bn-text-muted)]">Last active: {s.last_active_at}</p>
                      </div>
                    </div>
                    {s.is_current ? (
                      <Badge variant="success">Current Session</Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          await authApi.revokeSession(s.id);
                          setSessions((prev) => prev.filter((x) => x.id !== s.id));
                        }}
                      >
                        Revoke
                      </Button>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2 border-t border-[var(--bn-border-subtle)]">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={async () => {
                    await logout();
                    navigate('/auth');
                  }}
                >
                  <LogOut className="w-4 h-4" />
                  Log Out
                </Button>
                <Button size="sm" variant="danger" onClick={() => setLogoutAllConfirm(true)}>
                  Log Out From All Sessions
                </Button>
              </div>
            </Card>
          )}
        </div>
      </div>

      <ConfirmModal
        open={logoutAllConfirm}
        onClose={() => setLogoutAllConfirm(false)}
        onConfirm={handleLogoutAll}
        title="Log Out From All Sessions"
        message="This will sign you out on every device and browser. You will need to log in again."
        confirmLabel="Log Out All"
        danger
      />

      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title="Confirm Account Deletion"
        maxWidth="max-w-md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--bn-text-secondary)]">
            Enter your current password below to permanently delete your BUILDNEST account and all data.
          </p>
          <input
            type="password"
            value={deletePassword}
            onChange={(e) => setDeletePassword(e.target.value)}
            placeholder="Confirm your password"
            className="w-full rounded-xl bn-input px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" onClick={() => setDeleteConfirmOpen(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={handleDeleteAccount}>
              Delete Forever
            </Button>
          </div>
        </div>
      </Modal>

      <ImageCropperModal
        open={Boolean(avatarCropFile)}
        file={avatarCropFile}
        onClose={() => setAvatarCropFile(null)}
        onCropComplete={async (croppedFile) => {
          setAvatarCropFile(null);
          setSavingAvatar(true);
          try {
            const up = await uploadsApi.uploadFile(croppedFile);
            const res = await profilesApi.updateMe({ avatar_url: up.url });
            setUser(res.profile);
            await refreshUser();
            showToast('Profile picture updated!', 'success');
          } catch (err) {
            showToast(err instanceof Error ? err.message : 'Failed to update profile picture', 'error');
          } finally {
            setSavingAvatar(false);
          }
        }}
      />
    </div>
  );
}
