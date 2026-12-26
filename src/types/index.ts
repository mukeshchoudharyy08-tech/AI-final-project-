export type AccountIdentity =
  | 'student'
  | 'developer'
  | 'designer'
  | 'engineer'
  | 'entrepreneur'
  | 'startup_founder'
  | 'freelancer'
  | 'other_professional';

export type AvailabilityStatus =
  | 'looking_for_work'
  | 'looking_for_collaborators'
  | 'open_to_cofounder'
  | 'hiring'
  | 'available_for_freelance'
  | 'not_available';

export type UserRole = 'user' | 'moderator' | 'admin';

export interface ExperienceItem {
  id: string;
  title: string;
  organization: string;
  period: string;
  description?: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  year: string;
}

export interface UserProfile {
  id: string;
  username: string;
  full_name: string;
  email: string;
  avatar_url: string;
  banner_url: string;
  account_identity: AccountIdentity;
  headline: string;
  bio: string;
  city: string;
  state: string;
  country: string;
  education: string;
  profession: string;
  experience: ExperienceItem[];
  education_history: EducationItem[];
  skills: string[];
  interests: string[];
  achievements: string[];
  certifications: string[];
  github_url: string;
  linkedin_url: string;
  portfolio_url: string;
  resume_url: string;
  availability: AvailabilityStatus;
  role: UserRole;
  is_demo: boolean;
  is_verified_email: boolean;
  is_suspended: boolean;
  onboarding_completed: boolean;
  profile_views: number;
  is_private_profile: boolean;
  who_can_message: 'everyone' | 'connections' | 'none';
  who_can_view_projects: 'everyone' | 'connections' | 'only_me';
  hide_location: boolean;
  email_notifications: boolean;
  in_app_notifications: boolean;
  message_notifications: boolean;
  theme_preference: 'dark' | 'light' | 'system';
  created_at: string;
  followers_count?: number;
  following_count?: number;
  projects_count?: number;
  is_following?: boolean;
  connection_status?: 'none' | 'pending_sent' | 'pending_received' | 'accepted';
  is_blocked?: boolean;
}

export type ProjectCategory =
  | 'startup'
  | 'college_project'
  | 'personal_project'
  | 'research_project'
  | 'open_source'
  | 'business_idea'
  | 'robotics_hardware'
  | 'ai_ml'
  | 'web_development'
  | 'mobile_app'
  | 'creative_project';

export type ProjectStage =
  | 'idea'
  | 'planning'
  | 'prototype'
  | 'mvp'
  | 'development'
  | 'launched'
  | 'scaling';

export type WorkMode = 'remote' | 'onsite' | 'hybrid';

export interface ProjectMember {
  id: string;
  project_id: string;
  user_id: string;
  role: string;
  is_admin: boolean;
  profile?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'headline' | 'account_identity'>;
}

export interface Project {
  id: string;
  owner_id: string;
  owner?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'headline' | 'city' | 'state' | 'is_demo' | 'account_identity'>;
  title: string;
  tagline: string;
  description: string;
  problem_statement: string;
  proposed_solution: string;
  category: ProjectCategory;
  stage: ProjectStage;
  logo_url: string;
  cover_url: string;
  demo_video_url: string;
  tech_stack: string[];
  required_skills: string[];
  github_url: string;
  website_url: string;
  city: string;
  state: string;
  country: string;
  work_mode: WorkMode;
  team_size: number;
  collaboration_type: string;
  hiring_requirements: string;
  is_published: boolean;
  views_count: number;
  likes_count: number;
  saves_count: number;
  is_demo: boolean;
  created_at: string;
  updated_at: string;
  members?: ProjectMember[];
  opportunities?: Opportunity[];
  is_saved?: boolean;
  is_liked?: boolean;
  open_positions_count?: number;
}

export type OpportunityRole =
  | 'cofounder'
  | 'developer'
  | 'frontend_engineer'
  | 'backend_engineer'
  | 'fullstack_developer'
  | 'ui_ux_designer'
  | 'robotics_engineer'
  | 'ai_engineer'
  | 'researcher'
  | 'marketing'
  | 'content_creator'
  | 'volunteer'
  | 'intern'
  | 'freelancer';

export type CompensationType =
  | 'paid'
  | 'unpaid'
  | 'equity'
  | 'revenue_share'
  | 'negotiable'
  | 'volunteer';

export interface Opportunity {
  id: string;
  project_id: string;
  owner_id: string;
  project?: Pick<Project, 'id' | 'title' | 'tagline' | 'logo_url' | 'category' | 'stage'>;
  owner?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'is_demo'>;
  title: string;
  role_category: OpportunityRole;
  required_skills: string[];
  responsibilities: string;
  openings_count: number;
  experience_level: string;
  city: string;
  state: string;
  country: string;
  work_mode: WorkMode;
  compensation_type: CompensationType;
  compensation_amount: string;
  deadline: string | null;
  application_instructions: string;
  status: 'open' | 'paused' | 'closed';
  is_demo: boolean;
  created_at: string;
  applications_count?: number;
  has_applied?: boolean;
  my_application?: Application;
}

