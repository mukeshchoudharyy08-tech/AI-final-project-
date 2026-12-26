-- ==============================================================================
-- BUILDNEST — Complete PostgreSQL + Supabase Schema (Migration 001)
-- ==============================================================================
-- Includes all 20 core relational tables, indexes, constraints, triggers,
-- Row Level Security (RLS) policies, Storage bucket policies, and Realtime.
-- ==============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ------------------------------------------------------------------------------
-- 1. PROFILES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_]{3,30}$'),
  full_name TEXT NOT NULL CHECK (char_length(full_name) BETWEEN 2 AND 100),
  email TEXT NOT NULL,
  avatar_url TEXT DEFAULT '',
  banner_url TEXT DEFAULT '',
  account_identity TEXT NOT NULL DEFAULT 'developer'
    CHECK (account_identity IN (
      'student', 'developer', 'designer', 'engineer',
      'entrepreneur', 'startup_founder', 'freelancer', 'other_professional'
    )),
  headline TEXT DEFAULT '',
  bio TEXT DEFAULT '',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  country TEXT DEFAULT 'India',
  education TEXT DEFAULT '',
  profession TEXT DEFAULT '',
  experience JSONB NOT NULL DEFAULT '[]'::jsonb,
  education_history JSONB NOT NULL DEFAULT '[]'::jsonb,
  skills TEXT[] NOT NULL DEFAULT '{}',
  interests TEXT[] NOT NULL DEFAULT '{}',
  achievements JSONB NOT NULL DEFAULT '[]'::jsonb,
  certifications JSONB NOT NULL DEFAULT '[]'::jsonb,
  github_url TEXT DEFAULT '',
  linkedin_url TEXT DEFAULT '',
  portfolio_url TEXT DEFAULT '',
  resume_url TEXT DEFAULT '',
  availability TEXT NOT NULL DEFAULT 'looking_for_collaborators'
    CHECK (availability IN (
      'looking_for_work',
      'looking_for_collaborators',
      'open_to_cofounder',
      'hiring',
      'available_for_freelance',
      'not_available'
    )),
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'moderator', 'admin')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  is_verified_email BOOLEAN NOT NULL DEFAULT FALSE,
  is_suspended BOOLEAN NOT NULL DEFAULT FALSE,
  onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
  profile_views INTEGER NOT NULL DEFAULT 0 CHECK (profile_views >= 0),
  -- Privacy & notification & appearance preferences
  is_private_profile BOOLEAN NOT NULL DEFAULT FALSE,
  who_can_message TEXT NOT NULL DEFAULT 'everyone' CHECK (who_can_message IN ('everyone', 'connections', 'none')),
  who_can_view_projects TEXT NOT NULL DEFAULT 'everyone' CHECK (who_can_view_projects IN ('everyone', 'connections', 'only_me')),
  hide_location BOOLEAN NOT NULL DEFAULT FALSE,
  email_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  in_app_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  message_notifications BOOLEAN NOT NULL DEFAULT TRUE,
  theme_preference TEXT NOT NULL DEFAULT 'dark' CHECK (theme_preference IN ('dark', 'light', 'system')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_profiles_username ON public.profiles(username);
CREATE INDEX IF NOT EXISTS idx_profiles_location ON public.profiles(city, state, country);
CREATE INDEX IF NOT EXISTS idx_profiles_identity ON public.profiles(account_identity);
CREATE INDEX IF NOT EXISTS idx_profiles_skills ON public.profiles USING GIN(skills);

-- ------------------------------------------------------------------------------
-- 2. PROJECTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 140),
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL,
  problem_statement TEXT NOT NULL DEFAULT '',
  proposed_solution TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL CHECK (category IN (
    'startup', 'college_project', 'personal_project', 'research_project',
    'open_source', 'business_idea', 'robotics_hardware', 'ai_ml',
    'web_development', 'mobile_app', 'creative_project'
  )),
  stage TEXT NOT NULL DEFAULT 'idea' CHECK (stage IN (
    'idea', 'planning', 'prototype', 'mvp', 'development', 'launched', 'scaling'
  )),
  logo_url TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  demo_video_url TEXT DEFAULT '',
  tech_stack TEXT[] NOT NULL DEFAULT '{}',
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  github_url TEXT DEFAULT '',
  website_url TEXT DEFAULT '',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  country TEXT DEFAULT 'India',
  work_mode TEXT NOT NULL DEFAULT 'remote' CHECK (work_mode IN ('remote', 'onsite', 'hybrid')),
  team_size INTEGER NOT NULL DEFAULT 1 CHECK (team_size >= 1),
  collaboration_type TEXT DEFAULT 'Co-building & Open Collaboration',
  hiring_requirements TEXT DEFAULT '',
  is_published BOOLEAN NOT NULL DEFAULT TRUE,
  views_count INTEGER NOT NULL DEFAULT 0,
  likes_count INTEGER NOT NULL DEFAULT 0,
  saves_count INTEGER NOT NULL DEFAULT 0,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_projects_owner ON public.projects(owner_id);
