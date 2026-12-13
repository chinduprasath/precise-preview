export type SmmRequestStatus =
  | 'submitted'
  | 'under_review'
  | 'proposal_prepared'
  | 'proposal_sent'
  | 'accepted'
  | 'rejected'
  | 'service_active';

export type SmmProposalStatus =
  | 'draft'
  | 'sent'
  | 'changes_requested'
  | 'accepted'
  | 'rejected';

export type SmmContentApprovalStatus =
  | 'planned'
  | 'pending_approval'
  | 'changes_requested'
  | 'approved'
  | 'published';

export type SmmContentType =
  | 'reel'
  | 'carousel'
  | 'static_post'
  | 'story'
  | 'video'
  | 'ad_creative'
  | 'thread';

export interface SmmBusinessInfo {
  company_name: string;
  contact_name: string;
  email: string;
  phone: string;
  industry: string;
  website: string;
  location: string;
  company_size: string;
  presence_stage: 'starting_fresh' | 'growing' | 'established' | 'rebranding';
}

export interface SmmPlatformAccountDetail {
  platform: string;
  profile_url: string;
  handle: string;
  followers: string;
  posting_frequency: string;
  has_ad_account: boolean;
}

export interface SmmServicesRequirement {
  selected_services: string[];
  paid_ad_spend?: string;
  target_roas_or_cpa?: string;
  content_shoot_mode?: 'remote_assets' | 'hybrid' | 'onsite_production';
  monthly_deliverables_volume?: string;
  community_sla?: string;
  community_languages?: string;
}

export interface SmmObjectivesRequirement {
  primary_objectives: string[];
  target_audience_age: string;
  target_audience_gender: string;
  target_locations: string;
  audience_interests: string;
  competitors: string;
  brand_voice: string;
  content_guidelines: string;
  key_kpis: string;
}

export interface SmmAttachment {
  name: string;
  size: number;
  type: string;
  url?: string;
  uploaded_at: string;
}

export interface SmmBudgetTimelineRequirement {
  monthly_budget_range: string;
  custom_budget?: string;
  preferred_start_date: string;
  contract_duration: string;
  attachments: SmmAttachment[];
  additional_notes: string;
}

export interface SmmProposalDeliverable {
  service: string;
  platform: string;
  quantity: number;
  frequency: string;
  description: string;
}

export interface SmmProposalPricing {
  monthly_retainer: number;
  setup_fee: number;
  ad_management_fee: number;
  total_monthly: number;
  billing_cycle: 'monthly' | 'quarterly' | 'semi_annual';
}

export interface SmmProposalTimelinePhase {
  phase: string;
  duration: string;
  milestone: string;
}

