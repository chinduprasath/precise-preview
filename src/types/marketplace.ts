export type BrandVerificationStatus = 'pending' | 'verified' | 'rejected';
export type BrandPublicationStatus = 'draft' | 'pending_approval' | 'published' | 'rejected' | 'archived';

export type CampaignStatus =
  | 'draft'
  | 'pending_approval'
  | 'active'
  | 'paused'
  | 'completed'
  | 'rejected'
  | 'archived';

export type CampaignApprovalStatus = 'draft' | 'pending' | 'approved' | 'rejected';

export type CampaignType =
  | 'paid'
  | 'barter'
  | 'affiliate'
  | 'product_review'
  | 'event_promotion'
  | 'brand_ambassador'
  | 'store_visit'
  | 'ugc';

export type CompensationType = 'fixed' | 'range' | 'barter' | 'affiliate' | 'hybrid';

export type ApplicationStatus =
  | 'applied'
  | 'under_review'
  | 'shortlisted'
  | 'accepted'
  | 'rejected'
  | 'withdrawn';

export type CollaborationStatus = 'active' | 'in_progress' | 'submitted' | 'completed' | 'cancelled';
export type CollaborationPaymentStatus = 'pending' | 'escrow' | 'paid' | 'refunded';

export type CreatorPlanTier = 'free' | 'plus' | 'pro';

export interface SocialLinksMap {
  instagram?: string;
  youtube?: string;
  facebook?: string;
  twitter?: string;
  linkedin?: string;
  tiktok?: string;
  [key: string]: string | undefined;
}

export interface SocialPresenceMap {
  instagram_followers?: number;
  youtube_subscribers?: number;
  facebook_followers?: number;
  twitter_followers?: number;
  verified_social?: boolean;
  [key: string]: number | boolean | undefined;
}

export interface CampaignDeliverable {
  type: string; // e.g., 'Instagram Reel', 'YouTube Video', 'Story', 'Post'
  count: number;
  platform?: string;
  description?: string;
}

export interface CreatorRequirements {
  influencer_categories?: string[]; // Nano, Micro, Mid-tier, Macro, Mega
  min_followers?: number | null;
  max_followers?: number | null;
  min_engagement_rate?: number | null;
  niches?: string[];
  languages?: string[];
  audience_locations?: string[];
  creator_locations?: string[];
  demographics?: string;
  other_criteria?: string;
}

export interface MarketplaceBrand {
  id: string;
  company_name: string;
  logo_url: string | null;
  cover_image_url: string | null;
  description: string | null;
  industry: string[] | null;
  website: string | null;
  social_links: SocialLinksMap | null;
  social_presence: SocialPresenceMap;
  location: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  products_services: string[];
  preferred_categories: string[];
  preferred_platforms: string[];
  preferred_audience_locations: string[];
  preferred_follower_ranges: string[];
  collaboration_types: string[];
  avg_campaign_budget_min: number | null;
  avg_campaign_budget_max: number | null;
  disclose_avg_budget: boolean;
  allow_direct_contact: boolean;
  verification_status: BrandVerificationStatus;
  publication_status: BrandPublicationStatus;
  can_direct_publish: boolean;
  follower_count: number;
  rejection_reason: string | null;
  approved_at: string | null;
  created_at: string | null;
  updated_at: string | null;
  active_campaigns_count?: number;
  match_score?: number;
}

export interface MarketplaceCampaign {
  id: string;
  campaign_code: string;
  brand_id: string;
  business_user_id: string;
  title: string;
  description: string;
  objective: string | null;
  brand_expectations: string | null;
  product_service_details: string | null;
  target_audience: string | null;
  instructions: string | null;
  category: string;
  campaign_type: CampaignType;
  cover_image_url: string | null;
  platforms: string[];
  deliverables: CampaignDeliverable[];
  content_guidelines: string | null;
  compensation_type: CompensationType;
  budget_min: number;
  budget_max: number;
  payment_terms: string | null;
  creator_requirements: CreatorRequirements;
  location: string | null;
  city: string | null;
  state: string | null;
  is_remote: boolean;
  is_pan_india: boolean;
  application_start: string | null;
  application_deadline: string;
  campaign_start: string | null;
  content_submission_deadline: string | null;
  publishing_deadline: string | null;
  campaign_end: string | null;
  required_influencer_count: number;
  allow_fee_negotiation: boolean;
  allow_all_eligible: boolean;
  enable_auto_recommendations: boolean;
  show_applicant_count: boolean;
  enable_affiliate_tracking: boolean;
  terms_and_conditions: string | null;
  is_featured: boolean;
  campaign_status: CampaignStatus;
  approval_status: CampaignApprovalStatus;
  rejection_reason: string | null;
  approved_at: string | null;
  applicant_count: number;
  shortlisted_count: number;
  accepted_count: number;
  created_at: string;
  updated_at: string;
  brand?: MarketplaceBrand | null;
  match_score?: number;
}