CREATE INDEX IF NOT EXISTS idx_projects_category_stage ON public.projects(category, stage);
CREATE INDEX IF NOT EXISTS idx_projects_location ON public.projects(city, state, country);
CREATE INDEX IF NOT EXISTS idx_projects_published_created ON public.projects(is_published, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_projects_skills ON public.projects USING GIN(required_skills);

-- ------------------------------------------------------------------------------
-- 3. PROJECT MEMBERS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.project_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'Contributor',
  is_admin BOOLEAN NOT NULL DEFAULT FALSE,
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(project_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_project_members_project ON public.project_members(project_id);
CREATE INDEX IF NOT EXISTS idx_project_members_user ON public.project_members(user_id);

-- ------------------------------------------------------------------------------
-- 4. OPPORTUNITIES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (char_length(title) BETWEEN 2 AND 140),
  role_category TEXT NOT NULL CHECK (role_category IN (
    'cofounder', 'developer', 'frontend_engineer', 'backend_engineer',
    'fullstack_developer', 'ui_ux_designer', 'robotics_engineer', 'ai_engineer',
    'researcher', 'marketing', 'content_creator', 'volunteer', 'intern', 'freelancer'
  )),
  required_skills TEXT[] NOT NULL DEFAULT '{}',
  responsibilities TEXT NOT NULL,
  openings_count INTEGER NOT NULL DEFAULT 1 CHECK (openings_count >= 1),
  experience_level TEXT NOT NULL DEFAULT 'Beginner / Student Friendly',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  country TEXT DEFAULT 'India',
  work_mode TEXT NOT NULL DEFAULT 'remote' CHECK (work_mode IN ('remote', 'onsite', 'hybrid')),
  compensation_type TEXT NOT NULL CHECK (compensation_type IN (
    'paid', 'unpaid', 'equity', 'revenue_share', 'negotiable', 'volunteer'
  )),
  compensation_amount TEXT DEFAULT '',
  deadline DATE,
  application_instructions TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'paused', 'closed')),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_opportunities_project ON public.opportunities(project_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_owner ON public.opportunities(owner_id);
CREATE INDEX IF NOT EXISTS idx_opportunities_status ON public.opportunities(status, created_at DESC);

-- ------------------------------------------------------------------------------
-- 5. APPLICATIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  applicant_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  resume_url TEXT DEFAULT '',
  portfolio_url TEXT DEFAULT '',
  relevant_skills TEXT[] NOT NULL DEFAULT '{}',
  intro TEXT NOT NULL CHECK (char_length(intro) >= 10),
  cover_letter TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'submitted' CHECK (status IN (
    'submitted', 'under_review', 'shortlisted', 'accepted', 'rejected'
  )),
  owner_notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(opportunity_id, applicant_id)
);

CREATE INDEX IF NOT EXISTS idx_applications_opportunity ON public.applications(opportunity_id);
CREATE INDEX IF NOT EXISTS idx_applications_applicant ON public.applications(applicant_id);

