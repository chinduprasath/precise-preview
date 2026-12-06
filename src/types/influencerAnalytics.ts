export type AnalyticsDatePreset =
  | 'today'
  | 'last_7_days'
  | 'last_30_days'
  | 'last_3_months'
  | 'last_6_months'
  | 'this_year'
  | 'custom';

export interface AnalyticsDateRange {
  preset: AnalyticsDatePreset;
  from: Date;
  to: Date;
  label: string;
}

export type AnalyticsSectionId =
  | 'overview'
  | 'profile'
  | 'orders'
  | 'earnings'
  | 'campaigns'
  | 'brand_outreach'
  | 'audience'
  | 'services'
  | 'reviews'
  | 'payouts'
  | 'insights';

export interface KpiDelta {
  value: number;
  previousValue: number;
  changePercent: number | null; // null if previous was 0 and current is 0
  trend: 'up' | 'down' | 'neutral';
  sparkline: { label: string; value: number }[];
}

export interface ProfileEventRow {
  id: string;
  influencer_id: string;
  business_id: string | null;
  event_type: string;
  related_entity_id: string | null;
  event_source: string;
  allow_business_identity: boolean;
  metadata: Record<string, any>;
  created_at: string;
}

export interface BusinessVisitorRow {
  id: string;
  business_id: string | null;
  business_name: string;
  business_logo: string | null;
  industry: string;
  location: string;
  first_visit_at: string;
  last_visit_at: string;
  total_visits: number;
  actions_taken: string[];
  interest_status:
    | 'viewed_profile'
    | 'saved_profile'
    | 'contacted'
    | 'sent_invitation'
    | 'submitted_proposal'
    | 'converted_to_order';
  is_anonymized: boolean;
}

export type GranularOrderStatus =
  | 'new'
  | 'awaiting_acceptance'
  | 'awaiting_payment'
  | 'in_progress'
  | 'awaiting_content_submission'
  | 'awaiting_business_approval'
  | 'completed'
  | 'cancelled'
  | 'rejected'
  | 'refunded'
  | 'disputed';

export interface InfluencerOrderRecord {
  id: string;
  order_code: string;
  influencer_id: string;
  business_id: string | null;
  business_name: string;
  business_category: string;
  campaign_id: string | null;
  service_id: string | null;
  service_name: string;
  service_type: string;
  platform: string;
  deliverables: Array<{ type: string; count: number; description?: string }>;
  order_date: string;
  accepted_date: string | null;
  expected_delivery_date: string | null;
  actual_completion_date: string | null;
  order_amount: number;
  platform_commission: number;
  payment_processing_fee: number;
  refund_adjustment: number;
  net_earnings: number;
  order_status: GranularOrderStatus;
  payment_status: string;
  acquisition_channel: string;
  custom_requirements: string | null;
  timeline: Array<{ step: string; timestamp: string; status: string; note?: string }>;
  delivery_links: Array<{ platform: string; url: string; label?: string }>;
  revision_requests: Array<{ date: string; note: string; resolved?: boolean }>;
  approval_info: Record<string, any>;
  cancellation_refund_details: Record<string, any>;
}

export interface EarningsLedgerRow {
  id: string;
  transaction_code: string;
  order_analytics_id: string | null;
  order_code?: string;
  business_name: string | null;
  entry_type: string;
  gross_amount: number;
  platform_commission: number;
  processing_fee: number;
  tax_adjustment: number;
  net_amount: number;
  transaction_status: 'pending' | 'processing' | 'paid' | 'failed' | 'on_hold' | 'refunded';
  transaction_date: string;
  payout_date: string | null;
}

export interface PayoutRecord {
  id: string;
  payout_reference: string;
  gross_amount: number;
  platform_fee: number;
  tax_withheld: number;
  net_payout: number;
  payment_method: string;
  payment_method_summary: string | null;
  payout_status: 'pending' | 'processing' | 'paid' | 'failed' | 'on_hold' | 'refunded';
  requested_at: string;
  paid_at: string | null;
}

export interface CampaignPerformanceRow {
  id: string;
  campaign_code: string;
  title: string;
  publication_date: string;
  status: string;
  impressions: number;
  views: number;
  unique_visitors: number;
  businesses_interested: number;
  applications_received: number;
  applications_accepted: number;
  applications_rejected: number;
  orders_generated: number;
  completed_orders: number;
  revenue_generated: number;
  conversion_rate: number;
  daily_views: Array<{ date: string; views: number }>;
  popular_services: string[];
}

