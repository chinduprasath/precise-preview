export type LiveStreamServiceKey =
  | 'instagram_live'
  | 'youtube_live'
  | 'facebook_live'
  | 'collaborative_live'
  | 'multi_influencer_live'
  | 'product_promotion_live'
  | 'offline_studio_live';

export type LiveStreamPlatformOption = 'Instagram Live' | 'YouTube Live' | 'Facebook Live' | 'Other';

export type LiveStreamFormatOption =
  | 'Influencer Profile Live'
  | 'Business Profile Live'
  | 'Collaborative Live (Both Accounts)'
  | 'Multi-Influencer Live'
  | 'Offline / Studio Live';

export type LiveStreamDurationOption = '15' | '30' | '45' | '60' | 'custom';

export type LiveStreamAvailability = 'available' | 'limited' | 'busy' | 'unavailable';

export interface InfluencerLiveStreamServiceConfig {
  serviceKey: LiveStreamServiceKey;
  serviceName: string;
  platform: LiveStreamPlatformOption | 'Instagram / YouTube / Facebook';
  supportedPlatforms: Array<'instagram' | 'youtube' | 'facebook' | 'twitter'>;
  defaultFormat: LiveStreamFormatOption;
  sessionDurationMinutes: number;
  basePrice: number;
  extraDurationCharge: number; // per 15 min
  extraDurationUnitMinutes: number;
  availabilityStatus: LiveStreamAvailability;
  isEnabled: boolean;
  includedFeatures: string[];
  description: string;
}

export interface LiveStreamProductItem {
  id: string;
  name: string;
  description: string;
  imageUrl: string;
  imageFileName?: string;
  price: string;
  promoPrice: string;
  purchaseUrl: string;
  category: string;
  sellingPoints: string;
  demoRequired: boolean;
}

export interface LiveStreamGuestItem {
  id: string;
  name: string;
  profileLink: string;
  role?: string;
}

export interface LiveStreamParticipantsDetails {
  // Influencer Profile Live
  additionalGuestRequired?: boolean;
  guestDetails?: string;

  // Business Profile Live
  businessRepName?: string;
  businessRepParticipationRequired?: boolean;
  businessStreamingChannel?: string; // URL/handle only — never passwords

  // Collaborative Live
  collabBusinessRepName?: string;
  additionalGuestCount?: number;
  guests?: LiveStreamGuestItem[];

  // Multi-Influencer Live
  influencersRequiredCount?: number;
  selectedAdditionalInfluencers?: Array<{ id: string; name: string; handle: string; profileUrl: string }>;
  additionalInfluencerLinks?: string;
  mainHostSelection?: string;
  participantRoles?: string;

  // Offline / Studio Live
  eventLocation?: string;
  venueAddress?: string;
  eventDateTime?: string;
  camerasOrPresentersCount?: string;
  productionRequirements?: string;
  travelAccommodationRequirements?: string;
}

export interface LiveStreamAdvertisementsDetails {
  promotionalBannerRequired: boolean;
  adDisplayRequired: boolean;
  adTypes: string[];
  creativeFiles: Array<{ name: string; size: string; type: string }>;
  displayFrequency: string;
  preferredDisplayTiming: string;
  discountCode: string;
  offerStartDate: string;
  offerEndDate: string;
  specialPromotionalInstructions: string;
}

export interface LiveStreamAdditionalRequirements {
  campaignBrief: string;
  keyTalkingPoints: string;
  brandGuidelines: string;
  referenceVideos: string;
  additionalInstructions: string;
  attachments: Array<{ name: string; size: string; type: string }>;
}

export interface LiveStreamPricingLineItem {
  label: string;
  amount: number;
  included: boolean;
  note?: string;
}

export interface LiveStreamPricingBreakdown {
  baseServicePrice: number;
  extraDurationCharge: number;
  additionalProductsCharge: number;
  advertisementsCharge: number;
  formatComplexityCharge: number;
  collaborateFee: number;
  platformFee: number;
  couponDiscount: number;
  gst: number;
  additionalChargesTotal: number;
  totalAmount: number;
  lineItems: LiveStreamPricingLineItem[];
}