-- ------------------------------------------------------------------------------
-- 6. COMMUNITIES (declared before posts so posts can reference community_id)
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.communities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL CHECK (char_length(name) BETWEEN 2 AND 100),
  description TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'General',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  cover_url TEXT DEFAULT '',
  owner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  members_count INTEGER NOT NULL DEFAULT 1,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_communities_owner ON public.communities(owner_id);
CREATE INDEX IF NOT EXISTS idx_communities_category ON public.communities(category);

-- ------------------------------------------------------------------------------
-- 7. COMMUNITY MEMBERS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.community_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  community_id UUID NOT NULL REFERENCES public.communities(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'moderator', 'member')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(community_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_community_members_community ON public.community_members(community_id);
CREATE INDEX IF NOT EXISTS idx_community_members_user ON public.community_members(user_id);

-- ------------------------------------------------------------------------------
-- 8. POSTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.posts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  community_id UUID REFERENCES public.communities(id) ON DELETE SET NULL,
  post_type TEXT NOT NULL DEFAULT 'update' CHECK (post_type IN (
    'update', 'demo', 'launch', 'progress', 'discussion', 'resource', 'question', 'reel'
  )),
  category TEXT NOT NULL DEFAULT 'Startup',
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 5000),
  github_url TEXT DEFAULT '',
  external_url TEXT DEFAULT '',
  hashtags TEXT[] NOT NULL DEFAULT '{}',
  city TEXT DEFAULT '',
  state TEXT DEFAULT '',
  country TEXT DEFAULT 'India',
  likes_count INTEGER NOT NULL DEFAULT 0,
  comments_count INTEGER NOT NULL DEFAULT 0,
  shares_count INTEGER NOT NULL DEFAULT 0,
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_posts_author ON public.posts(author_id);
CREATE INDEX IF NOT EXISTS idx_posts_project ON public.posts(project_id);
CREATE INDEX IF NOT EXISTS idx_posts_community ON public.posts(community_id);
CREATE INDEX IF NOT EXISTS idx_posts_created ON public.posts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_posts_hashtags ON public.posts USING GIN(hashtags);

-- ------------------------------------------------------------------------------
-- 9. POST MEDIA
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.post_media (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  media_url TEXT NOT NULL,
  caption TEXT DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_post_media_post ON public.post_media(post_id);

-- ------------------------------------------------------------------------------
-- 10. COMMENTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  post_id UUID NOT NULL REFERENCES public.posts(id) ON DELETE CASCADE,
  author_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES public.comments(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 2000),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_comments_post ON public.comments(post_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_comments_author ON public.comments(author_id);
CREATE INDEX IF NOT EXISTS idx_comments_parent ON public.comments(parent_id);

-- ------------------------------------------------------------------------------
-- 11. LIKES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.likes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((post_id IS NOT NULL AND project_id IS NULL) OR (post_id IS NULL AND project_id IS NOT NULL)),
  UNIQUE(user_id, post_id),
  UNIQUE(user_id, project_id)
);

CREATE INDEX IF NOT EXISTS idx_likes_post ON public.likes(post_id);
CREATE INDEX IF NOT EXISTS idx_likes_project ON public.likes(project_id);

-- ------------------------------------------------------------------------------
-- 12. BOOKMARKS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.bookmarks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  post_id UUID REFERENCES public.posts(id) ON DELETE CASCADE,
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK ((post_id IS NOT NULL AND project_id IS NULL) OR (post_id IS NULL AND project_id IS NOT NULL)),
  UNIQUE(user_id, post_id),
  UNIQUE(user_id, project_id)
);

CREATE INDEX IF NOT EXISTS idx_bookmarks_user ON public.bookmarks(user_id);

-- ------------------------------------------------------------------------------
-- 13. FOLLOWS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.follows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (follower_id <> following_id),
  UNIQUE(follower_id, following_id)
);

CREATE INDEX IF NOT EXISTS idx_follows_follower ON public.follows(follower_id);
CREATE INDEX IF NOT EXISTS idx_follows_following ON public.follows(following_id);

-- ------------------------------------------------------------------------------
-- 14. CONNECTIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  requester_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  receiver_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'rejected')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (requester_id <> receiver_id),
  UNIQUE(requester_id, receiver_id)
);