export interface BrandOutreachRow {
  id: string;
  brand_id: string | null;
  brand_name: string;
  brand_industry: string;
  brand_location: string;
  event_type: string;
  date_contacted: string;
  proposal_service_offered: string;
  proposed_price: number;
  proposal_status: 'pending' | 'viewed' | 'accepted' | 'rejected';
  final_order_value: number;
  earnings: number;
}

export interface SocialSnapshotRecord {
  id: string;
  social_account_id: string | null;
  platform: string;
  account_name: string;
  data_source: 'api' | 'verified' | 'manual' | 'estimated';
  followers_count: number;
  follower_growth: number;
  engagement_rate: number | null;
  avg_likes: number | null;
  avg_comments: number | null;
  avg_views: number | null;
  avg_reach: number | null;
  video_completion_rate: number | null;
  audience_gender: Record<string, number>;
  audience_age_groups: Record<string, number>;
  top_countries: Array<{ name: string; percentage: number }>;
  top_cities: Array<{ name: string; percentage: number }>;
  audience_interests: Array<{ name: string; percentage: number }>;
  synced_at: string;
}

export interface ServicePerformanceRow {
  id: string;
  service_name: string;
  platform: string;
  is_package: boolean;
  is_custom_package: boolean;
  price: number;
  views: number;
  enquiries: number;
  orders: number;
  completed_orders: number;
  revenue: number;
  conversion_rate: number;
}

export interface VerifiedReviewRow {
  id: string;
  business_name: string;
  rating: number;
  review_text: string | null;
  positive_tags: string[];
  improvement_tags: string[];
  created_at: string;
}

export interface AnalyticsInsightItem {
  id: string;
  kind: 'fact' | 'recommendation';
  category: string;
  title: string;
  detail: string;
  metricBadge?: string;
}