export interface LiveStreamOrderDetails {
  liveOrderCode: string;
  serviceKey: LiveStreamServiceKey;
  serviceName: string;
  // Section A
  streamingPlatform: LiveStreamPlatformOption;
  otherPlatformName?: string;
  streamingFormat: LiveStreamFormatOption;
  durationOption: LiveStreamDurationOption;
  durationMinutes: number;
  preferredDate: string;
  preferredStartTime: string;
  alternativeDateTime?: string;
  expectedAudienceSize?: string;
  targetAudienceLocation?: string;
  campaignObjective: string;
  otherObjective?: string;
  // Section B
  participants: LiveStreamParticipantsDetails;
  participantCount: number;
  // Section C
  products: LiveStreamProductItem[];
  // Section D
  advertisements: LiveStreamAdvertisementsDetails;
  // Section E
  interactiveFeatures: string[];
  // Section F
  additionalRequirements: LiveStreamAdditionalRequirements;
  // Pricing
  pricing: LiveStreamPricingBreakdown;
  // Workflow & post-acceptance stream management (no passwords collected)
  workflowStatus:
    | 'pending_influencer_acceptance'
    | 'accepted'
    | 'rejected'
    | 'schedule_proposed'
    | 'stream_ready'
    | 'completed';
  liveStreamUrl?: string;
  proposedDate?: string;
  proposedTime?: string;
  scheduleChangeNote?: string;
  businessConfirmedStream?: boolean;
  recordingUrl?: string;
  completionEvidenceNotes?: string;
  completedAt?: string;
  // Extensible third-party streaming provider integration slot
  streamingProvider?: string;
  streamingProviderMetadata?: Record<string, any>;
}

export const LIVE_STREAM_PLATFORMS: LiveStreamPlatformOption[] = [
  'Instagram Live',
  'YouTube Live',
  'Facebook Live',
  'Other',
];

export const LIVE_STREAM_FORMATS: LiveStreamFormatOption[] = [
  'Influencer Profile Live',
  'Business Profile Live',
  'Collaborative Live (Both Accounts)',
  'Multi-Influencer Live',
  'Offline / Studio Live',
];

export const LIVE_STREAM_OBJECTIVES: string[] = [
  'Brand Awareness',
  'Product Promotion',
  'Product Launch',
  'Lead Generation',
  'Sales and Conversions',
  'Audience Engagement',
  'Other',
];

export const LIVE_STREAM_AD_TYPES: string[] = [
  'Brand Banner',
  'Product Banner',
  'Promotional Video',
  'Discount / Offer Announcement',
  'Sponsored Product Placement',
];

export const LIVE_STREAM_INTERACTIVE_OPTIONS: string[] = [
  'Product Showcase',
  'Product Demonstration',
  'Product Review',
  'Product Comparison',
  'Live Offers and Discounts',
  'Audience Q&A',
  'Live Polls',
  'Giveaways',
  'Product Purchase Links',
  'Call-to-Action Promotion',
];