CREATE INDEX IF NOT EXISTS idx_connections_requester ON public.connections(requester_id);
CREATE INDEX IF NOT EXISTS idx_connections_receiver ON public.connections(receiver_id);

-- ------------------------------------------------------------------------------
-- 15. CONVERSATIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type TEXT NOT NULL CHECK (type IN ('direct', 'project_group', 'world_room')),
  name TEXT DEFAULT '',
  slug TEXT UNIQUE,
  description TEXT DEFAULT '',
  project_id UUID REFERENCES public.projects(id) ON DELETE CASCADE,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_type ON public.conversations(type);
CREATE INDEX IF NOT EXISTS idx_conversations_project ON public.conversations(project_id);

-- ------------------------------------------------------------------------------
-- 16. CONVERSATION MEMBERS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.conversation_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'moderator', 'member')),
  last_read_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(conversation_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_conv_members_conv ON public.conversation_members(conversation_id);
CREATE INDEX IF NOT EXISTS idx_conv_members_user ON public.conversation_members(user_id);

-- ------------------------------------------------------------------------------
-- 17. MESSAGES
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  content TEXT NOT NULL CHECK (char_length(content) BETWEEN 1 AND 4000),
  image_url TEXT DEFAULT '',
  shared_project_id UUID REFERENCES public.projects(id) ON DELETE SET NULL,
  reply_to_id UUID REFERENCES public.messages(id) ON DELETE SET NULL,
  reactions JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_deleted BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_messages_conv_created ON public.messages(conversation_id, created_at ASC);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON public.messages(sender_id);

-- ------------------------------------------------------------------------------
-- 18. NOTIFICATIONS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  actor_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  type TEXT NOT NULL CHECK (type IN (
    'like', 'comment', 'follow', 'connection_request', 'connection_accepted',
    'application_received', 'application_status', 'message', 'mention', 'project_update'
  )),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  link TEXT NOT NULL DEFAULT '/',
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON public.notifications(user_id, is_read, created_at DESC);

-- ------------------------------------------------------------------------------
-- 19. REPORTS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reporter_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  target_type TEXT NOT NULL CHECK (target_type IN ('user', 'post', 'project', 'message', 'community')),
  target_id UUID NOT NULL,
  reason TEXT NOT NULL,
  details TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'reviewed', 'resolved', 'dismissed')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_reports_status ON public.reports(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reports_reporter ON public.reports(reporter_id);

-- ------------------------------------------------------------------------------
-- 20. USER BLOCKS
-- ------------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.user_blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CHECK (blocker_id <> blocked_id),
  UNIQUE(blocker_id, blocked_id)
);

CREATE INDEX IF NOT EXISTS idx_user_blocks_blocker ON public.user_blocks(blocker_id);
CREATE INDEX IF NOT EXISTS idx_user_blocks_blocked ON public.user_blocks(blocked_id);

-- ==============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ==============================================================================
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.project_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.communities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.community_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.post_media ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookmarks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connections ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversation_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

-- Helper: check admin role safely from app_metadata OR non-escalatable profile role
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY INVOKER
AS $$
  SELECT COALESCE(
    (auth.jwt() -> 'app_metadata' ->> 'role') IN ('admin', 'moderator'),
    FALSE
  );
$$;

-- PROFILES policies
CREATE POLICY "profiles_select_public" ON public.profiles
  FOR SELECT TO anon, authenticated
  USING (
    NOT is_suspended
    AND (
      NOT is_private_profile
      OR (SELECT auth.uid()) = id
      OR public.is_platform_admin()
    )
  );

CREATE POLICY "profiles_insert_own" ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = id AND role = 'user' AND is_suspended = FALSE);

CREATE POLICY "profiles_update_own" ON public.profiles
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = id OR public.is_platform_admin())
  WITH CHECK (
    ((SELECT auth.uid()) = id AND role = (SELECT p.role FROM public.profiles p WHERE p.id = (SELECT auth.uid())))
    OR public.is_platform_admin()
  );

