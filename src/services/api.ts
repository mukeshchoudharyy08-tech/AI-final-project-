import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  Application,
  ApplicationStatus,
  Comment,
  Community,
  Conversation,
  Message,
  Notification,
  Opportunity,
  Post,
  Project,
  Report,
  SessionInfo,
  Story,
  UserProfile,
} from '../types';

const TOKEN_KEY = 'buildnest_session_token';

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const token = getAuthToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export const backendMode = isSupabaseConfigured ? 'supabase' : 'local_sqlite';

// =============================================================================
// AUTHENTICATION SERVICE
// =============================================================================
export const authApi = {
  async signup(payload: {
    full_name: string;
    username: string;
    email: string;
    password: string;
    avatar_url?: string;
    city?: string;
    state?: string;
    country?: string;
    education?: string;
    profession?: string;
    skills?: string[];
    interests?: string[];
    account_identity?: string;
  }) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            full_name: payload.full_name,
            username: payload.username,
          },
        },
      });
      if (error) throw new Error(error.message);
      if (data.user) {
        const { error: profileErr } = await supabase.from('profiles').insert({
          id: data.user.id,
          username: payload.username.toLowerCase(),
          full_name: payload.full_name,
          email: payload.email.toLowerCase(),
          avatar_url: payload.avatar_url || '',
          city: payload.city || '',
          state: payload.state || '',
          country: payload.country || 'India',
          education: payload.education || '',
          profession: payload.profession || '',
          skills: payload.skills || [],
          interests: payload.interests || [],
          account_identity: payload.account_identity || 'developer',
        });
        if (profileErr) throw new Error(profileErr.message);
        const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
        return { token: data.session?.access_token || '', user: profile as UserProfile, dev_verification_code: undefined };
      }
      throw new Error('Signup succeeded, please verify your email before logging in.');
    }

    const res = await request<{ token: string; user: UserProfile; dev_verification_code?: string }>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    setAuthToken(res.token);
    return res;
  },

  async login(identifier: string, password: string) {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email: identifier, password });
      if (error) throw new Error(error.message);
      const { data: profile, error: profErr } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', data.user.id)
        .single();
      if (profErr) throw new Error(profErr.message);
      return { token: data.session.access_token, user: profile as UserProfile };
    }

    const res = await request<{ token: string; user: UserProfile }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identifier, password }),
    });
    setAuthToken(res.token);
    return res;
  },

  async me(): Promise<UserProfile | null> {
    if (isSupabaseConfigured && supabase) {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return null;
      const { data: profile } = await supabase.from('profiles').select('*').eq('id', data.user.id).single();
      return (profile as UserProfile) || null;
    }

    if (!getAuthToken()) return null;
    try {
      const res = await request<{ user: UserProfile }>('/auth/me');
      return res.user;
    } catch {
      setAuthToken(null);
      return null;
    }
  },

  async logout() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
      return;
    }
    try {
      await request('/auth/logout', { method: 'POST' });
    } finally {
      setAuthToken(null);
    }
  },

  async logoutAll() {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut({ scope: 'global' });
      return;
    }
    try {
      await request('/auth/logout-all', { method: 'POST' });
    } finally {
      setAuthToken(null);
    }
  },

  async getSessions() {
    if (isSupabaseConfigured) return { sessions: [] as SessionInfo[] };
    return request<{ sessions: SessionInfo[] }>('/auth/sessions');
  },

  async revokeSession(id: string) {
    return request<{ ok: boolean }>(`/auth/sessions/${id}`, { method: 'DELETE' });
  },

  async requestVerification() {
    return request<{ ok: boolean; dev_verification_code?: string }>('/auth/request-verification', { method: 'POST' });
  },

  async verifyEmail(code: string) {
    return request<{ ok: boolean }>('/auth/verify-email', { method: 'POST', body: JSON.stringify({ code }) });
  },

  async forgotPassword(email: string) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth?mode=reset`,
      });
      if (error) throw new Error(error.message);
      return { ok: true, message: 'Password reset link sent to your email.' };
    }
    return request<{ ok: boolean; message: string; dev_reset_code?: string }>('/auth/forgot-password', {
      method: 'POST',
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(code: string, newPassword: string) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    return request<{ ok: boolean }>('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ code, new_password: newPassword }),
    });
  },

  async updateEmail(email: string, password: string) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ email });
      if (error) throw new Error(error.message);
      return { ok: true, email };
    }
    return request<{ ok: boolean; email: string }>('/auth/email', {
      method: 'PUT',
      body: JSON.stringify({ email, password }),
    });
  },

  async updatePassword(currentPassword: string, newPassword: string) {
    if (isSupabaseConfigured && supabase) {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw new Error(error.message);
      return { ok: true };
    }
    return request<{ ok: boolean }>('/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ current_password: currentPassword, new_password: newPassword }),
    });
  },

  async deleteAccount(password: string) {
    const res = await request<{ ok: boolean }>('/auth/account', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    });
    setAuthToken(null);
    return res;
  },
};

// =============================================================================
// PROFILES & NETWORKING
// =============================================================================
export const profilesApi = {
  async list(params: Record<string, string> = {}) {
    const qs = new URLSearchParams(params).toString();
    return request<{ profiles: UserProfile[] }>(`/profiles${qs ? `?${qs}` : ''}`);
  },

  async get(idOrUsername: string) {
    return request<{ profile: UserProfile }>(`/profiles/${encodeURIComponent(idOrUsername)}`);
  },

  async updateMe(patch: Partial<UserProfile>) {
    if (isSupabaseConfigured && supabase) {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('profiles')
        .update(patch)
        .eq('id', auth.user.id)
        .select()
        .single();
      if (error) throw new Error(error.message);
      return { profile: data as UserProfile };
    }
    return request<{ profile: UserProfile }>('/profiles/me', {
      method: 'PUT',
      body: JSON.stringify(patch),
    });
  },

  async toggleFollow(userId: string) {
    return request<{ following: boolean }>(`/profiles/${userId}/follow`, { method: 'POST' });
  },

  async toggleConnect(userId: string) {
    return request<{ status: 'none' | 'pending_sent' | 'accepted' }>(`/profiles/${userId}/connect`, { method: 'POST' });
  },

  async listConnections() {
    return request<{ connections: Array<Record<string, unknown>> }>('/profiles/connections/list');
  },
};

// =============================================================================
// FEED & POSTS
// =============================================================================
export const postsApi = {
  async list(params: Record<string, string> = {}) {
    const qs = new URLSearchParams(params).toString();
    return request<{ posts: Post[]; has_more: boolean; page: number }>(`/posts${qs ? `?${qs}` : ''}`);
  },

  async create(payload: {
    content: string;
    post_type?: Post['post_type'];
    category?: string;
    project_id?: string | null;
    community_id?: string | null;
    github_url?: string;
    external_url?: string;
    hashtags?: string[];
    media?: Array<{ media_type: 'image' | 'video'; media_url: string; caption?: string }>;
  }) {
    return request<{ post: Post }>('/posts', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async toggleLike(postId: string) {
    return request<{ liked: boolean; likes_count: number }>(`/posts/${postId}/like`, { method: 'POST' });
  },

  async toggleBookmark(postId: string) {
    return request<{ bookmarked: boolean }>(`/posts/${postId}/bookmark`, { method: 'POST' });
  },

  async share(postId: string) {
    return request<{ shares_count: number }>(`/posts/${postId}/share`, { method: 'POST' });
  },

  async toggleRepost(postId: string) {
    return request<{ reposted: boolean; reposts_count: number }>(`/posts/${postId}/repost`, { method: 'POST' });
  },

  async getComments(postId: string) {
    return request<{ comments: Comment[] }>(`/posts/${postId}/comments`);
  },

  async addComment(postId: string, content: string, parentId?: string | null) {
    return request<{ comment: Comment }>(`/posts/${postId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ content, parent_id: parentId || null }),
    });
  },

  async remove(postId: string) {
    return request<{ ok: boolean }>(`/posts/${postId}`, { method: 'DELETE' });
  },
};

