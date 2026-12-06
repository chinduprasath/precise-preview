import type {
  ApplicationStatus,
  CampaignApplication,
  CampaignCollaboration,
  CampaignStatus,
  MarketplaceBrand,
  MarketplaceCampaign,
  SavedBrandRecord,
  SavedCampaignRecord,
} from '@/types/marketplace';
import type { AppNotification, CreateCampaignInput, SubmitApplicationInput } from '@/services/marketplaceService';

const STORE_KEY = 'influenceconnect_marketplace_store_v1';

interface LocalMarketplaceStore {
  brands: MarketplaceBrand[];
  campaigns: MarketplaceCampaign[];
  applications: CampaignApplication[];
  savedBrands: SavedBrandRecord[];
  savedCampaigns: SavedCampaignRecord[];
  collaborations: CampaignCollaboration[];
  notifications: AppNotification[];
}

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

const BRAND_IDS = {
  aura: '11111111-1111-4111-8111-111111111101',
  veloce: '11111111-1111-4111-8111-111111111102',
  katha: '11111111-1111-4111-8111-111111111103',
  pulse: '11111111-1111-4111-8111-111111111104',
  nomad: '11111111-1111-4111-8111-111111111105',
  kinetix: '11111111-1111-4111-8111-111111111106',
  loom: '11111111-1111-4111-8111-111111111107',
  skill: '11111111-1111-4111-8111-111111111108',
};