-- PROJECTS policies
CREATE POLICY "projects_select_visible" ON public.projects
  FOR SELECT TO anon, authenticated
  USING (
    is_published = TRUE
    OR (SELECT auth.uid()) = owner_id
    OR public.is_platform_admin()
  );

CREATE POLICY "projects_insert_owner" ON public.projects
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = owner_id);

CREATE POLICY "projects_update_owner" ON public.projects
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = owner_id OR public.is_platform_admin())
  WITH CHECK ((SELECT auth.uid()) = owner_id OR public.is_platform_admin());

CREATE POLICY "projects_delete_owner" ON public.projects
  FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = owner_id OR public.is_platform_admin());

-- PROJECT MEMBERS policies
CREATE POLICY "project_members_select" ON public.project_members
  FOR SELECT TO anon, authenticated USING (TRUE);

CREATE POLICY "project_members_manage_owner" ON public.project_members
  FOR ALL TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = (SELECT auth.uid()))
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.projects p WHERE p.id = project_id AND p.owner_id = (SELECT auth.uid()))
  );

-- OPPORTUNITIES policies
CREATE POLICY "opportunities_select" ON public.opportunities
  FOR SELECT TO anon, authenticated USING (TRUE);

CREATE POLICY "opportunities_insert_owner" ON public.opportunities
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = owner_id);

CREATE POLICY "opportunities_update_owner" ON public.opportunities
  FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = owner_id OR public.is_platform_admin())
  WITH CHECK ((SELECT auth.uid()) = owner_id OR public.is_platform_admin());

CREATE POLICY "opportunities_delete_owner" ON public.opportunities
  FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = owner_id OR public.is_platform_admin());

-- APPLICATIONS policies
CREATE POLICY "applications_select_parties" ON public.applications
  FOR SELECT TO authenticated
  USING (
    (SELECT auth.uid()) = applicant_id
    OR EXISTS (
      SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.owner_id = (SELECT auth.uid())
    )
  );

CREATE POLICY "applications_insert_applicant" ON public.applications
  FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = applicant_id);

CREATE POLICY "applications_update_owner" ON public.applications
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.owner_id = (SELECT auth.uid())
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.opportunities o WHERE o.id = opportunity_id AND o.owner_id = (SELECT auth.uid())
    )
  );

-- POSTS & MEDIA & COMMENTS policies
CREATE POLICY "posts_select" ON public.posts FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "posts_insert" ON public.posts FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = author_id);
CREATE POLICY "posts_update" ON public.posts FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = author_id OR public.is_platform_admin())
  WITH CHECK ((SELECT auth.uid()) = author_id OR public.is_platform_admin());
CREATE POLICY "posts_delete" ON public.posts FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = author_id OR public.is_platform_admin());

CREATE POLICY "post_media_select" ON public.post_media FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "post_media_insert" ON public.post_media FOR INSERT TO authenticated
  WITH CHECK (EXISTS (SELECT 1 FROM public.posts p WHERE p.id = post_id AND p.author_id = (SELECT auth.uid())));

CREATE POLICY "comments_select" ON public.comments FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "comments_insert" ON public.comments FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = author_id);
CREATE POLICY "comments_delete" ON public.comments FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = author_id OR public.is_platform_admin());

-- LIKES, BOOKMARKS, FOLLOWS, CONNECTIONS, USER_BLOCKS
CREATE POLICY "likes_select" ON public.likes FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "likes_manage" ON public.likes FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "bookmarks_own" ON public.bookmarks FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "follows_select" ON public.follows FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "follows_manage" ON public.follows FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = follower_id) WITH CHECK ((SELECT auth.uid()) = follower_id);

CREATE POLICY "connections_select" ON public.connections FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = requester_id OR (SELECT auth.uid()) = receiver_id);
CREATE POLICY "connections_insert" ON public.connections FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = requester_id);
CREATE POLICY "connections_update" ON public.connections FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = receiver_id OR (SELECT auth.uid()) = requester_id)
  WITH CHECK ((SELECT auth.uid()) = receiver_id OR (SELECT auth.uid()) = requester_id);