export interface CampaignApplication {
  id: string;
  campaign_id: string;
  influencer_user_id: string;
  social_account_id: string | null;
  selected_platform: string | null;
  social_handle: string | null;
  proposed_fee: number | null;
  introduction: string;
  suitability_note: string | null;
  additional_message: string | null;
  portfolio_urls: string[];
  confirmed_terms: boolean;
  application_status: ApplicationStatus;
  decision_note: string | null;
  applied_at: string;
  updated_at: string;
  campaign?: MarketplaceCampaign | null;
  influencer_user?: {
    id: string;
    first_name: string;
    last_name: string;
    email: string;
    profile_image_url: string | null;
  } | null;
  influencer_profile?: {
    bio: string | null;
    location: string | null;
    specialization: string[] | null;
    followers_count: Record<string, number> | null;
    engagement_rate: Record<string, number> | null;
    portfolio_urls: string[] | null;
    social_links: Record<string, string> | null;
    is_verified: boolean | null;
  } | null;
}

export interface SavedBrandRecord {
  id: string;
  influencer_user_id: string;
  brand_id: string;
  is_following: boolean;
  is_saved: boolean;
  created_at: string;
  brand?: MarketplaceBrand | null;
}

export interface SavedCampaignRecord {
  id: string;
  influencer_user_id: string;
  campaign_id: string;
  created_at: string;
  campaign?: MarketplaceCampaign | null;
}

export interface CollaborationMetrics {
  reach?: number;
  impressions?: number;
  engagement?: number;
  clicks?: number;
  conversions?: number;
  revenue?: number;
  spend?: number;
}

export interface CampaignCollaboration {
  id: string;
  campaign_id: string;
  application_id: string;
  business_user_id: string;
  influencer_user_id: string;
  agreed_amount: number;
  deliverables: CampaignDeliverable[];
  completed_deliverables_count: number;
  total_deliverables_count: number;
  collaboration_status: CollaborationStatus;
  payment_status: CollaborationPaymentStatus;
  metrics: CollaborationMetrics;
  created_at: string;
  updated_at: string;
  campaign?: MarketplaceCampaign | null;
  influencer_user?: {
    id: string;
    first_name: string;
    last_name: string;
    profile_image_url: string | null;
  } | null;
}

export interface CreatorEntitlements {
  plan: CreatorPlanTier;
  max_saved_brands: number | null;
  max_saved_campaigns: number | null;
  advanced_filters: boolean;
  personalized_recommendations: boolean;
  match_score: boolean;
  ai_recommendations: boolean;
  competitor_insights: boolean;
  trend_insights: boolean;
  advanced_analytics: boolean;
  media_kit_tier: 'basic' | 'customizable' | 'advanced';
  monthly_promotion_credits: number;
}

export interface BrandFilters {
  search: string;
  industries: string[];
  location: string;
  verifiedOnly: boolean;
  withActiveCampaigns: boolean;
  collaborationTypes: string[];
  sort: 'recommended' | 'most_popular' | 'recently_joined' | 'most_active' | 'nearby';
  page: number;
  pageSize: number;
}

export interface CampaignFilters {
  search: string;
  categories: string[];
  platforms: string[];
  collaborationTypes: CampaignType[];
  budgetBrackets: string[];
  influencerCategories: string[];
  locationType: '' | 'nearby' | 'city' | 'state' | 'pan_india';
  locationQuery: string;
  verifiedBrandsOnly: boolean;
  newCampaignsOnly: boolean;
  closingSoonOnly: boolean;
  applicationOpenOnly: boolean;
  myPreferredCategoriesOnly: boolean;
  workMode: '' | 'remote' | 'on_location';
  sort: 'recommended' | 'latest' | 'highest_budget' | 'most_relevant' | 'closing_soon';
  page: number;
  pageSize: number;
}