export type ApplicationStatus = 'submitted' | 'under_review' | 'shortlisted' | 'accepted' | 'rejected';

export interface Application {
  id: string;
  opportunity_id: string;
  applicant_id: string;
  applicant?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'headline' | 'city' | 'state' | 'skills' | 'github_url' | 'linkedin_url' | 'portfolio_url' | 'is_demo'>;
  opportunity?: Pick<Opportunity, 'id' | 'title' | 'compensation_type' | 'compensation_amount' | 'work_mode' | 'project_id'> & {
    project?: Pick<Project, 'id' | 'title' | 'logo_url'>;
  };
  resume_url: string;
  portfolio_url: string;
  relevant_skills: string[];
  intro: string;
  cover_letter: string;
  status: ApplicationStatus;
  owner_notes: string;
  created_at: string;
  updated_at: string;
}

export interface PostMedia {
  id: string;
  post_id: string;
  media_type: 'image' | 'video';
  media_url: string;
  caption?: string;
}

export interface Comment {
  id: string;
  post_id: string;
  author_id: string;
  parent_id: string | null;
  content: string;
  created_at: string;
  author?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'account_identity' | 'is_demo'>;
  replies?: Comment[];
}

export interface Post {
  id: string;
  author_id: string;
  author?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'headline' | 'city' | 'state' | 'account_identity' | 'is_demo' | 'hide_location'>;
  project_id: string | null;
  project?: Pick<Project, 'id' | 'title' | 'tagline' | 'stage' | 'category'> | null;
  community_id: string | null;
  community?: Pick<Community, 'id' | 'name' | 'slug'> | null;
  post_type: 'update' | 'demo' | 'launch' | 'progress' | 'discussion' | 'resource' | 'question' | 'reel';
  category: string;
  content: string;
  github_url: string;
  external_url: string;
  hashtags: string[];
  city: string;
  state: string;
  country: string;
  media: PostMedia[];
  likes_count: number;
  comments_count: number;
  shares_count: number;
  reposts_count?: number;
  is_liked?: boolean;
  is_bookmarked?: boolean;
  is_reposted?: boolean;
  is_following_author?: boolean;
  is_demo: boolean;
  created_at: string;
}

export interface Story {
  id: string;
  author_id: string;
  author?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'headline' | 'is_demo'>;
  project_id: string | null;
  project_title?: string | null;
  media_type: 'image' | 'video';
  media_url: string;
  caption: string;
  reactions: Record<string, string[]>;
  is_demo: boolean;
  expires_at: string;
  created_at: string;
}

export interface Community {
  id: string;
  slug: string;
  name: string;
  description: string;
  category: string;
  city: string;
  state: string;
  cover_url: string;
  owner_id: string;
  owner?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url'>;
  members_count: number;
  is_member?: boolean;
  member_role?: 'owner' | 'moderator' | 'member' | null;
  is_demo: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  type: 'direct' | 'project_group' | 'world_room';
  name: string;
  slug?: string;
  description?: string;
  project_id?: string | null;
  other_user?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'headline' | 'is_demo'>;
  last_message?: Message | null;
  unread_count?: number;
  members_count?: number;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url' | 'role' | 'is_demo'>;
  content: string;
  image_url: string;
  shared_project_id: string | null;
  shared_project?: Pick<Project, 'id' | 'title' | 'tagline' | 'category' | 'stage'> | null;
  reply_to_id: string | null;
  reply_to?: { id: string; content: string; sender_name: string } | null;
  reactions: Record<string, string[]>;
  is_deleted: boolean;
  created_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  actor_id: string | null;
  actor?: Pick<UserProfile, 'id' | 'username' | 'full_name' | 'avatar_url'> | null;
  type:
    | 'like'
    | 'comment'
    | 'follow'
    | 'connection_request'
    | 'connection_accepted'
    | 'application_received'
    | 'application_status'
    | 'message'
    | 'mention'
    | 'project_update';
  title: string;
  body: string;
  link: string;
  is_read: boolean;
  created_at: string;
}

export interface Report {
  id: string;
  reporter_id: string;
  reporter?: Pick<UserProfile, 'id' | 'username' | 'full_name'>;
  target_type: 'user' | 'post' | 'project' | 'message' | 'community';
  target_id: string;
  reason: string;
  details: string;
  status: 'pending' | 'reviewed' | 'resolved' | 'dismissed';
  created_at: string;
}

export interface SessionInfo {
  id: string;
  user_agent: string;
  created_at: string;
  last_active_at: string;
  is_current: boolean;
}