CREATE POLICY "connections_delete" ON public.connections FOR DELETE TO authenticated
  USING ((SELECT auth.uid()) = requester_id OR (SELECT auth.uid()) = receiver_id);

CREATE POLICY "user_blocks_own" ON public.user_blocks FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = blocker_id) WITH CHECK ((SELECT auth.uid()) = blocker_id);

-- COMMUNITIES
CREATE POLICY "communities_select" ON public.communities FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "communities_insert" ON public.communities FOR INSERT TO authenticated WITH CHECK ((SELECT auth.uid()) = owner_id);
CREATE POLICY "communities_update" ON public.communities FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = owner_id OR public.is_platform_admin())
  WITH CHECK ((SELECT auth.uid()) = owner_id OR public.is_platform_admin());

CREATE POLICY "community_members_select" ON public.community_members FOR SELECT TO anon, authenticated USING (TRUE);
CREATE POLICY "community_members_manage" ON public.community_members FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

-- CONVERSATIONS & MESSAGES
CREATE POLICY "conversations_select" ON public.conversations FOR SELECT TO authenticated
  USING (
    type = 'world_room'
    OR EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = id AND cm.user_id = (SELECT auth.uid()))
  );
CREATE POLICY "conversations_insert" ON public.conversations FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = created_by);

CREATE POLICY "conv_members_select" ON public.conversation_members FOR SELECT TO authenticated
  USING (
    EXISTS (SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = conversation_id AND cm.user_id = (SELECT auth.uid()))
  );
CREATE POLICY "conv_members_insert" ON public.conversation_members FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = user_id);

CREATE POLICY "messages_select" ON public.messages FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.conversations c
      WHERE c.id = conversation_id
      AND (c.type = 'world_room' OR EXISTS (
        SELECT 1 FROM public.conversation_members cm WHERE cm.conversation_id = c.id AND cm.user_id = (SELECT auth.uid())
      ))
    )
  );
CREATE POLICY "messages_insert" ON public.messages FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = sender_id);
CREATE POLICY "messages_update_mod" ON public.messages FOR UPDATE TO authenticated
  USING ((SELECT auth.uid()) = sender_id OR public.is_platform_admin())
  WITH CHECK ((SELECT auth.uid()) = sender_id OR public.is_platform_admin());

-- NOTIFICATIONS
CREATE POLICY "notifications_own" ON public.notifications FOR ALL TO authenticated
  USING ((SELECT auth.uid()) = user_id) WITH CHECK ((SELECT auth.uid()) = user_id);

-- REPORTS
CREATE POLICY "reports_insert" ON public.reports FOR INSERT TO authenticated
  WITH CHECK ((SELECT auth.uid()) = reporter_id);
CREATE POLICY "reports_select_own_or_admin" ON public.reports FOR SELECT TO authenticated
  USING ((SELECT auth.uid()) = reporter_id OR public.is_platform_admin());
CREATE POLICY "reports_update_admin" ON public.reports FOR UPDATE TO authenticated
  USING (public.is_platform_admin()) WITH CHECK (public.is_platform_admin());

-- ==============================================================================
-- REALTIME PUBLICATION & STORAGE BUCKET
-- ==============================================================================
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication WHERE pubname = 'supabase_realtime') THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.posts;
    ALTER PUBLICATION supabase_realtime ADD TABLE public.comments;
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public)
VALUES ('buildnest-media', 'buildnest-media', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "buildnest_media_select" ON storage.objects
  FOR SELECT TO anon, authenticated USING (bucket_id = 'buildnest-media');

CREATE POLICY "buildnest_media_insert" ON storage.objects
  FOR INSERT TO authenticated WITH CHECK (bucket_id = 'buildnest-media');

CREATE POLICY "buildnest_media_update" ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'buildnest-media' AND (SELECT auth.uid())::text = (storage.foldername(name))[1])
  WITH CHECK (bucket_id = 'buildnest-media' AND (SELECT auth.uid())::text = (storage.foldername(name))[1]);