// =============================================================================
// PROJECTS
// =============================================================================
export const storiesApi = {
  async list() {
    return request<{ stories: Story[] }>('/stories');
  },
  async create(payload: { media_url: string; media_type?: 'image' | 'video'; caption?: string; project_id?: string | null }) {
    return request<{ story: Story }>('/stories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async react(storyId: string, emoji: string) {
    return request<{ reactions: Record<string, string[]>; added?: boolean }>(`/stories/${storyId}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  },
  async toggleLike(storyId: string) {
    return request<{ liked: boolean; likes_count: number; reactions: Record<string, string[]> }>(`/stories/${storyId}/like`, {
      method: 'POST',
    });
  },
  async remove(storyId: string) {
    return request<{ ok: boolean }>(`/stories/${storyId}`, { method: 'DELETE' });
  },
};

export const projectsApi = {
  async list(params: Record<string, string> = {}) {
    const qs = new URLSearchParams(params).toString();
    return request<{ projects: Project[] }>(`/projects${qs ? `?${qs}` : ''}`);
  },

  async get(id: string) {
    return request<{ project: Project & { group_chat_id?: string | null } }>(`/projects/${id}`);
  },

  async create(payload: Partial<Project>) {
    return request<{ project: Project }>('/projects', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: Partial<Project>) {
    return request<{ project: Project }>(`/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async remove(id: string) {
    return request<{ ok: boolean }>(`/projects/${id}`, { method: 'DELETE' });
  },

  async toggleSave(id: string) {
    return request<{ saved: boolean; saves_count: number }>(`/projects/${id}/save`, { method: 'POST' });
  },

  async toggleLike(id: string) {
    return request<{ liked: boolean; likes_count: number }>(`/projects/${id}/like`, { method: 'POST' });
  },
};

// =============================================================================
// OPPORTUNITIES & APPLICATIONS
// =============================================================================
export const opportunitiesApi = {
  async list(params: Record<string, string> = {}) {
    const qs = new URLSearchParams(params).toString();
    return request<{ opportunities: Opportunity[] }>(`/opportunities${qs ? `?${qs}` : ''}`);
  },

  async create(payload: Partial<Opportunity> & { project_id: string }) {
    return request<{ opportunity: Opportunity }>('/opportunities', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async update(id: string, payload: Partial<Opportunity>) {
    return request<{ ok: boolean }>(`/opportunities/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  async remove(id: string) {
    return request<{ ok: boolean }>(`/opportunities/${id}`, { method: 'DELETE' });
  },

  async apply(
    opportunityId: string,
    payload: {
      resume_url?: string;
      portfolio_url?: string;
      relevant_skills?: string[];
      intro: string;
      cover_letter?: string;
    }
  ) {
    return request<{ application: Application }>(`/opportunities/${opportunityId}/apply`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async myApplications() {
    return request<{ applications: Application[] }>('/opportunities/applications/mine');
  },

  async listApplicationsForOpportunity(opportunityId: string) {
    return request<{ applications: Application[] }>(`/opportunities/${opportunityId}/applications`);
  },

  async updateApplicationStatus(appId: string, status: ApplicationStatus, ownerNotes?: string) {
    return request<{ ok: boolean; status: ApplicationStatus }>(`/opportunities/applications/${appId}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status, owner_notes: ownerNotes }),
    });
  },
};

// =============================================================================
// MESSAGING & WORLD CHAT
// =============================================================================
export const messagesApi = {
  async listConversations() {
    return request<{ conversations: Conversation[]; online_user_ids: string[] }>('/messages/conversations');
  },

  async startDirectChat(userId: string) {
    return request<{ conversation_id: string }>('/messages/direct', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    });
  },

  async getMessages(conversationId: string) {
    return request<{ messages: Message[] }>(`/messages/conversations/${conversationId}/messages`);
  },

  async sendMessage(
    conversationId: string,
    payload: { content: string; image_url?: string; shared_project_id?: string | null; reply_to_id?: string | null }
  ) {
    return request<{ message: Message }>(`/messages/conversations/${conversationId}/messages`, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async toggleReaction(messageId: string, emoji: string) {
    return request<{ reactions: Record<string, string[]> }>(`/messages/${messageId}/react`, {
      method: 'POST',
      body: JSON.stringify({ emoji }),
    });
  },

  async deleteMessage(messageId: string) {
    return request<{ ok: boolean }>(`/messages/${messageId}`, { method: 'DELETE' });
  },

  async addProjectChatMember(conversationId: string, userId: string) {
    return request<{ ok: boolean }>(`/messages/conversations/${conversationId}/members`, {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    });
  },
};

// =============================================================================
// COMMUNITIES, NOTIFICATIONS, SEARCH, SAFETY, ADMIN, UPLOADS
// =============================================================================
export const communitiesApi = {
  async list(params: Record<string, string> = {}) {
    const qs = new URLSearchParams(params).toString();
    return request<{ communities: Community[] }>(`/communities${qs ? `?${qs}` : ''}`);
  },
  async create(payload: { name: string; description: string; category: string; city?: string; state?: string; cover_url?: string }) {
    return request<{ community: Community }>('/communities', { method: 'POST', body: JSON.stringify(payload) });
  },
  async toggleMembership(id: string) {
    return request<{ is_member: boolean; members_count: number }>(`/communities/${id}/toggle-membership`, { method: 'POST' });
  },
  async members(id: string) {
    return request<{ members: Array<Record<string, unknown>> }>(`/communities/${id}/members`);
  },
};

export const notificationsApi = {
  async list() {
    return request<{ unread_count: number; notifications: Notification[] }>('/notifications');
  },
  async markRead(id: string) {
    return request<{ ok: boolean }>(`/notifications/${id}/read`, { method: 'PATCH' });
  },
  async markAllRead() {
    return request<{ ok: boolean }>('/notifications/mark-all-read', { method: 'POST' });
  },
};

export const searchApi = {
  async search(params: { q: string; type?: string; city?: string }) {
    const qs = new URLSearchParams(params as Record<string, string>).toString();
    return request<{
      people: UserProfile[];
      projects: Project[];
      opportunities: Opportunity[];
      posts: Post[];
      communities: Community[];
      skills: string[];
    }>(`/search?${qs}`);
  },
};

export const safetyApi = {
  async listBlocked() {
    return request<{ blocked_users: UserProfile[] }>('/safety/blocks');
  },
  async toggleBlock(userId: string) {
    return request<{ blocked: boolean }>(`/safety/block/${userId}`, { method: 'POST' });
  },
  async report(payload: { target_type: Report['target_type']; target_id: string; reason: string; details?: string }) {
    return request<{ ok: boolean; id: string }>('/safety/report', { method: 'POST', body: JSON.stringify(payload) });
  },
};

export const adminApi = {
  async overview() {
    return request<{
      stats: Record<string, number>;
      users: UserProfile[];
      projects: Array<Project & { owner_username: string; owner_full_name: string }>;
      reports: Array<Report & { reporter_username: string; reporter_full_name: string }>;
      communities: Array<Community & { owner_username: string; owner_full_name: string }>;
      world_messages: Array<Message & { sender_username: string; sender_full_name: string; room_name: string }>;
    }>('/admin/overview');
  },
  async toggleSuspend(userId: string, suspend: boolean) {
    return request<{ ok: boolean; is_suspended: boolean }>(`/admin/users/${userId}/suspend`, {
      method: 'PATCH',
      body: JSON.stringify({ suspend }),
    });
  },
  async toggleProjectPublish(projectId: string, isPublished: boolean) {
    return request<{ ok: boolean; is_published: boolean }>(`/admin/projects/${projectId}/publish`, {
      method: 'PATCH',
      body: JSON.stringify({ is_published: isPublished }),
    });
  },
  async deleteProject(projectId: string) {
    return request<{ ok: boolean }>(`/admin/projects/${projectId}`, { method: 'DELETE' });
  },
  async deleteCommunity(communityId: string) {
    return request<{ ok: boolean }>(`/admin/communities/${communityId}`, { method: 'DELETE' });
  },
  async deleteMessage(messageId: string) {
    return request<{ ok: boolean }>(`/admin/messages/${messageId}`, { method: 'DELETE' });
  },
  async updateReport(reportId: string, status: Report['status']) {
    return request<{ ok: boolean }>(`/admin/reports/${reportId}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  },
};

export const uploadsApi = {
  async uploadFile(file: File): Promise<{ url: string }> {
    if (isSupabaseConfigured && supabase) {
      const { data: auth } = await supabase.auth.getUser();
      const folder = auth.user?.id || 'public';
      const filePath = `${folder}/${Date.now()}-${file.name.replace(/[^a-zA-Z0-9._-]/g, '')}`;
      const { error } = await supabase.storage.from('buildnest-media').upload(filePath, file, { upsert: true });
      if (error) throw new Error(error.message);
      const { data } = supabase.storage.from('buildnest-media').getPublicUrl(filePath);
      return { url: data.publicUrl };
    }

    const base64 = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Failed to read file'));
      reader.readAsDataURL(file);
    });

    return request<{ url: string }>('/uploads', {
      method: 'POST',
      body: JSON.stringify({
        filename: file.name,
        mime_type: file.type,
        data_base64: base64,
      }),
    });
  },
};