const createInitialBrands = (): MarketplaceBrand[] => [
  {
    id: BRAND_IDS.aura,
    company_name: 'Aura Botanics',
    logo_url: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=240&auto=format&fit=crop',
    cover_image_url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=1200&auto=format&fit=crop',
    description:
      'Clean, dermatologist-tested botanical skincare crafted for Indian climates. Cruelty-free serums, gel sunscreens, and barrier-repair moisturizers.',
    industry: ['Beauty & Personal Care', 'Lifestyle'],
    website: 'https://aurabotanics.in',
    social_links: {
      instagram: 'https://instagram.com/aurabotanics.in',
      youtube: 'https://youtube.com/@aurabotanics',
    },
    social_presence: { instagram_followers: 185000, youtube_subscribers: 42000, verified_social: true },
    location: 'Mumbai, Maharashtra, India',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    products_services: ['Vitamin-C Glow Serum', 'SPF 50 Gel Sunscreen', 'Ceramide Barrier Cream', 'Botanical Face Mist'],
    preferred_categories: ['Beauty', 'Lifestyle', 'Fashion'],
    preferred_platforms: ['instagram', 'youtube'],
    preferred_audience_locations: ['Mumbai', 'Delhi NCR', 'Bengaluru', 'Pan India'],
    preferred_follower_ranges: ['Micro', 'Mid-tier', 'Macro'],
    collaboration_types: ['paid', 'brand_ambassador', 'product_review'],
    avg_campaign_budget_min: 10000,
    avg_campaign_budget_max: 50000,
    disclose_avg_budget: true,
    allow_direct_contact: true,
    verification_status: 'verified',
    publication_status: 'published',
    can_direct_publish: true,
    follower_count: 128,
    rejection_reason: null,
    approved_at: daysAgo(55),
    created_at: daysAgo(60),
    updated_at: daysAgo(2),
  },
  {
    id: BRAND_IDS.veloce,
    company_name: 'Veloce Streetwear',
    logo_url: 'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=240&auto=format&fit=crop',
    cover_image_url: 'https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=1200&auto=format&fit=crop',
    description:
      'Contemporary urban streetwear and heavyweight organic cotton essentials designed in Bengaluru for bold everyday styling.',
    industry: ['Fashion', 'Lifestyle'],
    website: 'https://velocestreet.co',
    social_links: {
      instagram: 'https://instagram.com/velocestreetwear',
      twitter: 'https://x.com/velocestreet',
    },
    social_presence: { instagram_followers: 240000, verified_social: true },
    location: 'Bengaluru, Karnataka, India',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    products_services: ['Oversized Graphic Tees', 'Cargo Utility Pants', 'Heavyweight Hoodies', 'Limited Drops'],
    preferred_categories: ['Fashion', 'Lifestyle', 'Entertainment'],
    preferred_platforms: ['instagram', 'youtube'],
    preferred_audience_locations: ['Bengaluru', 'Mumbai', 'Hyderabad', 'Delhi NCR'],
    preferred_follower_ranges: ['Nano', 'Micro', 'Mid-tier'],
    collaboration_types: ['paid', 'ugc', 'barter'],
    avg_campaign_budget_min: 5000,
    avg_campaign_budget_max: 25000,
    disclose_avg_budget: true,
    allow_direct_contact: false,
    verification_status: 'verified',
    publication_status: 'published',
    can_direct_publish: false,
    follower_count: 96,
    rejection_reason: null,
    approved_at: daysAgo(40),
    created_at: daysAgo(45),
    updated_at: daysAgo(5),
  },
  {
    id: BRAND_IDS.katha,
    company_name: 'Katha Specialty Coffee',
    logo_url: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=240&auto=format&fit=crop',
    cover_image_url: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=1200&auto=format&fit=crop',
    description:
      'Small-batch single-estate Arabica coffee roasters from Chikmagalur with ready-to-drink cold brews and experiential tasting cafés.',
    industry: ['Food & Beverage', 'Lifestyle'],
    website: 'https://kathacoffee.in',
    social_links: {
      instagram: 'https://instagram.com/kathaspecialtycoffee',
      facebook: 'https://facebook.com/kathacoffee',
    },
    social_presence: { instagram_followers: 78000, verified_social: true },
    location: 'Hyderabad, Telangana, India',
    city: 'Hyderabad',
    state: 'Telangana',
    country: 'India',
    products_services: ['Artisanal Cold Brew Bottles', 'Pour-Over Filter Bags', 'Whole Bean Roasts', 'Café Experiences'],
    preferred_categories: ['Food', 'Lifestyle', 'Travel'],
    preferred_platforms: ['instagram', 'facebook'],
    preferred_audience_locations: ['Hyderabad', 'Mumbai', 'Bengaluru', 'Pune'],
    preferred_follower_ranges: ['Nano', 'Micro'],
    collaboration_types: ['barter', 'store_visit', 'paid'],
    avg_campaign_budget_min: 3000,
    avg_campaign_budget_max: 12000,
    disclose_avg_budget: true,
    allow_direct_contact: true,
    verification_status: 'verified',
    publication_status: 'published',
    can_direct_publish: false,
    follower_count: 64,
    rejection_reason: null,
    approved_at: daysAgo(28),
    created_at: daysAgo(30),
    updated_at: daysAgo(3),
  },
  {
    id: BRAND_IDS.pulse,
    company_name: 'PulseWear Audio',
    logo_url: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=240&auto=format&fit=crop',
    cover_image_url: 'https://images.unsplash.com/photo-1546435770-a3e426bf472b?q=80&w=1200&auto=format&fit=crop',
    description:
      'Next-generation ANC wireless earbuds, smartwatches, and studio headphones engineered for creators, commuters, and gamers.',
    industry: ['Technology', 'Entertainment'],
    website: 'https://pulsewearaudio.com',
    social_links: {
      instagram: 'https://instagram.com/pulsewearaudio',
      youtube: 'https://youtube.com/@pulsewearaudio',
      twitter: 'https://x.com/pulsewear',
    },
    social_presence: { instagram_followers: 310000, youtube_subscribers: 120000, verified_social: true },
    location: 'Gurugram, Haryana, India',
    city: 'Gurugram',
    state: 'Haryana',
    country: 'India',
    products_services: ['Pulse Buds Pro ANC', 'Studio Over-Ear Headphones', 'Pulse Fit AMOLED Watch'],
    preferred_categories: ['Technology', 'Fitness', 'Entertainment'],
    preferred_platforms: ['youtube', 'instagram', 'twitter'],
    preferred_audience_locations: ['Pan India', 'Delhi NCR', 'Bengaluru', 'Mumbai'],
    preferred_follower_ranges: ['Micro', 'Mid-tier', 'Macro'],
    collaboration_types: ['product_review', 'paid', 'event_promotion'],
    avg_campaign_budget_min: 10000,
    avg_campaign_budget_max: 40000,
    disclose_avg_budget: true,
    allow_direct_contact: false,
    verification_status: 'verified',
    publication_status: 'published',
    can_direct_publish: true,
    follower_count: 152,
    rejection_reason: null,
    approved_at: daysAgo(22),
    created_at: daysAgo(25),
    updated_at: daysAgo(1),
  },
  {
    id: BRAND_IDS.nomad,
    company_name: 'Nomad Trails India',
    logo_url: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=240&auto=format&fit=crop',
    cover_image_url: 'https://images.unsplash.com/photo-1524492412937-b28074a5d7da?q=80&w=1200&auto=format&fit=crop',
    description:
      'Curated heritage boutique stays, slow-travel itineraries, and experiential retreats across Rajasthan, Himachal, and Kerala.',
    industry: ['Travel & Tourism', 'Lifestyle'],
    website: 'https://nomadtrails.in',
    social_links: {
      instagram: 'https://instagram.com/nomadtrailsindia',
      youtube: 'https://youtube.com/@nomadtrails',
    },
    social_presence: { instagram_followers: 112000, verified_social: true },
    location: 'Jaipur, Rajasthan, India',
    city: 'Jaipur',
    state: 'Rajasthan',
    country: 'India',
    products_services: ['Boutique Heritage Havelis', 'Curated Road Trips', 'Wellness Mountain Retreats'],
    preferred_categories: ['Travel', 'Lifestyle', 'Food'],
    preferred_platforms: ['youtube', 'instagram'],
    preferred_audience_locations: ['Pan India', 'Mumbai', 'Delhi NCR', 'Jaipur'],
    preferred_follower_ranges: ['Mid-tier', 'Macro'],
    collaboration_types: ['paid', 'barter', 'event_promotion'],
    avg_campaign_budget_min: 15000,
    avg_campaign_budget_max: 45000,
    disclose_avg_budget: true,
    allow_direct_contact: true,
    verification_status: 'verified',
    publication_status: 'published',
    can_direct_publish: false,
    follower_count: 84,
    rejection_reason: null,
    approved_at: daysAgo(18),
    created_at: daysAgo(20),
    updated_at: daysAgo(4),
  },
  {
    id: BRAND_IDS.kinetix,
    company_name: 'Kinetix Active Nutrition',
    logo_url: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=240&auto=format&fit=crop',
    cover_image_url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=1200&auto=format&fit=crop',
    description:
      'Clean-label plant proteins, daily electrolytes, and recovery supplements built with sports nutritionists for everyday athletes.',
    industry: ['Fitness & Healthcare', 'Food & Beverage'],
    website: 'https://kinetixnutrition.in',
    social_links: {
      instagram: 'https://instagram.com/kinetixnutrition',
      youtube: 'https://youtube.com/@kinetixactive',
    },
    social_presence: { instagram_followers: 95000, verified_social: true },
    location: 'Pune, Maharashtra, India',
    city: 'Pune',
    state: 'Maharashtra',
    country: 'India',
    products_services: ['Pea & Brown Rice Protein', 'Zero-Sugar Hydration Salts', 'Pre-Workout Clean Fuel'],
    preferred_categories: ['Fitness', 'Lifestyle'],
    preferred_platforms: ['instagram', 'youtube'],
    preferred_audience_locations: ['Pune', 'Mumbai', 'Bengaluru', 'Pan India'],
    preferred_follower_ranges: ['Nano', 'Micro', 'Mid-tier'],
    collaboration_types: ['affiliate', 'paid', 'brand_ambassador'],
    avg_campaign_budget_min: 4000,
    avg_campaign_budget_max: 20000,
    disclose_avg_budget: false,
    allow_direct_contact: false,
    verification_status: 'verified',
    publication_status: 'published',
    can_direct_publish: false,
    follower_count: 73,
    rejection_reason: null,
    approved_at: daysAgo(12),
    created_at: daysAgo(14),
    updated_at: daysAgo(2),
  },
  {
    id: BRAND_IDS.loom,
    company_name: 'Loom & Clay Living',
    logo_url: 'https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?q=80&w=240&auto=format&fit=crop',
    cover_image_url: 'https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?q=80&w=1200&auto=format&fit=crop',
    description:
      'Handcrafted ceramic tableware, handloom cushions, and minimalist home fragrances celebrating contemporary Indian craft.',
    industry: ['Home & Decor', 'Lifestyle'],
    website: 'https://loomandclay.in',
    social_links: { instagram: 'https://instagram.com/loomandclayliving' },
    social_presence: { instagram_followers: 54000, verified_social: false },
    location: 'New Delhi, Delhi, India',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    products_services: ['Artisan Ceramic Dinnerware', 'Handwoven Cushion Covers', 'Soy Wax Scented Candles'],
    preferred_categories: ['Lifestyle', 'Fashion', 'Other'],
    preferred_platforms: ['instagram', 'facebook'],
    preferred_audience_locations: ['Delhi NCR', 'Mumbai', 'Bengaluru'],
    preferred_follower_ranges: ['Nano', 'Micro'],
    collaboration_types: ['ugc', 'barter', 'paid'],
    avg_campaign_budget_min: 2500,
    avg_campaign_budget_max: 10000,
    disclose_avg_budget: true,
    allow_direct_contact: false,
    verification_status: 'verified',
    publication_status: 'published',
    can_direct_publish: false,
    follower_count: 41,
    rejection_reason: null,
    approved_at: daysAgo(5),
    created_at: daysAgo(7),
    updated_at: daysAgo(1),
  },
  {
    id: BRAND_IDS.skill,
    company_name: 'SkillCraft Academy',
    logo_url: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=240&auto=format&fit=crop',
    cover_image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1200&auto=format&fit=crop',
    description:
      'Cohort-based live workshops in Product Design, AI Engineering, and Creator Business Analytics for college students and young professionals.',
    industry: ['Education', 'Technology'],
    website: 'https://skillcraftacademy.io',
    social_links: {
      instagram: 'https://instagram.com/skillcraftacademy',
      youtube: 'https://youtube.com/@skillcraft',
    },
    social_presence: { youtube_subscribers: 68000, verified_social: false },
    location: 'Chennai, Tamil Nadu, India',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    products_services: ['AI Product Builder Bootcamp', 'UI/UX Cohort', 'Career Mentorship Pass'],
    preferred_categories: ['Education', 'Technology'],
    preferred_platforms: ['youtube', 'instagram'],
    preferred_audience_locations: ['Pan India', 'Chennai', 'Bengaluru', 'Hyderabad'],
    preferred_follower_ranges: ['Micro', 'Mid-tier'],
    collaboration_types: ['affiliate', 'paid'],
    avg_campaign_budget_min: 5000,
    avg_campaign_budget_max: 18000,
    disclose_avg_budget: true,
    allow_direct_contact: false,
    verification_status: 'pending',
    publication_status: 'pending_approval',
    can_direct_publish: false,
    follower_count: 12,
    rejection_reason: null,
    approved_at: null,
    created_at: daysAgo(2),
    updated_at: daysAgo(2),
  },
];

