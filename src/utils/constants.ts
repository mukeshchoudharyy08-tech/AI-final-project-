import type {
  AccountIdentity,
  AvailabilityStatus,
  CompensationType,
  OpportunityRole,
  ProjectCategory,
  ProjectStage,
} from '../types';

export const ACCOUNT_IDENTITIES: Array<{ value: AccountIdentity; label: string }> = [
  { value: 'student', label: 'Student' },
  { value: 'developer', label: 'Developer' },
  { value: 'designer', label: 'Designer' },
  { value: 'engineer', label: 'Engineer' },
  { value: 'entrepreneur', label: 'Entrepreneur' },
  { value: 'startup_founder', label: 'Startup Founder' },
  { value: 'freelancer', label: 'Freelancer' },
  { value: 'other_professional', label: 'Other Professional' },
];

export const AVAILABILITY_OPTIONS: Array<{ value: AvailabilityStatus; label: string }> = [
  { value: 'looking_for_collaborators', label: 'Looking for collaborators' },
  { value: 'open_to_cofounder', label: 'Open to co-founder opportunities' },
  { value: 'looking_for_work', label: 'Looking for work' },
  { value: 'hiring', label: 'Hiring' },
  { value: 'available_for_freelance', label: 'Available for freelance work' },
  { value: 'not_available', label: 'Not currently available' },
];

export const PROJECT_CATEGORIES: Array<{ value: ProjectCategory; label: string }> = [
  { value: 'startup', label: 'Startup' },
  { value: 'college_project', label: 'College Project' },
  { value: 'personal_project', label: 'Personal Project' },
  { value: 'research_project', label: 'Research Project' },
  { value: 'open_source', label: 'Open-Source Project' },
  { value: 'business_idea', label: 'Business Idea' },
  { value: 'robotics_hardware', label: 'Robotics & Hardware' },
  { value: 'ai_ml', label: 'AI & Machine Learning' },
  { value: 'web_development', label: 'Web Development' },
  { value: 'mobile_app', label: 'Mobile Application' },
  { value: 'creative_project', label: 'Creative Project' },
];

export const PROJECT_STAGES: Array<{ value: ProjectStage; label: string }> = [
  { value: 'idea', label: 'Idea' },
  { value: 'planning', label: 'Planning' },
  { value: 'prototype', label: 'Prototype' },
  { value: 'mvp', label: 'MVP' },
  { value: 'development', label: 'Development' },
  { value: 'launched', label: 'Launched' },
  { value: 'scaling', label: 'Scaling' },
];

export const OPPORTUNITY_ROLES: Array<{ value: OpportunityRole; label: string }> = [
  { value: 'cofounder', label: 'Co-founder' },
  { value: 'developer', label: 'Developer' },
  { value: 'frontend_engineer', label: 'Frontend Engineer' },
  { value: 'backend_engineer', label: 'Backend Engineer' },
  { value: 'fullstack_developer', label: 'Full-Stack Developer' },
  { value: 'ui_ux_designer', label: 'UI/UX Designer' },
  { value: 'robotics_engineer', label: 'Robotics Engineer' },
  { value: 'ai_engineer', label: 'AI Engineer' },
  { value: 'researcher', label: 'Researcher' },
  { value: 'marketing', label: 'Marketing Professional' },
  { value: 'content_creator', label: 'Content Creator' },
  { value: 'volunteer', label: 'Volunteer' },
  { value: 'intern', label: 'Intern' },
  { value: 'freelancer', label: 'Freelancer' },
];

export const COMPENSATION_TYPES: Array<{ value: CompensationType; label: string }> = [
  { value: 'paid', label: 'Paid' },
  { value: 'equity', label: 'Equity-based' },
  { value: 'revenue_share', label: 'Revenue Sharing' },
  { value: 'negotiable', label: 'Negotiable' },
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'volunteer', label: 'Volunteer' },
];

export const INDIAN_TECH_HUBS = [
  { city: 'Mumbai', state: 'Maharashtra', country: 'India' },
  { city: 'Navi Mumbai', state: 'Maharashtra', country: 'India' },
  { city: 'Kharghar', state: 'Maharashtra', country: 'India' },
  { city: 'Pune', state: 'Maharashtra', country: 'India' },
  { city: 'Bangalore', state: 'Karnataka', country: 'India' },
  { city: 'Delhi', state: 'Delhi', country: 'India' },
  { city: 'Hyderabad', state: 'Telangana', country: 'India' },
  { city: 'Chennai', state: 'Tamil Nadu', country: 'India' },
];