export const DEFAULT_LIVE_STREAM_SERVICES: InfluencerLiveStreamServiceConfig[] = [
  {
    serviceKey: 'instagram_live',
    serviceName: 'Instagram Live',
    platform: 'Instagram Live',
    supportedPlatforms: ['instagram'],
    defaultFormat: 'Influencer Profile Live',
    sessionDurationMinutes: 30,
    basePrice: 2500,
    extraDurationCharge: 750,
    extraDurationUnitMinutes: 15,
    availabilityStatus: 'available',
    isEnabled: true,
    includedFeatures: ['30 min live session', 'Up to 2 product mentions', 'Audience Q&A & CTA'],
    description: 'Interactive live session hosted on the influencer’s Instagram account with real-time audience chat.',
  },
  {
    serviceKey: 'youtube_live',
    serviceName: 'YouTube Live',
    platform: 'YouTube Live',
    supportedPlatforms: ['youtube'],
    defaultFormat: 'Influencer Profile Live',
    sessionDurationMinutes: 45,
    basePrice: 4000,
    extraDurationCharge: 1000,
    extraDurationUnitMinutes: 15,
    availabilityStatus: 'available',
    isEnabled: true,
    includedFeatures: ['45 min HD YouTube Live', 'Pinned product links in chat', 'Live replay stays on channel'],
    description: 'Long-form interactive YouTube Live broadcast with deep product walkthroughs and pinned links.',
  },
  {
    serviceKey: 'facebook_live',
    serviceName: 'Facebook Live',
    platform: 'Facebook Live',
    supportedPlatforms: ['facebook'],
    defaultFormat: 'Influencer Profile Live',
    sessionDurationMinutes: 30,
    basePrice: 2200,
    extraDurationCharge: 600,
    extraDurationUnitMinutes: 15,
    availabilityStatus: 'available',
    isEnabled: true,
    includedFeatures: ['30 min Facebook Live', 'Comment engagement', 'Pinned offer link'],
    description: 'Community-focused Facebook Live session tailored for regional and mass-market discovery.',
  },
  {
    serviceKey: 'collaborative_live',
    serviceName: 'Collaborative Live',
    platform: 'Instagram / YouTube / Facebook',
    supportedPlatforms: ['instagram', 'youtube', 'facebook'],
    defaultFormat: 'Collaborative Live (Both Accounts)',
    sessionDurationMinutes: 30,
    basePrice: 3500,
    extraDurationCharge: 900,
    extraDurationUnitMinutes: 15,
    availabilityStatus: 'available',
    isEnabled: true,
    includedFeatures: ['Dual-account co-hosted live', 'Shared audience notification', 'Interactive Q&A'],
    description: 'Co-hosted live stream bridging both the influencer’s and your brand’s official accounts.',
  },
  {
    serviceKey: 'multi_influencer_live',
    serviceName: 'Multi-Influencer Live',
    platform: 'Instagram / YouTube / Facebook',
    supportedPlatforms: ['instagram', 'youtube', 'facebook'],
    defaultFormat: 'Multi-Influencer Live',
    sessionDurationMinutes: 45,
    basePrice: 6500,
    extraDurationCharge: 1500,
    extraDurationUnitMinutes: 15,
    availabilityStatus: 'limited',
    isEnabled: true,
    includedFeatures: ['Multi-creator panel coordination', '45 min live roundtable', 'Cross-audience reach'],
    description: 'High-impact live panel or launch event featuring multiple creators streaming together.',
  },
  {
    serviceKey: 'product_promotion_live',
    serviceName: 'Product Promotion Live',
    platform: 'Instagram / YouTube / Facebook',
    supportedPlatforms: ['instagram', 'youtube', 'facebook'],
    defaultFormat: 'Influencer Profile Live',
    sessionDurationMinutes: 30,
    basePrice: 3200,
    extraDurationCharge: 850,
    extraDurationUnitMinutes: 15,
    availabilityStatus: 'available',
    isEnabled: true,
    includedFeatures: ['Dedicated live shopping showcase', 'Up to 3 product demos', 'Discount code callouts'],
    description: 'Conversion-driven live shopping stream dedicated to demonstrating products and live offers.',
  },
  {
    serviceKey: 'offline_studio_live',
    serviceName: 'Offline / Studio Live',
    platform: 'Instagram / YouTube / Facebook',
    supportedPlatforms: ['instagram', 'youtube', 'facebook'],
    defaultFormat: 'Offline / Studio Live',
    sessionDurationMinutes: 60,
    basePrice: 8500,
    extraDurationCharge: 2000,
    extraDurationUnitMinutes: 15,
    availabilityStatus: 'limited',
    isEnabled: true,
    includedFeatures: ['On-location / studio presence', '60 min live broadcast', 'Event walkthrough & interviews'],
    description: 'In-person live broadcast from your flagship store, launch event, or production studio.',
  },
];