const createInitialCampaigns = (): MarketplaceCampaign[] => [
  {
    id: '22222222-2222-4222-8222-222222222201',
    campaign_code: 'CMP-AURA0001',
    brand_id: BRAND_IDS.aura,
    business_user_id: BRAND_IDS.aura,
    title: 'Monsoon Glow Vitamin-C Serum Launch',
    description:
      'Create an authentic morning skincare routine showcasing Aura Botanics Vitamin-C Glow Serum and SPF 50 Gel Sunscreen with real texture close-ups and zero-filter daylight shots.',
    objective: 'Drive product awareness and trial conversions for our flagship Vitamin-C serum launch.',
    brand_expectations: 'Clean natural lighting, honest texture demo, clear call-to-action with brand handle tag.',
    product_service_details: '15% Vitamin-C + Kakadu Plum Serum (30ml) + Invisible Gel Sunscreen SPF 50.',
    target_audience: 'Skincare-conscious audiences aged 20–36 across metro & Tier-1 Indian cities.',
    instructions: 'Film in daylight, show dropper application, mention non-sticky matte finish, tag @aurabotanics.in.',
    category: 'Beauty',
    campaign_type: 'paid',
    cover_image_url: 'https://images.unsplash.com/photo-1556228578-0d85b1a4d571?q=80&w=1000&auto=format&fit=crop',
    platforms: ['instagram', 'youtube'],
    deliverables: [
      { type: 'Instagram Reel', count: 1, platform: 'instagram', description: '45-60s GRWM skincare routine' },
      { type: 'Instagram Story', count: 3, platform: 'instagram', description: 'Link sticker + texture close-up' },
    ],
    content_guidelines: 'Use ASCI #Ad disclosure. Submit draft 48 hours before publishing.',
    compensation_type: 'range',
    budget_min: 12000,
    budget_max: 22000,
    payment_terms: '50% on draft approval, 50% within 7 days of publishing',
    creator_requirements: {
      influencer_categories: ['Micro', 'Mid-tier'],
      min_followers: 25000,
      max_followers: 300000,
      min_engagement_rate: 3.0,
      niches: ['Skincare', 'Beauty', 'Lifestyle'],
      languages: ['English', 'Hindi'],
      audience_locations: ['Mumbai', 'Delhi NCR', 'Bengaluru', 'Pan India'],
    },
    location: 'Mumbai, Maharashtra',
    city: 'Mumbai',
    state: 'Maharashtra',
    is_remote: true,
    is_pan_india: true,
    application_start: daysAgo(2),
    application_deadline: daysFromNow(12),
    campaign_start: daysFromNow(14),
    content_submission_deadline: daysFromNow(21),
    publishing_deadline: daysFromNow(25),
    campaign_end: daysFromNow(35),
    required_influencer_count: 8,
    allow_fee_negotiation: true,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: false,
    terms_and_conditions: 'Brand retains 60-day paid social whitelisting rights. One round of content revisions included.',
    is_featured: true,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(2),
    applicant_count: 14,
    shortlisted_count: 4,
    accepted_count: 2,
    created_at: daysAgo(2),
    updated_at: daysAgo(1),
  },
  {
    id: '22222222-2222-4222-8222-222222222202',
    campaign_code: 'CMP-VELO0002',
    brand_id: BRAND_IDS.veloce,
    business_user_id: BRAND_IDS.veloce,
    title: 'Autumn Streetwear Lookbook Reels',
    description:
      'Style 3 bold street-ready outfits featuring Veloce heavyweight graphic tees and cargo utility pants in crisp transition-style Reels.',
    objective: 'Build hype for the Autumn 2026 Limited Capsule drop.',
    brand_expectations: 'High-energy cuts, street/urban backdrop, clear fit and fabric showcase.',
    product_service_details: '3-piece complimentary capsule kit shipped prior to shoot.',
    target_audience: 'Gen-Z & millennial fashion enthusiasts aged 18–30.',
    instructions: 'Showcase 3 distinct looks in one seamless transition reel. Tag @velocestreetwear.',
    category: 'Fashion',
    campaign_type: 'paid',
    cover_image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c788?q=80&w=1000&auto=format&fit=crop',
    platforms: ['instagram'],
    deliverables: [
      { type: 'Instagram Reel', count: 1, platform: 'instagram', description: '30-45s 3-look styling transition' },
      { type: 'Instagram Post', count: 1, platform: 'instagram', description: '4-slide carousel lookbook' },
    ],
    content_guidelines: 'Original trending audio preferred. Avoid competing apparel logos.',
    compensation_type: 'fixed',
    budget_min: 8000,
    budget_max: 8000,
    payment_terms: '100% released within 5 business days of live publish',
    creator_requirements: {
      influencer_categories: ['Nano', 'Micro'],
      min_followers: 10000,
      max_followers: 120000,
      min_engagement_rate: 3.5,
      niches: ['Fashion', 'Streetwear', 'Lifestyle'],
      languages: ['English', 'Hindi'],
    },
    location: 'Bengaluru, Karnataka',
    city: 'Bengaluru',
    state: 'Karnataka',
    is_remote: true,
    is_pan_india: true,
    application_start: daysAgo(5),
    application_deadline: daysFromNow(3),
    campaign_start: daysFromNow(5),
    content_submission_deadline: daysFromNow(10),
    publishing_deadline: daysFromNow(12),
    campaign_end: daysFromNow(20),
    required_influencer_count: 10,
    allow_fee_negotiation: false,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: false,
    terms_and_conditions: 'Complimentary apparel kit included alongside fixed ₹8,000 fee.',
    is_featured: true,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(5),
    applicant_count: 19,
    shortlisted_count: 6,
    accepted_count: 4,
    created_at: daysAgo(5),
    updated_at: daysAgo(1),
  },
  {
    id: '22222222-2222-4222-8222-222222222203',
    campaign_code: 'CMP-KATH0003',
    brand_id: BRAND_IDS.katha,
    business_user_id: BRAND_IDS.katha,
    title: 'Cold Brew Tasting Box Barter Drop',
    description:
      'Receive our curated 6-bottle Artisanal Cold Brew Tasting Box and create a cozy at-home iced coffee recipe reel.',
    objective: 'Generate organic foodie content and recipe inspiration around our seasonal flavors.',
    brand_expectations: 'Aesthetic pour shots, genuine flavor notes, fun afternoon coffee vibe.',
    product_service_details: '6× Cold Brew Bottles + Branded Glass Tumbler (worth ₹2,400).',
    target_audience: 'Coffee lovers, remote workers, and home café enthusiasts.',
    instructions: 'Film a crisp ASMR ice-pour recipe reel and share 2 stories tagging @kathaspecialtycoffee.',
    category: 'Food',
    campaign_type: 'barter',
    cover_image_url: 'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?q=80&w=1000&auto=format&fit=crop',
    platforms: ['instagram'],
    deliverables: [
      { type: 'Instagram Reel', count: 1, platform: 'instagram', description: '20-40s iced coffee pour recipe' },
      { type: 'Instagram Story', count: 2, platform: 'instagram', description: 'Unboxing + taste reaction' },
    ],
    content_guidelines: 'Highlight single-estate Chikmagalur origin and zero added sugar.',
    compensation_type: 'barter',
    budget_min: 0,
    budget_max: 0,
    payment_terms: 'Product hamper shipped free upon acceptance',
    creator_requirements: {
      influencer_categories: ['Nano', 'Micro'],
      min_followers: 3000,
      max_followers: 50000,
      min_engagement_rate: 2.5,
      niches: ['Food', 'Coffee', 'Lifestyle'],
      languages: ['English', 'Hindi', 'Telugu'],
    },
    location: 'Hyderabad, Telangana',
    city: 'Hyderabad',
    state: 'Telangana',
    is_remote: true,
    is_pan_india: true,
    application_start: daysAgo(3),
    application_deadline: daysFromNow(15),
    campaign_start: daysFromNow(16),
    content_submission_deadline: daysFromNow(24),
    publishing_deadline: daysFromNow(27),
    campaign_end: daysFromNow(35),
    required_influencer_count: 15,
    allow_fee_negotiation: false,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: false,
    terms_and_conditions: 'Barter collaboration — complete 6-bottle gift box delivered free across serviceable Indian pin codes.',
    is_featured: false,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(3),
    applicant_count: 11,
    shortlisted_count: 5,
    accepted_count: 3,
    created_at: daysAgo(3),
    updated_at: daysAgo(1),
  },
  {
    id: '22222222-2222-4222-8222-222222222204',
    campaign_code: 'CMP-PULS0004',
    brand_id: BRAND_IDS.pulse,
    business_user_id: BRAND_IDS.pulse,
    title: 'Pulse Buds Pro ANC Unboxing & Real-World Tech Review',
    description:
      'Deliver an in-depth hands-on review testing 48dB active noise cancellation, mic clarity in traffic, spatial audio, and battery life on Pulse Buds Pro.',
    objective: 'Drive high-intent product consideration among tech buyers on YouTube and Instagram.',
    brand_expectations: 'Balanced, credible tech testing including real outdoor mic sample and ANC comparison.',
    product_service_details: 'Pulse Buds Pro ANC review unit (creator keeps unit post-campaign).',
    target_audience: 'Tech enthusiasts, students, and daily commuters aged 18–40.',
    instructions: 'Include product link in bio/description and pin launch discount comment.',
    category: 'Technology',
    campaign_type: 'product_review',
    cover_image_url: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?q=80&w=1000&auto=format&fit=crop',
    platforms: ['youtube', 'instagram'],
    deliverables: [
      { type: 'YouTube Video', count: 1, platform: 'youtube', description: 'Dedicated or 90s+ integrated review' },
      { type: 'YouTube Short', count: 1, platform: 'youtube', description: 'Quick ANC test highlight' },
    ],
    content_guidelines: 'Must include honest mic test clip and mention 42-hour battery rating.',
    compensation_type: 'range',
    budget_min: 15000,
    budget_max: 30000,
    payment_terms: '50% on unit dispatch confirmation, 50% after publish',
    creator_requirements: {
      influencer_categories: ['Micro', 'Mid-tier', 'Macro'],
      min_followers: 40000,
      max_followers: 500000,
      min_engagement_rate: 3.0,
      niches: ['Technology', 'Gadgets', 'Reviews'],
      languages: ['English', 'Hindi'],
    },
    location: 'Gurugram, Haryana',
    city: 'Gurugram',
    state: 'Haryana',
    is_remote: true,
    is_pan_india: true,
    application_start: daysAgo(1),
    application_deadline: daysFromNow(18),
    campaign_start: daysFromNow(20),
    content_submission_deadline: daysFromNow(28),
    publishing_deadline: daysFromNow(30),
    campaign_end: daysFromNow(40),
    required_influencer_count: 6,
    allow_fee_negotiation: true,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: true,
    terms_and_conditions: 'Review unit is yours to keep. Maintain factual accuracy on published specifications.',
    is_featured: true,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(1),
    applicant_count: 9,
    shortlisted_count: 3,
    accepted_count: 1,
    created_at: daysAgo(1),
    updated_at: daysAgo(1),
  },
  {
    id: '22222222-2222-4222-8222-222222222205',
    campaign_code: 'CMP-NOMA0005',
    brand_id: BRAND_IDS.nomad,
    business_user_id: BRAND_IDS.nomad,
    title: 'Jaipur Heritage Haveli Weekend Travel Vlog',
    description:
      'Experience a hosted 2-night luxury heritage haveli stay in Jaipur and craft a cinematic travel vlog + Instagram Reels capturing local cuisine, architecture, and curated walks.',
    objective: 'Boost direct weekend getaway bookings for our Rajasthan boutique stays.',
    brand_expectations: 'Warm storytelling, golden-hour architecture shots, authentic hospitality highlights.',
    product_service_details: '2-night full-board boutique stay for creator + 1 guest, plus travel stipend.',
    target_audience: 'Domestic luxury & experiential travelers aged 24–45.',
    instructions: 'Tag @nomadtrailsindia and share booking link in YouTube description & Instagram stories.',
    category: 'Travel',
    campaign_type: 'paid',
    cover_image_url: 'https://images.unsplash.com/photo-1477587458883-47145ed94245?q=80&w=1000&auto=format&fit=crop',
    platforms: ['youtube', 'instagram'],
    deliverables: [
      { type: 'YouTube Video', count: 1, platform: 'youtube', description: '8-12 min Jaipur boutique stay vlog' },
      { type: 'Instagram Reel', count: 2, platform: 'instagram', description: 'Property tour + dining experience' },
    ],
    content_guidelines: 'Coordinate stay dates within 30 days of acceptance.',
    compensation_type: 'range',
    budget_min: 25000,
    budget_max: 40000,
    payment_terms: 'Full hospitality hosted + fee paid upon deliverable completion',
    creator_requirements: {
      influencer_categories: ['Mid-tier', 'Macro'],
      min_followers: 75000,
      min_engagement_rate: 3.2,
      niches: ['Travel', 'Lifestyle', 'Photography'],
      languages: ['English', 'Hindi'],
      creator_locations: ['Jaipur', 'Delhi NCR', 'Mumbai'],
    },
    location: 'Jaipur, Rajasthan',
    city: 'Jaipur',
    state: 'Rajasthan',
    is_remote: false,
    is_pan_india: false,
    application_start: daysAgo(4),
    application_deadline: daysFromNow(14),
    campaign_start: daysFromNow(18),
    content_submission_deadline: daysFromNow(30),
    publishing_deadline: daysFromNow(35),
    campaign_end: daysFromNow(45),
    required_influencer_count: 4,
    allow_fee_negotiation: true,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: false,
    terms_and_conditions: 'On-location stay in Jaipur. Domestic airfare/train reimbursement capped at ₹8,000.',
    is_featured: false,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(4),
    applicant_count: 7,
    shortlisted_count: 2,
    accepted_count: 1,
    created_at: daysAgo(4),
    updated_at: daysAgo(2),
  },
  {
    id: '22222222-2222-4222-8222-222222222206',
    campaign_code: 'CMP-KINE0006',
    brand_id: BRAND_IDS.kinetix,
    business_user_id: BRAND_IDS.kinetix,
    title: '30-Day Clean Plant Protein Affiliate Challenge',
    description:
      'Document your post-workout recovery routine with Kinetix Plant Protein and earn a base retainer plus 15% recurring affiliate commission on every order placed using your personal code.',
    objective: 'Acquire repeat fitness customers through high-trust creator recommendations.',
    brand_expectations: 'Consistent workout visuals, honest mixability & taste feedback, visible promo code.',
    product_service_details: '2× Full-Size Protein Tubs + Custom Shaker + Personal 15% Affiliate Link.',
    target_audience: 'Gym-goers, runners, yoga practitioners, and health-conscious adults.',
    instructions: 'Share unique affiliate code in caption and bio link throughout the 30-day sprint.',
    category: 'Fitness',
    campaign_type: 'affiliate',
    cover_image_url: 'https://images.unsplash.com/photo-1517838277536-f5f99be501cd?q=80&w=1000&auto=format&fit=crop',
    platforms: ['instagram', 'youtube'],
    deliverables: [
      { type: 'Instagram Reel', count: 2, platform: 'instagram', description: 'Day 1 & Day 15 workout recovery reels' },
      { type: 'Instagram Story', count: 4, platform: 'instagram', description: 'Weekly nutrition check-in with affiliate link' },
    ],
    content_guidelines: 'Avoid medical cure claims; emphasize 25g clean plant protein per scoop.',
    compensation_type: 'affiliate',
    budget_min: 3000,
    budget_max: 15000,
    payment_terms: '₹3,000 base fee + 15% tracked affiliate commission paid monthly',
    creator_requirements: {
      influencer_categories: ['Nano', 'Micro', 'Mid-tier'],
      min_followers: 5000,
      min_engagement_rate: 2.8,
      niches: ['Fitness', 'Nutrition', 'Wellness'],
      languages: ['English', 'Hindi', 'Marathi'],
    },
    location: 'Pune, Maharashtra',
    city: 'Pune',
    state: 'Maharashtra',
    is_remote: true,
    is_pan_india: true,
    application_start: daysAgo(2),
    application_deadline: daysFromNow(21),
    campaign_start: daysFromNow(22),
    content_submission_deadline: daysFromNow(35),
    publishing_deadline: daysFromNow(40),
    campaign_end: daysFromNow(52),
    required_influencer_count: 12,
    allow_fee_negotiation: true,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: true,
    terms_and_conditions: 'Affiliate dashboard tracking enabled with 30-day attribution cookie window.',
    is_featured: false,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(2),
    applicant_count: 16,
    shortlisted_count: 5,
    accepted_count: 3,
    created_at: daysAgo(2),
    updated_at: daysAgo(1),
  },
  {
    id: '22222222-2222-4222-8222-222222222207',
    campaign_code: 'CMP-LOOM0007',
    brand_id: BRAND_IDS.loom,
    business_user_id: BRAND_IDS.loom,
    title: 'Festive Table Styling UGC Content Pack',
    description:
      'Shoot crisp, aesthetic raw UGC clips and lifestyle photos styling our handcrafted ceramic dinnerware and soy candles for festive hosting — no posting on your feed required.',
    objective: 'Build high-converting UGC creative assets for brand website and social ads.',
    brand_expectations: 'Warm daylight, uncluttered dining tabletop, slow panning shots in 4K vertical format.',
    product_service_details: '6-piece Artisan Ceramic Set + 2 Soy Candles shipped to creator.',
    target_audience: 'Home decor enthusiasts and festive shoppers across urban India.',
    instructions: 'Deliver edited 25s vertical video + 5 high-res styled photos via Drive link.',
    category: 'Lifestyle',
    campaign_type: 'ugc',
    cover_image_url: 'https://images.unsplash.com/photo-1616486029423-aaa4789e8c9a?q=80&w=1000&auto=format&fit=crop',
    platforms: ['instagram'],
    deliverables: [
      { type: 'UGC Video Asset', count: 2, platform: 'instagram', description: '25-30s vertical 4K styling clips' },
      { type: 'Instagram Post', count: 1, platform: 'instagram', description: '5 high-resolution styled photo stills' },
    ],
    content_guidelines: 'Deliver clean footage without watermarks or baked-in captions.',
    compensation_type: 'fixed',
    budget_min: 4500,
    budget_max: 4500,
    payment_terms: '100% paid within 5 days of asset approval',
    creator_requirements: {
      influencer_categories: ['Nano', 'Micro'],
      min_followers: 2000,
      min_engagement_rate: 2.0,
      niches: ['Home Decor', 'Lifestyle', 'Photography'],
      languages: ['English'],
    },
    location: 'New Delhi, Delhi',
    city: 'New Delhi',
    state: 'Delhi',
    is_remote: true,
    is_pan_india: true,
    application_start: daysAgo(1),
    application_deadline: daysFromNow(10),
    campaign_start: daysFromNow(12),
    content_submission_deadline: daysFromNow(19),
    publishing_deadline: daysFromNow(22),
    campaign_end: daysFromNow(28),
    required_influencer_count: 8,
    allow_fee_negotiation: false,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: false,
    enable_affiliate_tracking: false,
    terms_and_conditions: 'Perpetual organic + paid digital usage rights granted to Loom & Clay Living for delivered UGC assets.',
    is_featured: false,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(1),
    applicant_count: 6,
    shortlisted_count: 2,
    accepted_count: 1,
    created_at: daysAgo(1),
    updated_at: daysAgo(1),
  },
  {
    id: '22222222-2222-4222-8222-222222222208',
    campaign_code: 'CMP-KATH0008',
    brand_id: BRAND_IDS.katha,
    business_user_id: BRAND_IDS.katha,
    title: 'Mumbai Flagship Café Launch Store Visit',
    description:
      'Visit our brand-new Bandra West specialty tasting bar for an exclusive barista flight, capture the café ambiance, and invite local coffee lovers to opening weekend.',
    objective: 'Drive local footfall and opening-week reservations in Mumbai.',
    brand_expectations: 'Upbeat café tour, latte art & pastry shots, location pin tag.',
    product_service_details: 'Hosted tasting flight + brunch for two + fixed creator appearance fee.',
    target_audience: 'Mumbai local foodies and café explorers aged 20–38.',
    instructions: 'Attend during assigned 2-hour preview slot, post 1 Reel + 3 Stories within 48 hours.',
    category: 'Food',
    campaign_type: 'store_visit',
    cover_image_url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?q=80&w=1000&auto=format&fit=crop',
    platforms: ['instagram'],
    deliverables: [
      { type: 'Store Visit Appearance', count: 1, platform: 'instagram', description: '2-hour preview visit at Bandra West café' },
      { type: 'Instagram Reel', count: 1, platform: 'instagram', description: 'Café ambiance & tasting flight walkthrough' },
    ],
    content_guidelines: 'Tag location "Katha Coffee, Bandra West" and mention opening weekend 20% offer.',
    compensation_type: 'range',
    budget_min: 6000,
    budget_max: 10000,
    payment_terms: 'Paid within 3 business days after Reel goes live',
    creator_requirements: {
      influencer_categories: ['Nano', 'Micro'],
      min_followers: 12000,
      max_followers: 150000,
      min_engagement_rate: 3.0,
      niches: ['Food', 'Mumbai Foodies', 'Lifestyle'],
      creator_locations: ['Mumbai'],
    },
    location: 'Mumbai, Maharashtra',
    city: 'Mumbai',
    state: 'Maharashtra',
    is_remote: false,
    is_pan_india: false,
    application_start: daysAgo(3),
    application_deadline: daysFromNow(4),
    campaign_start: daysFromNow(6),
    content_submission_deadline: daysFromNow(8),
    publishing_deadline: daysFromNow(10),
    campaign_end: daysFromNow(14),
    required_influencer_count: 6,
    allow_fee_negotiation: true,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: false,
    terms_and_conditions: 'On-location attendance in Bandra West, Mumbai required.',
    is_featured: false,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(3),
    applicant_count: 10,
    shortlisted_count: 3,
    accepted_count: 2,
    created_at: daysAgo(3),
    updated_at: daysAgo(1),
  },
  {
    id: '22222222-2222-4222-8222-222222222209',
    campaign_code: 'CMP-PULS0009',
    brand_id: BRAND_IDS.pulse,
    business_user_id: BRAND_IDS.pulse,
    title: 'Bengaluru Campus Tech Fest Live Booth Coverage',
    description:
      'Cover the PulseWear Audio Experience Zone at Bengaluru Tech Fest with live behind-the-scenes stories, student sound-test reactions, and quick recap highlights.',
    objective: 'Amplify live event buzz across Bengaluru student and tech communities.',
    brand_expectations: 'Energetic vox-pop interviews, quick booth showcase, live posting during event.',
    product_service_details: 'VIP Event Pass + PulseWear Goodie Bag + ₹7,500 creator fee.',
    target_audience: 'College students, developers, and young tech enthusiasts in Bengaluru.',
    instructions: 'Post 5 live stories during event hours and 1 recap reel within 24 hours.',
    category: 'Entertainment',
    campaign_type: 'event_promotion',
    cover_image_url: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?q=80&w=1000&auto=format&fit=crop',
    platforms: ['instagram', 'twitter'],
    deliverables: [
      { type: 'Instagram Story', count: 5, platform: 'instagram', description: 'Live booth coverage & audience reactions' },
      { type: 'Instagram Reel', count: 1, platform: 'instagram', description: '30s event recap highlight' },
    ],
    content_guidelines: 'Coordinate check-in with on-site PulseWear event lead at 11:00 AM.',
    compensation_type: 'fixed',
    budget_min: 7500,
    budget_max: 7500,
    payment_terms: '100% paid within 5 days of event recap delivery',
    creator_requirements: {
      influencer_categories: ['Nano', 'Micro'],
      min_followers: 8000,
      min_engagement_rate: 2.5,
      niches: ['Technology', 'Entertainment', 'Campus'],
      creator_locations: ['Bengaluru'],
    },
    location: 'Bengaluru, Karnataka',
    city: 'Bengaluru',
    state: 'Karnataka',
    is_remote: false,
    is_pan_india: false,
    application_start: daysAgo(2),
    application_deadline: daysFromNow(8),
    campaign_start: daysFromNow(11),
    content_submission_deadline: daysFromNow(12),
    publishing_deadline: daysFromNow(13),
    campaign_end: daysFromNow(15),
    required_influencer_count: 5,
    allow_fee_negotiation: false,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: false,
    terms_and_conditions: 'Must be available on-site in Bengaluru for a 4-hour event window.',
    is_featured: false,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(2),
    applicant_count: 8,
    shortlisted_count: 2,
    accepted_count: 1,
    created_at: daysAgo(2),
    updated_at: daysAgo(1),
  },
  {
    id: '22222222-2222-4222-8222-222222222210',
    campaign_code: 'CMP-AURA0010',
    brand_id: BRAND_IDS.aura,
    business_user_id: BRAND_IDS.aura,
    title: 'Quarterly Clean Beauty Brand Ambassador Program',
    description:
      'Partner with Aura Botanics for a 3-month ambassadorship featuring monthly skincare education reels, early product co-creation access, and dedicated YouTube routine integrations.',
    objective: 'Build long-term brand advocacy with trusted skincare educators.',
    brand_expectations: 'Science-backed skincare storytelling, consistent monthly cadence, active comment engagement.',
    product_service_details: 'Full quarterly product suite + ₹35,000–₹60,000 quarterly retainer.',
    target_audience: 'Beauty & wellness consumers seeking trustworthy skincare guidance.',
    instructions: 'Deliver 2 Reels/month and 1 YouTube integration over the 90-day partnership.',
    category: 'Beauty',
    campaign_type: 'brand_ambassador',
    cover_image_url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=1000&auto=format&fit=crop',
    platforms: ['instagram', 'youtube'],
    deliverables: [
      { type: 'Instagram Reel', count: 6, platform: 'instagram', description: '2 educational reels per month' },
      { type: 'YouTube Video', count: 1, platform: 'youtube', description: 'Quarterly skincare routine integration' },
    ],
    content_guidelines: 'Category exclusivity for Vitamin-C serums during the 90-day campaign term.',
    compensation_type: 'range',
    budget_min: 35000,
    budget_max: 60000,
    payment_terms: 'Paid in 3 equal monthly milestones',
    creator_requirements: {
      influencer_categories: ['Mid-tier', 'Macro'],
      min_followers: 100000,
      min_engagement_rate: 3.5,
      niches: ['Skincare', 'Beauty', 'Wellness'],
      languages: ['English', 'Hindi'],
    },
    location: 'Mumbai, Maharashtra',
    city: 'Mumbai',
    state: 'Maharashtra',
    is_remote: true,
    is_pan_india: true,
    application_start: daysAgo(1),
    application_deadline: daysFromNow(20),
    campaign_start: daysFromNow(25),
    content_submission_deadline: daysFromNow(40),
    publishing_deadline: daysFromNow(45),
    campaign_end: daysFromNow(115),
    required_influencer_count: 3,
    allow_fee_negotiation: true,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: false,
    terms_and_conditions: '90-day Vitamin-C serum exclusivity applies. Formal creator agreement signed upon selection.',
    is_featured: true,
    campaign_status: 'active',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(1),
    applicant_count: 13,
    shortlisted_count: 4,
    accepted_count: 1,
    created_at: daysAgo(1),
    updated_at: daysAgo(1),
  },
  {
    id: '22222222-2222-4222-8222-222222222211',
    campaign_code: 'CMP-VELO0011',
    brand_id: BRAND_IDS.veloce,
    business_user_id: BRAND_IDS.veloce,
    title: 'Summer Pastel Essentials Collection Campaign',
    description:
      'Completed summer capsule launch featuring breathable linen-cotton shirts and pastel co-ords across Instagram fashion creators.',
    objective: 'Summer season brand awareness and lookbook engagement.',
    brand_expectations: 'Bright outdoor daylight styling with clean pastel palette.',
    product_service_details: 'Summer Pastel Co-ord Set.',
    target_audience: 'Young urban fashion shoppers.',
    instructions: 'Completed campaign showcased in brand history.',
    category: 'Fashion',
    campaign_type: 'paid',
    cover_image_url: 'https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=1000&auto=format&fit=crop',
    platforms: ['instagram'],
    deliverables: [{ type: 'Instagram Reel', count: 1, platform: 'instagram', description: 'Summer styling reel' }],
    content_guidelines: 'Completed campaign.',
    compensation_type: 'fixed',
    budget_min: 6500,
    budget_max: 6500,
    payment_terms: 'Paid in full',
    creator_requirements: { influencer_categories: ['Micro'], min_followers: 15000 },
    location: 'Bengaluru, Karnataka',
    city: 'Bengaluru',
    state: 'Karnataka',
    is_remote: true,
    is_pan_india: true,
    application_start: daysAgo(40),
    application_deadline: daysAgo(10),
    campaign_start: daysAgo(25),
    content_submission_deadline: daysAgo(15),
    publishing_deadline: daysAgo(12),
    campaign_end: daysAgo(5),
    required_influencer_count: 5,
    allow_fee_negotiation: false,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: false,
    terms_and_conditions: 'Completed summer campaign.',
    is_featured: false,
    campaign_status: 'completed',
    approval_status: 'approved',
    rejection_reason: null,
    approved_at: daysAgo(40),
    applicant_count: 22,
    shortlisted_count: 8,
    accepted_count: 5,
    created_at: daysAgo(40),
    updated_at: daysAgo(5),
  },
  {
    id: '22222222-2222-4222-8222-222222222212',
    campaign_code: 'CMP-SKIL0012',
    brand_id: BRAND_IDS.skill,
    business_user_id: BRAND_IDS.skill,
    title: 'Full-Stack AI Bootcamp Creator Referral Drive',
    description:
      'Introduce college students and early-career engineers to SkillCraft Academy live AI Builder cohorts with an honest walkthrough and referral link.',
    objective: 'Drive free masterclass sign-ups and cohort enrollments.',
    brand_expectations: 'Clear explanation of live mentor format and hands-on portfolio projects.',
    product_service_details: 'Free Cohort Access + ₹5,000–₹14,000 + Affiliate Referral Bonus.',
    target_audience: 'Engineering students, designers, and career switchers aged 19–28.',
    instructions: 'Pending admin approval before public marketplace launch.',
    category: 'Education',
    campaign_type: 'affiliate',
    cover_image_url: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=1000&auto=format&fit=crop',
    platforms: ['youtube', 'instagram'],
    deliverables: [
      { type: 'YouTube Video', count: 1, platform: 'youtube', description: '60s career roadmap integration' },
      { type: 'Instagram Story', count: 2, platform: 'instagram', description: 'Free masterclass link sticker' },
    ],
    content_guidelines: 'Share genuine student outcomes without exaggerated salary guarantees.',
    compensation_type: 'hybrid',
    budget_min: 5000,
    budget_max: 14000,
    payment_terms: 'Base fee + ₹1,000 per confirmed enrollment',
    creator_requirements: {
      influencer_categories: ['Micro', 'Mid-tier'],
      min_followers: 15000,
      niches: ['Education', 'Technology', 'Career'],
      languages: ['English', 'Hindi', 'Tamil'],
    },
    location: 'Chennai, Tamil Nadu',
    city: 'Chennai',
    state: 'Tamil Nadu',
    is_remote: true,
    is_pan_india: true,
    application_start: daysAgo(0),
    application_deadline: daysFromNow(25),
    campaign_start: daysFromNow(28),
    content_submission_deadline: daysFromNow(35),
    publishing_deadline: daysFromNow(38),
    campaign_end: daysFromNow(55),
    required_influencer_count: 10,
    allow_fee_negotiation: true,
    allow_all_eligible: true,
    enable_auto_recommendations: true,
    show_applicant_count: true,
    enable_affiliate_tracking: true,
    terms_and_conditions: 'Awaiting administrator review before going live.',
    is_featured: false,
    campaign_status: 'pending_approval',
    approval_status: 'pending',
    rejection_reason: null,
    approved_at: null,
    applicant_count: 0,
    shortlisted_count: 0,
    accepted_count: 0,
    created_at: daysAgo(0),
    updated_at: daysAgo(0),
  },
];