export interface InfluencerAnalyticsDashboardData {
  dateRange: AnalyticsDateRange;
  schemaPendingMigration: boolean;
  // Section 1: Main Overview KPIs
  overview: {
    totalProfileViews: KpiDelta;
    uniqueBusinessVisitors: KpiDelta;
    interestedBusinesses: KpiDelta;
    campaignApplicationsReceived: KpiDelta;
    totalOrders: KpiDelta;
    completedOrders: KpiDelta;
    pendingOrders: KpiDelta;
    totalEarnings: KpiDelta;
    netEarnings: KpiDelta;
    averageOrderValue: KpiDelta;
  };
  // Section 2: Profile Visibility & Business Interest
  profile: {
    totalViews: number;
    uniqueBusinessVisitors: number;
    repeatBusinessVisitors: number;
    savedProfileCount: number;
    sharedProfileCount: number;
    contactClicks: number;
    viewServicesClicks: number;
    viewCampaignsClicks: number;
    websiteSocialClicks: number;
    directEnquiries: number;
    businessInvitations: number;
    events: ProfileEventRow[];
    discoverySources: Array<{ source: string; label: string; count: number; percentage: number }>;
    visitors: BusinessVisitorRow[];
    anonymousSummary: { visits: number; uniqueSessions: number };
  };
  // Section 3: Orders
  orders: {
    countsByStatus: Record<GranularOrderStatus, number>;
    totalReceived: number;
    records: InfluencerOrderRecord[];
    monthlyTrends: Array<{ month: string; received: number; accepted: number; completed: number; cancelled: number }>;
  };
  // Section 4: Earnings
  earnings: {
    grossOrderValue: number;
    totalCompletedEarnings: number;
    platformCommission: number;
    paymentProcessingFees: number;
    refundsAndAdjustments: number;
    netEarnings: number;
    pendingEarnings: number;
    availableBalance: number;
    withdrawnAmount: number;
    upcomingPayouts: number;
    previousNetEarnings: number;
    byPlatform: Array<{ platform: string; orders: number; gross: number; net: number; percentage: number }>;
    byServiceType: Array<{ serviceType: string; orders: number; gross: number; net: number }>;
    topFiveServices: Array<{ serviceType: string; orders: number; net: number }>;
    byBusinessCategory: Array<{ category: string; orders: number; net: number }>;
    topBusinesses: Array<{ businessName: string; orders: number; totalValue: number; completedEarnings: number; lastDate: string }>;
  };
  // Section 5: Campaign Performance
  campaigns: {
    totalPublished: number;
    active: number;
    paused: number;
    expired: number;
    totalViews: number;
    uniqueVisitors: number;
    businessesInterested: number;
    applicationsReceived: number;
    applicationsAccepted: number;
    applicationsRejected: number;
    ordersGenerated: number;
    revenueGenerated: number;
    funnel: Array<{ stage: string; count: number; rateFromPrev: number | null }>;
    rows: CampaignPerformanceRow[];
  };
  // Section 6: Brand Marketplace Outreach
  brandOutreach: {
    totalBrandsViewed: number;
    uniqueBrandsVisited: number;
    brandsFollowed: number;
    brandsSaved: number;
    proposalsSent: number;
    proposalsViewed: number;
    proposalsAccepted: number;
    proposalsRejected: number;
    proposalsPending: number;
    ordersGenerated: number;
    revenueGenerated: number;
    funnel: Array<{ stage: string; count: number; rateFromPrev: number | null }>;
    history: BrandOutreachRow[];
  };
  // Section 7: Audience & Social Media
  audience: {
    totalFollowers: number;
    totalFollowerGrowth: number;
    accounts: SocialSnapshotRecord[];
    genderDistribution: Array<{ label: string; value: number }>;
    ageGroups: Array<{ label: string; value: number }>;
    topCountries: Array<{ name: string; percentage: number }>;
    topCities: Array<{ name: string; percentage: number }>;
    interests: Array<{ name: string; percentage: number }>;
  };
  // Section 8: Conversion & Acquisition
  conversion: {
    profileViewsToContactRate: number;
    profileViewsToOrderRate: number;
    campaignViewsToApplicationRate: number;
    applicationAcceptanceRate: number;
    proposalAcceptanceRate: number;
    orderCompletionRate: number;
    repeatBusinessRate: number;
    businessRetentionRate: number;
    avgHoursToAcceptOrder: number | null;
    avgDaysToDeliverOrder: number | null;
    cancellationRate: number;
    disputeRate: number;
    funnel: Array<{ stage: string; count: number; rateFromPrev: number | null }>;
    improvementAreas: string[];
  };
  // Section 9: Services & Packages
  services: {
    totalListed: number;
    mostViewed: ServicePerformanceRow | null;
    mostPurchased: ServicePerformanceRow | null;
    highestRevenue: ServicePerformanceRow | null;
    bestConvertingPackage: ServicePerformanceRow | null;
    avgServicePrice: number;
    avgPackageValue: number;
    customPackageRequests: number;
    customPackageAcceptanceRate: number;
    rows: ServicePerformanceRow[];
  };
  // Section 10: Reviews & Reputation
  reviews: {
    averageRating: number;
    totalReviews: number;
    starCounts: Record<1 | 2 | 3 | 4 | 5, number>;
    positivePercentage: number;
    repeatBusinessPercentage: number;
    ratingTrends: Array<{ month: string; avgRating: number; count: number }>;
    recentReviews: VerifiedReviewRow[];
    topPositivePoints: Array<{ tag: string; count: number }>;
    improvementAreas: Array<{ tag: string; count: number }>;
  };
  // Section 11: Payouts & Financial Ledger
  payouts: {
    availableBalance: number;
    minimumWithdrawal: number;
    paymentMethodsSummary: string[];
    ledger: EarningsLedgerRow[];
    payoutHistory: PayoutRecord[];
  };
  // Section 12: Insights & Recommendations (strictly from real observed data)
  insights: {
    observedFacts: AnalyticsInsightItem[];
    recommendations: AnalyticsInsightItem[];
  };
}

export const DISCOVERY_SOURCE_LABELS: Record<string, string> = {
  search: 'Influencer Connect Search',
  brand_marketplace: 'Brand Marketplace',
  campaign_listings: 'Campaign Listings',
  recommended_influencers: 'Recommended Influencers',
  category_browsing: 'Category Browsing',
  direct_profile_link: 'Direct Profile Link',
  shared_profile_link: 'Shared Profile Link',
  other: 'Other Sources',
};

export const ORDER_STATUS_LABELS: Record<GranularOrderStatus, string> = {
  new: 'New Orders',
  awaiting_acceptance: 'Awaiting Acceptance',
  awaiting_payment: 'Awaiting Payment',
  in_progress: 'In Progress',
  awaiting_content_submission: 'Awaiting Content Submission',
  awaiting_business_approval: 'Awaiting Business Approval',
  completed: 'Completed',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
  refunded: 'Refunded',
  disputed: 'Disputed',
};