export interface SmmProposal {
  id: string;
  request_id: string;
  version: number;
  title: string;
  executive_summary: string;
  deliverables: SmmProposalDeliverable[];
  pricing: SmmProposalPricing;
  timeline: SmmProposalTimelinePhase[];
  terms_and_conditions: string;
  status: SmmProposalStatus;
  client_feedback: string | null;
  sent_at: string | null;
  responded_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface SmmRequest {
  id: string;
  request_code: string;
  business_user_id: string | null;
  status: SmmRequestStatus;
  business_info: SmmBusinessInfo;
  platforms_data: SmmPlatformAccountDetail[];
  services_data: SmmServicesRequirement;
  objectives_data: SmmObjectivesRequirement;
  budget_timeline_data: SmmBudgetTimelineRequirement;
  assigned_manager: string | null;
  internal_notes: string | null;
  created_at: string;
  updated_at: string;
  proposals?: SmmProposal[];
  workspace_id?: string | null;
}

export interface SmmConnectedAccount {
  id: string;
  platform: string;
  handle: string;
  profile_url: string;
  followers: string;
  access_status: 'connected' | 'pending_access' | 'action_required';
  ad_account_linked: boolean;
}

export interface SmmOnboardingTask {
  id: string;
  title: string;
  owner: 'client' | 'marketing_team';
  completed: boolean;
}

export interface SmmDeliverableProgress {
  label: string;
  platform: string;
  completed: number;
  target: number;
}

export interface SmmWorkspace {
  id: string;
  workspace_code: string;
  request_id: string;
  proposal_id: string | null;
  business_user_id: string | null;
  brand_name: string;
  account_manager: string;
  strategist: string;
  status: 'onboarding' | 'active' | 'paused' | 'completed';
  connected_accounts: SmmConnectedAccount[];
  onboarding_checklist: SmmOnboardingTask[];
  monthly_deliverables_summary: SmmDeliverableProgress[];
  created_at: string;
  updated_at: string;
}

export interface SmmContentItem {
  id: string;
  workspace_id: string;
  title: string;
  platform: string;
  content_type: SmmContentType;
  caption: string;
  hashtags: string | null;
  media_url: string | null;
  scheduled_for: string;
  published_at: string | null;
  published_url: string | null;
  approval_status: SmmContentApprovalStatus;
  client_feedback: string | null;
  created_by_role: string;
  created_at: string;
  updated_at: string;
}

export interface SmmAdCampaign {
  id: string;
  workspace_id: string;
  campaign_name: string;
  platform: string;
  objective: string;
  status: 'planned' | 'active' | 'paused' | 'completed';
  budget: number;
  spend: number;
  impressions: number;
  clicks: number;
  leads: number;
  conversions: number;
  roas: number;
  start_date: string;
  end_date: string | null;
  created_at: string;
  updated_at: string;
}

export interface SmmAnalyticsSnapshot {
  id: string;
  workspace_id: string;
  period_label: string;
  platform: string;
  followers: number;
  follower_growth: number;
  reach: number;
  impressions: number;
  engagement_rate: number;
  website_clicks: number;
  leads_generated: number;
  ad_spend: number;
  created_at: string;
}

export interface SmmWorkspaceBundle {
  workspace: SmmWorkspace;
  request: SmmRequest | null;
  proposal: SmmProposal | null;
  contentItems: SmmContentItem[];
  adCampaigns: SmmAdCampaign[];
  analytics: SmmAnalyticsSnapshot[];
}

export const SMM_STATUS_META: Record<
  SmmRequestStatus,
  { label: string; badgeClass: string; description: string }
> = {
  submitted: {
    label: 'Submitted',
    badgeClass: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300',
    description: 'Request received by our Marketing Operations team.',
  },
  under_review: {
    label: 'Under Review',
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300',
    description: 'Our strategists are auditing your accounts and goals.',
  },
  proposal_prepared: {
    label: 'Proposal Prepared',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300',
    description: 'Custom scope, deliverables, and pricing drafted internally.',
  },
  proposal_sent: {
    label: 'Proposal Sent',
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-purple-950/40 dark:text-purple-300',
    description: 'Proposal ready for your review and approval.',
  },
  accepted: {
    label: 'Accepted',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
    description: 'Proposal accepted — client workspace provisioning complete.',
  },
  rejected: {
    label: 'Rejected',
    badgeClass: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300',
    description: 'Request or proposal declined.',
  },
  service_active: {
    label: 'Service Active',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300 dark:bg-emerald-900/50 dark:text-emerald-200',
    description: 'Dedicated Social Media Management workspace is live.',
  },
};

export const SMM_PLATFORMS = [
  { id: 'instagram', label: 'Instagram' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'youtube', label: 'YouTube' },
  { id: 'linkedin', label: 'LinkedIn' },
  { id: 'twitter', label: 'X (Twitter)' },
  { id: 'pinterest', label: 'Pinterest' },
  { id: 'snapchat', label: 'Snapchat' },
];

export const SMM_SERVICES_CATALOG = [
  { id: 'full_account_management', label: 'Full Account Management', desc: 'End-to-end daily operations, bio optimization & growth execution' },
  { id: 'content_creation', label: 'Content Creation (Reels, Shorts & Posts)', desc: 'Short-form video editing, carousels & high-converting creatives' },
  { id: 'graphic_design', label: 'Graphic Design & Brand Templates', desc: 'Cohesive grid aesthetic, visual identity & highlight covers' },
  { id: 'copywriting', label: 'Copywriting, Hooks & Hashtag Strategy', desc: 'Conversion-focused captions, scripts & SEO discovery tags' },
  { id: 'content_calendar', label: 'Content Calendar & Automated Publishing', desc: 'Monthly planning, approval workflows & optimal-time scheduling' },
  { id: 'community_management', label: 'Community Management & DM Handling', desc: 'Comment replies, inbox triage & audience engagement' },
  { id: 'paid_advertising', label: 'Paid Social Advertising (Meta / YouTube / LinkedIn Ads)', desc: 'Media buying, creative testing, retargeting & ROAS optimization' },
  { id: 'analytics_reporting', label: 'Monthly Analytics & Executive Reporting', desc: 'Growth dashboards, attribution insights & quarterly strategy reviews' },
  { id: 'reputation_management', label: 'Brand Monitoring & Reputation Management', desc: 'Mention tracking, sentiment checks & rapid response' },
];

export const SMM_OBJECTIVES = [
  'Brand Awareness & Reach',
  'Qualified Lead Generation',
  'Website Traffic & SEO Signals',
  'E-commerce Sales & Conversions',
  'Community Growth & Loyalty',
  'Product Launch Momentum',
  'Local Footfall & Store Visits',
  'Thought Leadership & B2B Authority',
];

export const SMM_BUDGET_BRACKETS = [
  '₹25,000 – ₹50,000 / month',
  '₹50,000 – ₹1,00,000 / month',
  '₹1,00,000 – ₹2,00,000 / month',
  '₹2,00,000 – ₹5,00,000 / month',
  '₹5,00,000+ / month (Enterprise)',
  'Custom Retainer Budget',
];

export const SMM_CONTRACT_DURATIONS = [
  '3 Months (Starter Commitment)',
  '6 Months (Growth Retainer)',
  '12 Months (Annual Partnership)',
  'Project / Launch Sprint (1–2 Months)',
];

export const SMM_INDUSTRIES = [
  'Beauty & Personal Care',
  'Fashion & Apparel',
  'Food & Beverage',
  'Technology & SaaS',
  'E-commerce & D2C',
  'Healthcare & Wellness',
  'Real Estate & Hospitality',
  'Education & EdTech',
  'Automotive',
  'Finance & FinTech',
  'Entertainment & Media',
  'Other',
];