const readStore = (): LocalMarketplaceStore => {
  if (typeof window === 'undefined') {
    return {
      brands: createInitialBrands(),
      campaigns: createInitialCampaigns(),
      applications: [],
      savedBrands: [],
      savedCampaigns: [],
      collaborations: [],
      notifications: [],
    };
  }
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as LocalMarketplaceStore;
      if (Array.isArray(parsed.brands) && Array.isArray(parsed.campaigns)) {
        return parsed;
      }
    }
  } catch {
    // fallback to initial seed
  }
  const initial: LocalMarketplaceStore = {
    brands: createInitialBrands(),
    campaigns: createInitialCampaigns(),
    applications: [],
    savedBrands: [],
    savedCampaigns: [],
    collaborations: [],
    notifications: [],
  };
  writeStore(initial);
  return initial;
};

const writeStore = (store: LocalMarketplaceStore) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota errors
  }
};

const attachBrand = (campaign: MarketplaceCampaign, brands: MarketplaceBrand[]): MarketplaceCampaign => ({
  ...campaign,
  brand: brands.find((b) => b.id === campaign.brand_id) || null,
});

export const isMissingSchemaError = (err: any): boolean => {
  if (!err) return false;
  const code = String(err.code || '');
  const msg = String(err.message || err.details || '').toLowerCase();
  return (
    code === 'PGRST205' ||
    code === 'PGRST204' ||
    code === '42P01' ||
    code === '42703' ||
    code === '42P17' ||
    code === 'PGRST202' ||
    msg.includes('schema cache') ||
    msg.includes('could not find the table') ||
    msg.includes('does not exist') ||
    msg.includes('infinite recursion')
  );
};