export const BRAND_INDUSTRIES = [
  'Fashion',
  'Beauty & Personal Care',
  'Food & Beverage',
  'Technology',
  'Travel & Tourism',
  'Fitness & Healthcare',
  'Education',
  'Lifestyle',
  'Entertainment',
  'Automotive',
  'Home & Decor',
] as const;

export const CAMPAIGN_CATEGORIES = [
  'Fashion',
  'Beauty',
  'Food',
  'Technology',
  'Travel',
  'Fitness',
  'Lifestyle',
  'Education',
  'Entertainment',
  'Other',
] as const;

export const CAMPAIGN_PLATFORMS = [
  { value: 'instagram', label: 'Instagram' },
  { value: 'youtube', label: 'YouTube' },
  { value: 'facebook', label: 'Facebook' },
  { value: 'twitter', label: 'Twitter / X' },
  { value: 'tiktok', label: 'TikTok' },
] as const;

export const COLLABORATION_TYPES: { value: CampaignType; label: string }[] = [
  { value: 'paid', label: 'Paid Collaboration' },
  { value: 'barter', label: 'Barter Collaboration' },
  { value: 'affiliate', label: 'Affiliate Marketing' },
  { value: 'product_review', label: 'Product Review' },
  { value: 'event_promotion', label: 'Event Promotion' },
  { value: 'brand_ambassador', label: 'Brand Ambassador' },
  { value: 'store_visit', label: 'Store Visit' },
  { value: 'ugc', label: 'UGC Content Creation' },
];

export const BUDGET_BRACKETS = [
  { value: 'below_1000', label: 'Below ₹1,000', min: 0, max: 999 },
  { value: '1000_2000', label: '₹1,000–₹2,000', min: 1000, max: 2000 },
  { value: '2000_5000', label: '₹2,000–₹5,000', min: 2000, max: 5000 },
  { value: '5000_10000', label: '₹5,000–₹10,000', min: 5000, max: 10000 },
  { value: '10000_25000', label: '₹10,000–₹25,000', min: 10000, max: 25000 },
  { value: '25000_plus', label: '₹25,000+', min: 25000, max: Number.MAX_SAFE_INTEGER },
] as const;

export const INFLUENCER_TIERS = [
  { value: 'Nano', label: 'Nano (1K–10K)' },
  { value: 'Micro', label: 'Micro (10K–100K)' },
  { value: 'Mid-tier', label: 'Mid-tier (100K–500K)' },
  { value: 'Macro', label: 'Macro (500K–1M)' },
  { value: 'Mega', label: 'Mega (1M+)' },
] as const;

export const DELIVERABLE_TYPES = [
  'Instagram Reel',
  'Instagram Post',
  'Instagram Story',
  'YouTube Video',
  'YouTube Short',
  'Facebook Post',
  'Facebook Video',
  'Twitter / X Post',
  'UGC Video Asset',
  'Store Visit Appearance',
] as const;

export const formatINR = (amount: number | null | undefined): string => {
  if (amount === null || amount === undefined || Number.isNaN(amount)) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export const formatCampaignBudget = (campaign: Pick<MarketplaceCampaign, 'compensation_type' | 'budget_min' | 'budget_max'>): string => {
  if (campaign.compensation_type === 'barter' && campaign.budget_max === 0) {
    return 'Barter / Product Exchange';
  }
  if (campaign.compensation_type === 'affiliate' && campaign.budget_max === 0) {
    return 'Commission / Affiliate';
  }
  if (campaign.budget_min > 0 && campaign.budget_max > campaign.budget_min) {
    return `${formatINR(campaign.budget_min)} – ${formatINR(campaign.budget_max)}`;
  }
  const value = Math.max(campaign.budget_min || 0, campaign.budget_max || 0);
  if (value === 0) return 'Negotiable / TBD';
  return formatINR(value);
};

export const getCollaborationTypeLabel = (type: string): string => {
  return COLLABORATION_TYPES.find((item) => item.value === type)?.label || type.replace(/_/g, ' ');
};