export const localMarketplace = {
  getPublishedBrands(): MarketplaceBrand[] {
    const store = readStore();
    const now = Date.now();
    return store.brands
      .filter((b) => b.publication_status === 'published')
      .map((b) => ({
        ...b,
        active_campaigns_count: store.campaigns.filter(
          (c) =>
            c.brand_id === b.id &&
            c.campaign_status === 'active' &&
            c.approval_status === 'approved' &&
            new Date(c.application_deadline).getTime() >= now
        ).length,
      }));
  },

  getAllBrands(): MarketplaceBrand[] {
    return readStore().brands;
  },

  getBrandById(id: string): MarketplaceBrand | null {
    const store = readStore();
    const found = store.brands.find((b) => b.id === id);
    if (!found) return null;
    const now = Date.now();
    return {
      ...found,
      active_campaigns_count: store.campaigns.filter(
        (c) =>
          c.brand_id === id &&
          c.campaign_status === 'active' &&
          c.approval_status === 'approved' &&
          new Date(c.application_deadline).getTime() >= now
      ).length,
    };
  },

  upsertBrand(userId: string, updates: Partial<MarketplaceBrand> & { company_name: string }): MarketplaceBrand {
    const store = readStore();
    const idx = store.brands.findIndex((b) => b.id === userId);
    const now = new Date().toISOString();
    const base: MarketplaceBrand =
      idx >= 0
        ? store.brands[idx]
        : {
            id: userId,
            company_name: updates.company_name,
            logo_url: null,
            cover_image_url: null,
            description: null,
            industry: [],
            website: null,
            social_links: {},
            social_presence: {},
            location: null,
            city: null,
            state: null,
            country: 'India',
            products_services: [],
            preferred_categories: [],
            preferred_platforms: [],
            preferred_audience_locations: [],
            preferred_follower_ranges: [],
            collaboration_types: [],
            avg_campaign_budget_min: null,
            avg_campaign_budget_max: null,
            disclose_avg_budget: false,
            allow_direct_contact: false,
            verification_status: 'pending',
            publication_status: 'draft',
            can_direct_publish: false,
            follower_count: 0,
            rejection_reason: null,
            approved_at: null,
            created_at: now,
            updated_at: now,
          };
    const merged: MarketplaceBrand = { ...base, ...updates, id: userId, updated_at: now };
    if (idx >= 0) store.brands[idx] = merged;
    else store.brands.unshift(merged);
    writeStore(store);
    return merged;
  },

  adminReviewBrand(brandId: string, updates: Partial<MarketplaceBrand>) {
    const store = readStore();
    store.brands = store.brands.map((b) =>
      b.id === brandId
        ? { ...b, ...updates, updated_at: new Date().toISOString(), approved_at: updates.publication_status === 'published' ? new Date().toISOString() : b.approved_at }
        : b
    );
    writeStore(store);
  },

  getPublishedCampaigns(): MarketplaceCampaign[] {
    const store = readStore();
    return store.campaigns
      .filter((c) => c.campaign_status === 'active' && c.approval_status === 'approved')
      .map((c) => attachBrand(c, store.brands));
  },

  getBrandCampaigns(brandId: string): MarketplaceCampaign[] {
    const store = readStore();
    return store.campaigns
      .filter((c) => c.brand_id === brandId && c.approval_status === 'approved' && ['active', 'completed'].includes(c.campaign_status))
      .map((c) => attachBrand(c, store.brands));
  },

  getCampaignById(id: string): MarketplaceCampaign | null {
    const store = readStore();
    const found = store.campaigns.find((c) => c.id === id);
    return found ? attachBrand(found, store.brands) : null;
  },

  getAllCampaigns(): MarketplaceCampaign[] {
    const store = readStore();
    return store.campaigns.map((c) => attachBrand(c, store.brands));
  },

  getBusinessCampaigns(userId?: string | null): MarketplaceCampaign[] {
    const store = readStore();
    const owned = userId ? store.campaigns.filter((c) => c.business_user_id === userId) : [];
    const list = owned.length > 0 ? owned : store.campaigns;
    return list.map((c) => attachBrand(c, store.brands));
  },

  createCampaign(userId: string, input: CreateCampaignInput): MarketplaceCampaign {
    const store = readStore();
    const now = new Date().toISOString();
    const brand = store.brands.find((b) => b.id === userId) || store.brands[0];
    const canPublish = Boolean(brand?.can_direct_publish);
    const status: CampaignStatus =
      input.campaign_status === 'active'
        ? canPublish
          ? 'active'
          : 'pending_approval'
        : input.campaign_status;

    const created: MarketplaceCampaign = {
      id: crypto.randomUUID(),
      campaign_code: `CMP-${Math.random().toString(36).slice(2, 10).toUpperCase()}`,
      brand_id: brand ? brand.id : userId,
      business_user_id: userId,
      title: input.title,
      description: input.description,
      objective: input.objective || null,
      brand_expectations: input.brand_expectations || null,
      product_service_details: input.product_service_details || null,
      target_audience: input.target_audience || null,
      instructions: input.instructions || null,
      category: input.category,
      campaign_type: input.campaign_type,
      cover_image_url: input.cover_image_url || null,
      platforms: input.platforms,
      deliverables: input.deliverables,
      content_guidelines: input.content_guidelines || null,
      compensation_type: input.compensation_type,
      budget_min: input.budget_min,
      budget_max: Math.max(input.budget_min, input.budget_max),
      payment_terms: input.payment_terms || null,
      creator_requirements: input.creator_requirements,
      location: input.location || null,
      city: input.city || null,
      state: input.state || null,
      is_remote: input.is_remote,
      is_pan_india: input.is_pan_india,
      application_start: input.application_start || now,
      application_deadline: input.application_deadline,
      campaign_start: input.campaign_start || null,
      content_submission_deadline: input.content_submission_deadline || null,
      publishing_deadline: input.publishing_deadline || null,
      campaign_end: input.campaign_end || null,
      required_influencer_count: input.required_influencer_count,
      allow_fee_negotiation: input.allow_fee_negotiation,
      allow_all_eligible: input.allow_all_eligible,
      enable_auto_recommendations: input.enable_auto_recommendations,
      show_applicant_count: input.show_applicant_count,
      enable_affiliate_tracking: input.enable_affiliate_tracking,
      terms_and_conditions: input.terms_and_conditions || null,
      is_featured: false,
      campaign_status: status,
      approval_status: status === 'active' ? 'approved' : status === 'pending_approval' ? 'pending' : 'draft',
      rejection_reason: null,
      approved_at: status === 'active' ? now : null,
      applicant_count: 0,
      shortlisted_count: 0,
      accepted_count: 0,
      created_at: now,
      updated_at: now,
    };
    store.campaigns.unshift(created);
    writeStore(store);
    return attachBrand(created, store.brands);
  },

  updateCampaign(campaignId: string, updates: Partial<MarketplaceCampaign>): MarketplaceCampaign {
    const store = readStore();
    const idx = store.campaigns.findIndex((c) => c.id === campaignId);
    if (idx < 0) throw new Error('Campaign not found');
    const updated = { ...store.campaigns[idx], ...updates, updated_at: new Date().toISOString() };
    store.campaigns[idx] = updated;
    writeStore(store);
    return attachBrand(updated, store.brands);
  },

  submitApplication(userId: string, input: SubmitApplicationInput): CampaignApplication {
    const store = readStore();
    const campIdx = store.campaigns.findIndex((c) => c.id === input.campaign_id);
    if (campIdx < 0) throw new Error('Campaign not found.');
    const campaign = store.campaigns[campIdx];
    if (store.applications.some((a) => a.campaign_id === input.campaign_id && a.influencer_user_id === userId)) {
      throw new Error('You have already applied to this campaign.');
    }
    if (campaign.accepted_count >= campaign.required_influencer_count) {
      throw new Error('All creator slots for this campaign have been filled.');
    }
    const now = new Date().toISOString();
    const app: CampaignApplication = {
      id: crypto.randomUUID(),
      campaign_id: input.campaign_id,
      influencer_user_id: userId,
      social_account_id: input.social_account_id || null,
      selected_platform: input.selected_platform,
      social_handle: input.social_handle || null,
      proposed_fee: input.proposed_fee ?? null,
      introduction: input.introduction,
      suitability_note: input.suitability_note,
      additional_message: input.additional_message || null,
      portfolio_urls: input.portfolio_urls,
      confirmed_terms: input.confirmed_terms,
      application_status: 'applied',
      decision_note: null,
      applied_at: now,
      updated_at: now,
    };
    store.applications.unshift(app);
    store.campaigns[campIdx] = { ...campaign, applicant_count: campaign.applicant_count + 1 };
    store.notifications.unshift({
      id: crypto.randomUUID(),
      user_id: campaign.business_user_id,
      type: 'campaign_application',
      title: 'New Campaign Application',
      message: `A creator applied to "${campaign.title}".`,
      is_read: false,
      related_id: app.id,
      related_campaign_id: campaign.id,
      related_application_id: app.id,
      created_at: now,
    });
    writeStore(store);
    return app;
  },

  getInfluencerApplications(userId: string): CampaignApplication[] {
    const store = readStore();
    return store.applications
      .filter((a) => a.influencer_user_id === userId)
      .map((a) => ({
        ...a,
        campaign: (() => {
          const c = store.campaigns.find((x) => x.id === a.campaign_id);
          return c ? attachBrand(c, store.brands) : null;
        })(),
      }));
  },

  getCampaignApplications(campaignId: string): CampaignApplication[] {
    const store = readStore();
    return store.applications.filter((a) => a.campaign_id === campaignId);
  },

  updateApplicationStatus(applicationId: string, status: ApplicationStatus, decisionNote?: string) {
    const store = readStore();
    const idx = store.applications.findIndex((a) => a.id === applicationId);
    if (idx < 0) return;
    const existing = store.applications[idx];
    const campIdx = store.campaigns.findIndex((c) => c.id === existing.campaign_id);
    const campaign = campIdx >= 0 ? store.campaigns[campIdx] : null;
    if (status === 'accepted' && campaign && existing.application_status !== 'accepted') {
      if (campaign.accepted_count >= campaign.required_influencer_count) {
        throw new Error(`Cannot accept more influencers than available slots (${campaign.required_influencer_count}).`);
      }
      const totalDeliv = Math.max(1, campaign.deliverables.reduce((s, d) => s + (d.count || 1), 0));
      store.collaborations.unshift({
        id: crypto.randomUUID(),
        campaign_id: campaign.id,
        application_id: existing.id,
        business_user_id: campaign.business_user_id,
        influencer_user_id: existing.influencer_user_id,
        agreed_amount: existing.proposed_fee ?? Math.max(campaign.budget_min, campaign.budget_max),
        deliverables: campaign.deliverables,
        completed_deliverables_count: 0,
        total_deliverables_count: totalDeliv,
        collaboration_status: 'active',
        payment_status: campaign.compensation_type === 'barter' ? 'paid' : 'pending',
        metrics: {},
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      });
    }
    store.applications[idx] = {
      ...existing,
      application_status: status,
      decision_note: decisionNote ?? existing.decision_note,
      updated_at: new Date().toISOString(),
    };
    if (campaign) {
      const campApps = store.applications.filter((a) => a.campaign_id === campaign.id);
      store.campaigns[campIdx] = {
        ...campaign,
        shortlisted_count: campApps.filter((a) => a.application_status === 'shortlisted').length,
        accepted_count: campApps.filter((a) => a.application_status === 'accepted').length,
      };
    }
    writeStore(store);
  },

  getSavedBrands(userId: string): SavedBrandRecord[] {
    const store = readStore();
    return store.savedBrands
      .filter((s) => s.influencer_user_id === userId)
      .map((s) => ({ ...s, brand: store.brands.find((b) => b.id === s.brand_id) || null }));
  },

  toggleBrandPreference(userId: string, brandId: string, field: 'is_saved' | 'is_following', nextValue: boolean) {
    const store = readStore();
    const idx = store.savedBrands.findIndex((s) => s.influencer_user_id === userId && s.brand_id === brandId);
    if (field === 'is_saved' && nextValue) {
      const currentSaved = store.savedBrands.filter((s) => s.influencer_user_id === userId && s.is_saved && s.brand_id !== brandId).length;
      if (currentSaved >= 5) {
        throw new Error('Creator Free plan allows saving up to 5 brands. Upgrade to Creator Plus or Pro for unlimited saved brands.');
      }
    }
    if (idx < 0) {
      if (!nextValue) return;
      store.savedBrands.unshift({
        id: crypto.randomUUID(),
        influencer_user_id: userId,
        brand_id: brandId,
        is_saved: field === 'is_saved',
        is_following: field === 'is_following',
        created_at: new Date().toISOString(),
      });
    } else {
      const updated = { ...store.savedBrands[idx], [field]: nextValue };
      if (!updated.is_saved && !updated.is_following) {
        store.savedBrands.splice(idx, 1);
      } else {
        store.savedBrands[idx] = updated;
      }
    }
    const brandIdx = store.brands.findIndex((b) => b.id === brandId);
    if (brandIdx >= 0 && field === 'is_following') {
      store.brands[brandIdx] = {
        ...store.brands[brandIdx],
        follower_count: Math.max(0, store.brands[brandIdx].follower_count + (nextValue ? 1 : -1)),
      };
    }
    writeStore(store);
  },

  getSavedCampaigns(userId: string): SavedCampaignRecord[] {
    const store = readStore();
    return store.savedCampaigns
      .filter((s) => s.influencer_user_id === userId)
      .map((s) => {
        const camp = store.campaigns.find((c) => c.id === s.campaign_id);
        return { ...s, campaign: camp ? attachBrand(camp, store.brands) : null };
      });
  },

  toggleSaveCampaign(userId: string, campaignId: string, shouldSave: boolean) {
    const store = readStore();
    if (shouldSave) {
      const current = store.savedCampaigns.filter((s) => s.influencer_user_id === userId).length;
      if (current >= 5) {
        throw new Error('Creator Free plan allows saving up to 5 campaigns. Upgrade to Creator Plus or Pro for unlimited saved campaigns.');
      }
      if (!store.savedCampaigns.some((s) => s.influencer_user_id === userId && s.campaign_id === campaignId)) {
        store.savedCampaigns.unshift({
          id: crypto.randomUUID(),
          influencer_user_id: userId,
          campaign_id: campaignId,
          created_at: new Date().toISOString(),
        });
      }
    } else {
      store.savedCampaigns = store.savedCampaigns.filter(
        (s) => !(s.influencer_user_id === userId && s.campaign_id === campaignId)
      );
    }
    writeStore(store);
  },

  getCollaborations(campaignId?: string): CampaignCollaboration[] {
    const store = readStore();
    return store.collaborations
      .filter((c) => (!campaignId ? true : c.campaign_id === campaignId))
      .map((col) => {
        const camp = store.campaigns.find((c) => c.id === col.campaign_id);
        return { ...col, campaign: camp ? attachBrand(camp, store.brands) : null };
      });
  },

  updateCollaboration(id: string, updates: Partial<CampaignCollaboration>) {
    const store = readStore();
    store.collaborations = store.collaborations.map((c) =>
      c.id === id ? { ...c, ...updates, updated_at: new Date().toISOString() } : c
    );
    writeStore(store);
  },
};
