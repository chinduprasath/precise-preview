import { supabase } from '@/integrations/supabase/client';
import type {
  ApplicationStatus,
  BrandFilters,
  CampaignApplication,
  CampaignCollaboration,
  CampaignDeliverable,
  CampaignFilters,
  CampaignStatus,
  CreatorEntitlements,
  CreatorRequirements,
  MarketplaceBrand,
  MarketplaceCampaign,
  SavedBrandRecord,
  SavedCampaignRecord,
} from '@/types/marketplace';
import { BUDGET_BRACKETS } from '@/types/marketplace';
import { isMissingSchemaError, localMarketplace } from '@/data/marketplaceStore';

export const DEFAULT_FREE_ENTITLEMENTS: CreatorEntitlements = {
  plan: 'free',
  max_saved_brands: 5,
  max_saved_campaigns: 5,
  advanced_filters: false,
  personalized_recommendations: false,
  match_score: false,
  ai_recommendations: false,
  competitor_insights: false,
  trend_insights: false,
  advanced_analytics: false,
  media_kit_tier: 'basic',
  monthly_promotion_credits: 0,
};

export interface InfluencerContext {
  userId: string;
  location: string | null;
  specializations: string[];
  followersByPlatform: Record<string, number>;
  portfolioUrls: string[];
  socialAccounts: Array<{
    id: string;
    platform: string;
    username: string;
    is_connected: boolean | null;
  }>;
}

const normalizeDeliverables = (raw: unknown): CampaignDeliverable[] => {
  if (!Array.isArray(raw)) return [];
  return raw.map((item: any) => ({
    type: String(item?.type || 'Deliverable'),
    count: Number(item?.count) || 1,
    platform: item?.platform ? String(item.platform) : undefined,
    description: item?.description ? String(item.description) : undefined,
  }));
};

const normalizeRequirements = (raw: unknown): CreatorRequirements => {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, any>;
  return {
    influencer_categories: Array.isArray(obj.influencer_categories) ? obj.influencer_categories : [],
    min_followers: obj.min_followers != null ? Number(obj.min_followers) : null,
    max_followers: obj.max_followers != null ? Number(obj.max_followers) : null,
    min_engagement_rate: obj.min_engagement_rate != null ? Number(obj.min_engagement_rate) : null,
    niches: Array.isArray(obj.niches) ? obj.niches : [],
    languages: Array.isArray(obj.languages) ? obj.languages : [],
    audience_locations: Array.isArray(obj.audience_locations) ? obj.audience_locations : [],
    creator_locations: Array.isArray(obj.creator_locations) ? obj.creator_locations : [],
    demographics: obj.demographics ? String(obj.demographics) : undefined,
    other_criteria: obj.other_criteria ? String(obj.other_criteria) : undefined,
  };
};

export const mapBrandRow = (row: any, activeCampaignCount?: number): MarketplaceBrand => ({
  id: row.id,
  company_name: row.company_name || 'Unnamed Brand',
  logo_url: row.logo_url ?? null,
  cover_image_url: row.cover_image_url ?? null,
  description: row.description ?? null,
  industry: Array.isArray(row.industry) ? row.industry : [],
  website: row.website ?? null,
  social_links: row.social_links && typeof row.social_links === 'object' ? row.social_links : {},
  social_presence: row.social_presence && typeof row.social_presence === 'object' ? row.social_presence : {},
  location: row.location ?? ([row.city, row.state, row.country].filter(Boolean).join(', ') || null),
  city: row.city ?? null,
  state: row.state ?? null,
  country: row.country ?? null,
  products_services: Array.isArray(row.products_services) ? row.products_services : [],
  preferred_categories: Array.isArray(row.preferred_categories) ? row.preferred_categories : [],
  preferred_platforms: Array.isArray(row.preferred_platforms) ? row.preferred_platforms : [],
  preferred_audience_locations: Array.isArray(row.preferred_audience_locations) ? row.preferred_audience_locations : [],
  preferred_follower_ranges: Array.isArray(row.preferred_follower_ranges) ? row.preferred_follower_ranges : [],
  collaboration_types: Array.isArray(row.collaboration_types) ? row.collaboration_types : [],
  avg_campaign_budget_min: row.avg_campaign_budget_min != null ? Number(row.avg_campaign_budget_min) : null,
  avg_campaign_budget_max: row.avg_campaign_budget_max != null ? Number(row.avg_campaign_budget_max) : null,
  disclose_avg_budget: Boolean(row.disclose_avg_budget),
  allow_direct_contact: Boolean(row.allow_direct_contact),
  verification_status: (row.verification_status || 'pending') as MarketplaceBrand['verification_status'],
  publication_status: (row.publication_status || 'draft') as MarketplaceBrand['publication_status'],
  can_direct_publish: Boolean(row.can_direct_publish),
  follower_count: Number(row.follower_count) || 0,
  rejection_reason: row.rejection_reason ?? null,
  approved_at: row.approved_at ?? null,
  created_at: row.created_at ?? null,
  updated_at: row.updated_at ?? null,
  active_campaigns_count: activeCampaignCount ?? row.active_campaigns_count ?? 0,
});

export const mapCampaignRow = (row: any): MarketplaceCampaign => ({
  id: row.id,
  campaign_code: row.campaign_code || row.id?.slice(0, 8)?.toUpperCase(),
  brand_id: row.brand_id,
  business_user_id: row.business_user_id,
  title: row.title,
  description: row.description,
  objective: row.objective ?? null,
  brand_expectations: row.brand_expectations ?? null,
  product_service_details: row.product_service_details ?? null,
  target_audience: row.target_audience ?? null,
  instructions: row.instructions ?? null,
  category: row.category,
  campaign_type: row.campaign_type,
  cover_image_url: row.cover_image_url ?? null,
  platforms: Array.isArray(row.platforms) ? row.platforms : [],
  deliverables: normalizeDeliverables(row.deliverables),
  content_guidelines: row.content_guidelines ?? null,
  compensation_type: row.compensation_type || 'fixed',
  budget_min: Number(row.budget_min) || 0,
  budget_max: Number(row.budget_max) || 0,
  payment_terms: row.payment_terms ?? null,
  creator_requirements: normalizeRequirements(row.creator_requirements),
  location: row.location ?? ([row.city, row.state].filter(Boolean).join(', ') || null),
  city: row.city ?? null,
  state: row.state ?? null,
  is_remote: row.is_remote ?? true,
  is_pan_india: Boolean(row.is_pan_india),
  application_start: row.application_start ?? null,
  application_deadline: row.application_deadline,
  campaign_start: row.campaign_start ?? null,
  content_submission_deadline: row.content_submission_deadline ?? null,
  publishing_deadline: row.publishing_deadline ?? null,
  campaign_end: row.campaign_end ?? null,
  required_influencer_count: Number(row.required_influencer_count) || 1,
  allow_fee_negotiation: Boolean(row.allow_fee_negotiation),
  allow_all_eligible: row.allow_all_eligible ?? true,
  enable_auto_recommendations: row.enable_auto_recommendations ?? true,
  show_applicant_count: row.show_applicant_count ?? true,
  enable_affiliate_tracking: Boolean(row.enable_affiliate_tracking),
  terms_and_conditions: row.terms_and_conditions ?? null,
  is_featured: Boolean(row.is_featured),
  campaign_status: row.campaign_status,
  approval_status: row.approval_status,
  rejection_reason: row.rejection_reason ?? null,
  approved_at: row.approved_at ?? null,
  applicant_count: Number(row.applicant_count) || 0,
  shortlisted_count: Number(row.shortlisted_count) || 0,
  accepted_count: Number(row.accepted_count) || 0,
  created_at: row.created_at,
  updated_at: row.updated_at,
  brand: row.business_profiles ? mapBrandRow(row.business_profiles) : row.brand ?? null,
});

// ============================================================================
// MATCH SCORING (Based purely on profile relevance, never paid plan bias)
// ============================================================================

export const computeBrandMatchScore = (brand: MarketplaceBrand, ctx: InfluencerContext | null): number => {
  if (!ctx) return 75;
  let score = 40;
  const specs = ctx.specializations.map((s) => s.toLowerCase());
  const brandIndustries = [...(brand.industry || []), ...(brand.preferred_categories || [])].map((s) => s.toLowerCase());
  if (specs.some((s) => brandIndustries.some((b) => b.includes(s) || s.includes(b)))) score += 30;
  const creatorPlatforms = Object.keys(ctx.followersByPlatform).map((p) => p.toLowerCase());
  const brandPlatforms = (brand.preferred_platforms || []).map((p) => p.toLowerCase());
  if (brandPlatforms.length === 0 || creatorPlatforms.some((p) => brandPlatforms.includes(p))) score += 15;
  if (ctx.location && brand.location && brand.location.toLowerCase().includes(ctx.location.toLowerCase().split(',')[0].trim())) {
    score += 15;
  }
  return Math.min(99, score);
};

export const computeCampaignMatchScore = (campaign: MarketplaceCampaign, ctx: InfluencerContext | null): number => {
  if (!ctx) return 78;
  let score = 35;
  const specs = ctx.specializations.map((s) => s.toLowerCase());
  const catLower = campaign.category.toLowerCase();
  const reqNiches = (campaign.creator_requirements.niches || []).map((n) => n.toLowerCase());
  if (specs.some((s) => catLower.includes(s) || s.includes(catLower) || reqNiches.some((n) => n.includes(s)))) score += 30;
  const creatorPlatforms = Object.keys(ctx.followersByPlatform).map((p) => p.toLowerCase());
  const campPlatforms = campaign.platforms.map((p) => p.toLowerCase());
  if (campPlatforms.length === 0 || creatorPlatforms.some((p) => campPlatforms.includes(p))) score += 15;
  const maxFollowers = Math.max(0, ...Object.values(ctx.followersByPlatform));
  const minReq = campaign.creator_requirements.min_followers || 0;
  const maxReq = campaign.creator_requirements.max_followers || Number.MAX_SAFE_INTEGER;
  if (maxFollowers >= minReq && maxFollowers <= maxReq) score += 10;
  if (
    campaign.is_remote ||
    campaign.is_pan_india ||
    (ctx.location && campaign.location && campaign.location.toLowerCase().includes(ctx.location.toLowerCase().split(',')[0].trim()))
  ) {
    score += 10;
  }
  return Math.min(99, score);
};

// ============================================================================
// SESSION & CREATOR CONTEXT / ENTITLEMENTS
// ============================================================================

export const getCurrentSessionUser = async () => {
  const { data, error } = await supabase.auth.getSession();
  if (error) return null;
  return data.session?.user ?? null;
};

const getActorId = async (fallback = 'local-demo-user'): Promise<string> => {
  const user = await getCurrentSessionUser();
  return user?.id || fallback;
};

export const fetchInfluencerContext = async (): Promise<InfluencerContext | null> => {
  const user = await getCurrentSessionUser();
  if (!user) return null;

  const [{ data: profile }, { data: accounts }] = await Promise.all([
    supabase
      .from('influencer_profiles')
      .select('location, specialization, followers_count, portfolio_urls')
      .eq('id', user.id)
      .maybeSingle(),
    supabase
      .from('social_accounts')
      .select('id, platform, username, is_connected')
      .eq('user_id', user.id),
  ]);

  const followersObj =
    profile?.followers_count && typeof profile.followers_count === 'object'
      ? (profile.followers_count as Record<string, number>)
      : {};

  return {
    userId: user.id,
    location: profile?.location ?? null,
    specializations: Array.isArray(profile?.specialization) ? profile.specialization : [],
    followersByPlatform: followersObj,
    portfolioUrls: Array.isArray(profile?.portfolio_urls) ? profile.portfolio_urls : [],
    socialAccounts: (accounts || []).map((a) => ({
      id: a.id,
      platform: a.platform,
      username: a.username,
      is_connected: a.is_connected,
    })),
  };
};

export const fetchCreatorEntitlements = async (): Promise<CreatorEntitlements> => {
  const user = await getCurrentSessionUser();
  if (!user) return DEFAULT_FREE_ENTITLEMENTS;

  const { data, error } = await supabase.rpc('get_creator_entitlements', { _user_id: user.id });
  if (error || !data || typeof data !== 'object') return DEFAULT_FREE_ENTITLEMENTS;

  const parsed = data as Record<string, any>;
  return {
    ...DEFAULT_FREE_ENTITLEMENTS,
    ...parsed,
    plan: (parsed.plan || 'free') as CreatorEntitlements['plan'],
  };
};

// ============================================================================
// FILTER & SORT HELPERS (Shared across Supabase + Local Fallback)
// ============================================================================

const applyBrandFiltersAndSort = (
  brands: MarketplaceBrand[],
  filters?: Partial<BrandFilters>,
  influencerCtx?: InfluencerContext | null
): { items: MarketplaceBrand[]; total: number } => {
  let list = brands.map((b) => ({
    ...b,
    match_score: computeBrandMatchScore(b, influencerCtx ?? null),
  }));

  if (filters?.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(
      (b) =>
        b.company_name.toLowerCase().includes(q) ||
        (b.description || '').toLowerCase().includes(q) ||
        (b.location || '').toLowerCase().includes(q) ||
        (b.industry || []).some((i) => i.toLowerCase().includes(q))
    );
  }
  if (filters?.verifiedOnly) {
    list = list.filter((b) => b.verification_status === 'verified');
  }
  if (filters?.location?.trim()) {
    const loc = filters.location.trim().toLowerCase();
    list = list.filter(
      (b) =>
        (b.location || '').toLowerCase().includes(loc) ||
        (b.city || '').toLowerCase().includes(loc) ||
        (b.state || '').toLowerCase().includes(loc)
    );
  }
  if (filters?.industries && filters.industries.length > 0) {
    list = list.filter((b) => (b.industry || []).some((ind) => filters.industries!.includes(ind)));
  }
  if (filters?.collaborationTypes && filters.collaborationTypes.length > 0) {
    list = list.filter((b) => (b.collaboration_types || []).some((ct) => filters.collaborationTypes!.includes(ct)));
  }
  if (filters?.withActiveCampaigns) {
    list = list.filter((b) => (b.active_campaigns_count || 0) > 0);
  }

  const sort = filters?.sort || 'recommended';
  list.sort((a, b) => {
    if (sort === 'most_popular') return (b.follower_count || 0) - (a.follower_count || 0);
    if (sort === 'recently_joined') return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
    if (sort === 'most_active') return (b.active_campaigns_count || 0) - (a.active_campaigns_count || 0);
    if (sort === 'nearby' && influencerCtx?.location) {
      const city = influencerCtx.location.toLowerCase().split(',')[0].trim();
      const aNear = a.location?.toLowerCase().includes(city) ? 1 : 0;
      const bNear = b.location?.toLowerCase().includes(city) ? 1 : 0;
      if (bNear !== aNear) return bNear - aNear;
    }
    return (b.match_score || 0) - (a.match_score || 0);
  });

  const total = list.length;
  const page = filters?.page || 1;
  const pageSize = filters?.pageSize || 12;
  const start = (page - 1) * pageSize;
  return { items: list.slice(start, start + pageSize), total };
};

const applyCampaignFiltersAndSort = (
  campaigns: MarketplaceCampaign[],
  filters?: Partial<CampaignFilters>,
  influencerCtx?: InfluencerContext | null
): { items: MarketplaceCampaign[]; allMatching: MarketplaceCampaign[]; total: number } => {
  const now = Date.now();
  let list = campaigns.map((c) => ({
    ...c,
    match_score: computeCampaignMatchScore(c, influencerCtx ?? null),
  }));

  if (filters?.applicationOpenOnly !== false) {
    list = list.filter((c) => new Date(c.application_deadline).getTime() >= now);
  }
  if (filters?.search?.trim()) {
    const q = filters.search.trim().toLowerCase();
    list = list.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q) ||
        c.campaign_code.toLowerCase().includes(q) ||
        (c.brand?.company_name || '').toLowerCase().includes(q)
    );
  }
  if (filters?.categories && filters.categories.length > 0) {
    list = list.filter((c) => filters.categories!.includes(c.category));
  }
  if (filters?.collaborationTypes && filters.collaborationTypes.length > 0) {
    list = list.filter((c) => filters.collaborationTypes!.includes(c.campaign_type));
  }
  if (filters?.platforms && filters.platforms.length > 0) {
    list = list.filter((c) => c.platforms.some((p) => filters.platforms!.includes(p)));
  }
  if (filters?.workMode === 'remote') {
    list = list.filter((c) => c.is_remote);
  } else if (filters?.workMode === 'on_location') {
    list = list.filter((c) => !c.is_remote);
  }
  if (filters?.locationType === 'pan_india') {
    list = list.filter((c) => c.is_pan_india);
  } else if (filters?.locationQuery?.trim()) {
    const loc = filters.locationQuery.trim().toLowerCase();
    list = list.filter(
      (c) =>
        (c.location || '').toLowerCase().includes(loc) ||
        (c.city || '').toLowerCase().includes(loc) ||
        (c.state || '').toLowerCase().includes(loc)
    );
  }
  if (filters?.verifiedBrandsOnly) {
    list = list.filter((c) => c.brand?.verification_status === 'verified');
  }
  if (filters?.newCampaignsOnly) {
    const sevenDaysAgo = now - 7 * 86_400_000;
    list = list.filter((c) => new Date(c.created_at).getTime() >= sevenDaysAgo);
  }
  if (filters?.closingSoonOnly) {
    const fiveDaysAhead = now + 5 * 86_400_000;
    list = list.filter((c) => {
      const dl = new Date(c.application_deadline).getTime();
      return dl >= now && dl <= fiveDaysAhead;
    });
  }
  if (filters?.myPreferredCategoriesOnly && influencerCtx?.specializations.length) {
    const specs = influencerCtx.specializations.map((s) => s.toLowerCase());
    list = list.filter((c) => specs.some((s) => c.category.toLowerCase().includes(s) || s.includes(c.category.toLowerCase())));
  }
  if (filters?.budgetBrackets && filters.budgetBrackets.length > 0) {
    const selectedRanges = BUDGET_BRACKETS.filter((b) => filters.budgetBrackets!.includes(b.value));
    list = list.filter((c) => {
      const effectiveBudget = Math.max(c.budget_min, c.budget_max);
      return selectedRanges.some((r) => effectiveBudget >= r.min && effectiveBudget <= r.max);
    });
  }
  if (filters?.influencerCategories && filters.influencerCategories.length > 0) {
    list = list.filter((c) => {
      const reqCats = c.creator_requirements.influencer_categories || [];
      if (reqCats.length === 0) return true;
      return reqCats.some((cat) => filters.influencerCategories!.includes(cat));
    });
  }
  if (filters?.locationType === 'nearby' && influencerCtx?.location) {
    const city = influencerCtx.location.toLowerCase().split(',')[0].trim();
    list = list.filter((c) => c.location?.toLowerCase().includes(city) || c.city?.toLowerCase().includes(city));
  }

  const sort = filters?.sort || 'recommended';
  list.sort((a, b) => {
    if (sort === 'latest') return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    if (sort === 'highest_budget') return Math.max(b.budget_max, b.budget_min) - Math.max(a.budget_max, a.budget_min);
    if (sort === 'closing_soon') return new Date(a.application_deadline).getTime() - new Date(b.application_deadline).getTime();
    return (b.match_score || 0) - (a.match_score || 0);
  });

  const total = list.length;
  const page = filters?.page || 1;
  const pageSize = filters?.pageSize || 12;
  const start = (page - 1) * pageSize;
  return { items: list.slice(start, start + pageSize), allMatching: list, total };
};

// ============================================================================
// BRAND MARKETPLACE QUERIES
// ============================================================================

export const fetchPublishedBrands = async (
  filters?: Partial<BrandFilters>,
  influencerCtx?: InfluencerContext | null
): Promise<{ items: MarketplaceBrand[]; total: number }> => {
  const { data: brandRows, error } = await supabase
    .from('business_profiles')
    .select('*')
    .eq('publication_status', 'published')
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingSchemaError(error)) {
      return applyBrandFiltersAndSort(localMarketplace.getPublishedBrands(), filters, influencerCtx);
    }
    throw error;
  }

  if (!brandRows || brandRows.length === 0) {
    return applyBrandFiltersAndSort(localMarketplace.getPublishedBrands(), filters, influencerCtx);
  }

  const brandIds = brandRows.map((b) => b.id);
  const activeCountMap: Record<string, number> = {};

  if (brandIds.length > 0) {
    const { data: activeCampaigns, error: campErr } = await supabase
      .from('campaigns')
      .select('brand_id')
      .in('brand_id', brandIds)
      .eq('campaign_status', 'active')
      .eq('approval_status', 'approved')
      .gte('application_deadline', new Date().toISOString());

    if (!campErr) {
      for (const c of activeCampaigns || []) {
        activeCountMap[c.brand_id] = (activeCountMap[c.brand_id] || 0) + 1;
      }
    }
  }

  const mapped = (brandRows || []).map((row) => mapBrandRow(row, activeCountMap[row.id] || 0));
  return applyBrandFiltersAndSort(mapped, filters, influencerCtx);
};

export const fetchBrandById = async (brandId: string): Promise<MarketplaceBrand | null> => {
  const { data, error } = await supabase.from('business_profiles').select('*').eq('id', brandId).maybeSingle();
  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.getBrandById(brandId);
    throw error;
  }
  if (!data) return localMarketplace.getBrandById(brandId);

  const { count, error: campErr } = await supabase
    .from('campaigns')
    .select('id', { count: 'exact', head: true })
    .eq('brand_id', brandId)
    .eq('campaign_status', 'active')
    .eq('approval_status', 'approved')
    .gte('application_deadline', new Date().toISOString());

  if (campErr && isMissingSchemaError(campErr)) {
    return localMarketplace.getBrandById(brandId);
  }
  return mapBrandRow(data, count || 0);
};

export const fetchOwnBrandProfile = async (): Promise<MarketplaceBrand | null> => {
  const user = await getCurrentSessionUser();
  const actorId = user?.id || '11111111-1111-4111-8111-111111111101';
  if (!user) return localMarketplace.getBrandById(actorId);
  return fetchBrandById(user.id);
};

export const upsertOwnBrandProfile = async (
  updates: Partial<MarketplaceBrand> & { company_name: string }
): Promise<MarketplaceBrand> => {
  const actorId = await getActorId('11111111-1111-4111-8111-111111111101');
  const payload = {
    id: actorId,
    company_name: updates.company_name,
    description: updates.description ?? null,
    logo_url: updates.logo_url ?? null,
    cover_image_url: updates.cover_image_url ?? null,
    industry: updates.industry ?? [],
    website: updates.website ?? null,
    social_links: (updates.social_links ?? {}) as any,
    location: updates.location ?? null,
    city: updates.city ?? null,
    state: updates.state ?? null,
    country: updates.country ?? 'India',
    products_services: updates.products_services ?? [],
    preferred_categories: updates.preferred_categories ?? [],
    preferred_platforms: updates.preferred_platforms ?? [],
    preferred_audience_locations: updates.preferred_audience_locations ?? [],
    preferred_follower_ranges: updates.preferred_follower_ranges ?? [],
    collaboration_types: updates.collaboration_types ?? [],
    avg_campaign_budget_min: updates.avg_campaign_budget_min ?? null,
    avg_campaign_budget_max: updates.avg_campaign_budget_max ?? null,
    disclose_avg_budget: updates.disclose_avg_budget ?? false,
    allow_direct_contact: updates.allow_direct_contact ?? false,
    ...(updates.publication_status ? { publication_status: updates.publication_status } : {}),
  };

  const { data, error } = await supabase
    .from('business_profiles')
    .upsert(payload, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) {
    if (isMissingSchemaError(error)) {
      return localMarketplace.upsertBrand(actorId, updates);
    }
    throw error;
  }
  return mapBrandRow(data);
};

// ============================================================================
// CAMPAIGN MARKETPLACE QUERIES
// ============================================================================

export const fetchPublishedCampaigns = async (
  filters?: Partial<CampaignFilters>,
  influencerCtx?: InfluencerContext | null
): Promise<{ items: MarketplaceCampaign[]; allMatching: MarketplaceCampaign[]; total: number }> => {
  const { data, error } = await supabase
    .from('campaigns')
    .select('*, business_profiles(*)')
    .eq('campaign_status', 'active')
    .eq('approval_status', 'approved')
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingSchemaError(error)) {
      return applyCampaignFiltersAndSort(localMarketplace.getPublishedCampaigns(), filters, influencerCtx);
    }
    throw error;
  }

  if (!data || data.length === 0) {
    return applyCampaignFiltersAndSort(localMarketplace.getPublishedCampaigns(), filters, influencerCtx);
  }

  const mapped = data.map(mapCampaignRow);
  return applyCampaignFiltersAndSort(mapped, filters, influencerCtx);
};

export const fetchBrandCampaigns = async (brandId: string): Promise<MarketplaceCampaign[]> => {
  const { data, error } = await supabase
    .from('campaigns')
    .select('*, business_profiles(*)')
    .eq('brand_id', brandId)
    .eq('approval_status', 'approved')
    .in('campaign_status', ['active', 'completed'])
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.getBrandCampaigns(brandId);
    throw error;
  }
  if (!data || data.length === 0) {
    return localMarketplace.getBrandCampaigns(brandId);
  }
  return data.map(mapCampaignRow);
};

export const fetchCampaignById = async (campaignId: string): Promise<MarketplaceCampaign | null> => {
  const { data, error } = await supabase
    .from('campaigns')
    .select('*, business_profiles(*)')
    .eq('id', campaignId)
    .maybeSingle();

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.getCampaignById(campaignId);
    throw error;
  }
  return data ? mapCampaignRow(data) : localMarketplace.getCampaignById(campaignId);
};

// ============================================================================
// BUSINESS CAMPAIGN MANAGEMENT
// ============================================================================

export const fetchBusinessCampaigns = async (): Promise<MarketplaceCampaign[]> => {
  const user = await getCurrentSessionUser();
  if (!user) return localMarketplace.getBusinessCampaigns(null);

  const { data, error } = await supabase
    .from('campaigns')
    .select('*, business_profiles(*)')
    .eq('business_user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.getBusinessCampaigns(user.id);
    throw error;
  }
  return (data || []).map(mapCampaignRow);
};

export interface CreateCampaignInput {
  title: string;
  description: string;
  objective?: string;
  brand_expectations?: string;
  product_service_details?: string;
  target_audience?: string;
  instructions?: string;
  category: string;
  campaign_type: MarketplaceCampaign['campaign_type'];
  cover_image_url?: string;
  platforms: string[];
  deliverables: CampaignDeliverable[];
  content_guidelines?: string;
  compensation_type: MarketplaceCampaign['compensation_type'];
  budget_min: number;
  budget_max: number;
  payment_terms?: string;
  creator_requirements: CreatorRequirements;
  location?: string;
  city?: string;
  state?: string;
  is_remote: boolean;
  is_pan_india: boolean;
  application_start?: string | null;
  application_deadline: string;
  campaign_start?: string | null;
  content_submission_deadline?: string | null;
  publishing_deadline?: string | null;
  campaign_end?: string | null;
  required_influencer_count: number;
  allow_fee_negotiation: boolean;
  allow_all_eligible: boolean;
  enable_auto_recommendations: boolean;
  show_applicant_count: boolean;
  enable_affiliate_tracking: boolean;
  terms_and_conditions?: string;
  campaign_status: 'draft' | 'pending_approval' | 'active';
}

export const createBusinessCampaign = async (input: CreateCampaignInput): Promise<MarketplaceCampaign> => {
  const actorId = await getActorId('11111111-1111-4111-8111-111111111101');
  const user = await getCurrentSessionUser();
  if (!user) return localMarketplace.createCampaign(actorId, input);

  const { data: existingBrand, error: brandErr } = await supabase
    .from('business_profiles')
    .select('id, can_direct_publish')
    .eq('id', user.id)
    .maybeSingle();

  if (brandErr && isMissingSchemaError(brandErr)) {
    return localMarketplace.createCampaign(actorId, input);
  }

  if (!existingBrand) {
    const defaultName =
      user.user_metadata?.company_name || user.user_metadata?.first_name || user.email?.split('@')[0] || 'My Brand';
    await supabase.from('business_profiles').insert({
      id: user.id,
      company_name: defaultName,
      publication_status: 'draft',
    });
  }

  const { data, error } = await supabase
    .from('campaigns')
    .insert({
      brand_id: user.id,
      business_user_id: user.id,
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
      deliverables: input.deliverables as any,
      content_guidelines: input.content_guidelines || null,
      compensation_type: input.compensation_type,
      budget_min: input.budget_min,
      budget_max: Math.max(input.budget_min, input.budget_max),
      payment_terms: input.payment_terms || null,
      creator_requirements: input.creator_requirements as any,
      location: input.location || null,
      city: input.city || null,
      state: input.state || null,
      is_remote: input.is_remote,
      is_pan_india: input.is_pan_india,
      application_start: input.application_start || new Date().toISOString(),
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
      campaign_status: input.campaign_status,
      approval_status:
        input.campaign_status === 'active'
          ? 'approved'
          : input.campaign_status === 'pending_approval'
            ? 'pending'
            : 'draft',
    })
    .select('*, business_profiles(*)')
    .single();

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.createCampaign(actorId, input);
    throw error;
  }
  return mapCampaignRow(data);
};

export const updateBusinessCampaign = async (
  campaignId: string,
  input: Partial<CreateCampaignInput>
): Promise<MarketplaceCampaign> => {
  const payload: Record<string, any> = { ...input };
  if (input.deliverables) payload.deliverables = input.deliverables as any;
  if (input.creator_requirements) payload.creator_requirements = input.creator_requirements as any;

  const { data, error } = await supabase
    .from('campaigns')
    .update(payload)
    .eq('id', campaignId)
    .select('*, business_profiles(*)')
    .single();

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.updateCampaign(campaignId, input as any);
    throw error;
  }
  return mapCampaignRow(data);
};

export const updateBusinessCampaignStatus = async (
  campaignId: string,
  status: CampaignStatus
): Promise<MarketplaceCampaign> => {
  const { data, error } = await supabase
    .from('campaigns')
    .update({ campaign_status: status })
    .eq('id', campaignId)
    .select('*, business_profiles(*)')
    .single();

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.updateCampaign(campaignId, { campaign_status: status });
    throw error;
  }
  return mapCampaignRow(data);
};

export const duplicateBusinessCampaign = async (campaign: MarketplaceCampaign): Promise<MarketplaceCampaign> => {
  return createBusinessCampaign({
    title: `${campaign.title} (Copy)`,
    description: campaign.description,
    objective: campaign.objective || undefined,
    brand_expectations: campaign.brand_expectations || undefined,
    product_service_details: campaign.product_service_details || undefined,
    target_audience: campaign.target_audience || undefined,
    instructions: campaign.instructions || undefined,
    category: campaign.category,
    campaign_type: campaign.campaign_type,
    cover_image_url: campaign.cover_image_url || undefined,
    platforms: campaign.platforms,
    deliverables: campaign.deliverables,
    content_guidelines: campaign.content_guidelines || undefined,
    compensation_type: campaign.compensation_type,
    budget_min: campaign.budget_min,
    budget_max: campaign.budget_max,
    payment_terms: campaign.payment_terms || undefined,
    creator_requirements: campaign.creator_requirements,
    location: campaign.location || undefined,
    city: campaign.city || undefined,
    state: campaign.state || undefined,
    is_remote: campaign.is_remote,
    is_pan_india: campaign.is_pan_india,
    application_start: new Date().toISOString(),
    application_deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
    campaign_start: campaign.campaign_start,
    content_submission_deadline: campaign.content_submission_deadline,
    publishing_deadline: campaign.publishing_deadline,
    campaign_end: campaign.campaign_end,
    required_influencer_count: campaign.required_influencer_count,
    allow_fee_negotiation: campaign.allow_fee_negotiation,
    allow_all_eligible: campaign.allow_all_eligible,
    enable_auto_recommendations: campaign.enable_auto_recommendations,
    show_applicant_count: campaign.show_applicant_count,
    enable_affiliate_tracking: campaign.enable_affiliate_tracking,
    terms_and_conditions: campaign.terms_and_conditions || undefined,
    campaign_status: 'draft',
  });
};

// ============================================================================
// APPLICATIONS & COLLABORATIONS
// ============================================================================

export interface SubmitApplicationInput {
  campaign_id: string;
  social_account_id?: string | null;
  selected_platform: string;
  social_handle?: string;
  proposed_fee?: number | null;
  introduction: string;
  suitability_note: string;
  additional_message?: string;
  portfolio_urls: string[];
  confirmed_terms: boolean;
}

export const submitCampaignApplication = async (
  input: SubmitApplicationInput
): Promise<CampaignApplication> => {
  const actorId = await getActorId('local-influencer-user');
  const user = await getCurrentSessionUser();
  if (!user) return localMarketplace.submitApplication(actorId, input);

  const { data, error } = await supabase
    .from('campaign_applications')
    .insert({
      campaign_id: input.campaign_id,
      influencer_user_id: user.id,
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
    })
    .select('*')
    .single();

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.submitApplication(actorId, input);
    if (error.code === '23505') throw new Error('You have already applied to this campaign.');
    throw error;
  }

  return data as unknown as CampaignApplication;
};

export const fetchInfluencerApplications = async (): Promise<CampaignApplication[]> => {
  const actorId = await getActorId('local-influencer-user');
  const user = await getCurrentSessionUser();
  if (!user) return localMarketplace.getInfluencerApplications(actorId);

  const { data, error } = await supabase
    .from('campaign_applications')
    .select('*, campaigns(*, business_profiles(*))')
    .eq('influencer_user_id', user.id)
    .order('applied_at', { ascending: false });

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.getInfluencerApplications(actorId);
    throw error;
  }

  return (data || []).map((row: any) => ({
    ...row,
    portfolio_urls: Array.isArray(row.portfolio_urls) ? row.portfolio_urls : [],
    campaign: row.campaigns ? mapCampaignRow(row.campaigns) : null,
  }));
};

export const withdrawCampaignApplication = async (applicationId: string): Promise<void> => {
  const { error } = await supabase
    .from('campaign_applications')
    .update({ application_status: 'withdrawn' })
    .eq('id', applicationId);

  if (error) {
    if (isMissingSchemaError(error)) {
      localMarketplace.updateApplicationStatus(applicationId, 'withdrawn');
      return;
    }
    throw error;
  }
};

export const fetchCampaignApplications = async (campaignId: string): Promise<CampaignApplication[]> => {
  const { data, error } = await supabase
    .from('campaign_applications')
    .select('*, user_profiles:influencer_user_id(id, first_name, last_name, email, profile_image_url)')
    .eq('campaign_id', campaignId)
    .order('applied_at', { ascending: false });

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.getCampaignApplications(campaignId);
    throw error;
  }

  const influencerIds = (data || []).map((r: any) => r.influencer_user_id);
  const profileMap: Record<string, any> = {};

  if (influencerIds.length > 0) {
    const { data: profiles } = await supabase
      .from('influencer_profiles')
      .select('id, bio, location, specialization, followers_count, engagement_rate, portfolio_urls, social_links, is_verified')
      .in('id', influencerIds);

    for (const p of profiles || []) profileMap[p.id] = p;
  }

  return (data || []).map((row: any) => ({
    ...row,
    portfolio_urls: Array.isArray(row.portfolio_urls) ? row.portfolio_urls : [],
    influencer_user: row.user_profiles || null,
    influencer_profile: profileMap[row.influencer_user_id] || null,
  }));
};

export const updateApplicationStatus = async (
  applicationId: string,
  status: ApplicationStatus,
  decisionNote?: string
): Promise<void> => {
  const { error } = await supabase
    .from('campaign_applications')
    .update({
      application_status: status,
      ...(decisionNote !== undefined ? { decision_note: decisionNote } : {}),
    })
    .eq('id', applicationId);

  if (error) {
    if (isMissingSchemaError(error)) {
      localMarketplace.updateApplicationStatus(applicationId, status, decisionNote);
      return;
    }
    throw error;
  }
};

export const fetchCampaignCollaborations = async (campaignId?: string): Promise<CampaignCollaboration[]> => {
  let query = supabase
    .from('campaign_collaborations')
    .select('*, campaigns(*, business_profiles(*))')
    .order('created_at', { ascending: false });

  if (campaignId) query = query.eq('campaign_id', campaignId);

  const { data, error } = await query;
  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.getCollaborations(campaignId);
    throw error;
  }

  const influencerIds = (data || []).map((c: any) => c.influencer_user_id);
  const userMap: Record<string, any> = {};
  if (influencerIds.length > 0) {
    const { data: users } = await supabase
      .from('user_profiles')
      .select('id, first_name, last_name, profile_image_url')
      .in('id', influencerIds);
    for (const u of users || []) userMap[u.id] = u;
  }

  return (data || []).map((row: any) => ({
    ...row,
    agreed_amount: Number(row.agreed_amount) || 0,
    deliverables: normalizeDeliverables(row.deliverables),
    metrics: row.metrics && typeof row.metrics === 'object' ? row.metrics : {},
    campaign: row.campaigns ? mapCampaignRow(row.campaigns) : null,
    influencer_user: userMap[row.influencer_user_id] || null,
  }));
};

export const updateCollaborationRecord = async (
  collaborationId: string,
  updates: Partial<
    Pick<
      CampaignCollaboration,
      'completed_deliverables_count' | 'collaboration_status' | 'payment_status' | 'metrics'
    >
  >
): Promise<void> => {
  const { error } = await supabase
    .from('campaign_collaborations')
    .update(updates as any)
    .eq('id', collaborationId);

  if (error) {
    if (isMissingSchemaError(error)) {
      localMarketplace.updateCollaboration(collaborationId, updates);
      return;
    }
    throw error;
  }
};

// ============================================================================
// SAVED BRANDS & SAVED CAMPAIGNS
// ============================================================================

const isFallbackSaveError = (error: any): boolean => {
  if (!error) return false;
  if (isMissingSchemaError(error)) return true;
  const code = String(error.code || '');
  const msg = String(error.message || '').toLowerCase();
  return (
    code === '23503' || // foreign key constraint (e.g. demo user without influencer_profiles row)
    code === '42501' || // RLS policy restriction
    code === '22P02' || // invalid uuid syntax for local/mock IDs
    msg.includes('foreign key constraint') ||
    msg.includes('row-level security')
  );
};

export const fetchSavedBrands = async (): Promise<SavedBrandRecord[]> => {
  const actorId = await getActorId('local-influencer-user');
  const localRows = localMarketplace.getSavedBrands(actorId);
  const user = await getCurrentSessionUser();
  if (!user) return localRows;

  const { data, error } = await supabase
    .from('saved_brands')
    .select('*, business_profiles(*)')
    .eq('influencer_user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    if (isFallbackSaveError(error)) return localRows;
    throw error;
  }

  const dbRows: SavedBrandRecord[] = (data || []).map((row: any) => ({
    id: row.id,
    influencer_user_id: row.influencer_user_id,
    brand_id: row.brand_id,
    is_following: Boolean(row.is_following),
    is_saved: Boolean(row.is_saved),
    created_at: row.created_at,
    brand: row.business_profiles ? mapBrandRow(row.business_profiles) : null,
  }));

  const merged = new Map<string, SavedBrandRecord>();
  dbRows.forEach((r) => merged.set(r.brand_id, r));
  localRows.forEach((r) => {
    if (!merged.has(r.brand_id)) merged.set(r.brand_id, r);
  });
  return Array.from(merged.values());
};

export const toggleBrandPreference = async (
  brandId: string,
  field: 'is_saved' | 'is_following',
  nextValue: boolean
): Promise<void> => {
  const actorId = await getActorId('local-influencer-user');
  const user = await getCurrentSessionUser();
  if (!user) {
    localMarketplace.toggleBrandPreference(actorId, brandId, field, nextValue);
    return;
  }

  const { data: existing, error: fetchErr } = await supabase
    .from('saved_brands')
    .select('*')
    .eq('influencer_user_id', user.id)
    .eq('brand_id', brandId)
    .maybeSingle();

  if (fetchErr) {
    if (isFallbackSaveError(fetchErr)) {
      localMarketplace.toggleBrandPreference(actorId, brandId, field, nextValue);
      return;
    }
    throw fetchErr;
  }

  if (!existing) {
    if (!nextValue) {
      localMarketplace.toggleBrandPreference(actorId, brandId, field, nextValue);
      return;
    }
    const { error } = await supabase.from('saved_brands').insert({
      influencer_user_id: user.id,
      brand_id: brandId,
      is_saved: field === 'is_saved',
      is_following: field === 'is_following',
    });
    if (error) {
      if (isFallbackSaveError(error)) {
        localMarketplace.toggleBrandPreference(actorId, brandId, field, nextValue);
        return;
      }
      throw error;
    }
    localMarketplace.toggleBrandPreference(actorId, brandId, field, nextValue);
    return;
  }

  const updatedSaved = field === 'is_saved' ? nextValue : existing.is_saved;
  const updatedFollowing = field === 'is_following' ? nextValue : existing.is_following;

  if (!updatedSaved && !updatedFollowing) {
    const { error } = await supabase.from('saved_brands').delete().eq('id', existing.id);
    if (error && !isFallbackSaveError(error)) throw error;
  } else {
    const { error } = await supabase
      .from('saved_brands')
      .update({ is_saved: updatedSaved, is_following: updatedFollowing })
      .eq('id', existing.id);
    if (error && !isFallbackSaveError(error)) throw error;
  }
  localMarketplace.toggleBrandPreference(actorId, brandId, field, nextValue);
};

export const fetchSavedCampaigns = async (): Promise<SavedCampaignRecord[]> => {
  const actorId = await getActorId('local-influencer-user');
  const localRows = localMarketplace.getSavedCampaigns(actorId);
  const user = await getCurrentSessionUser();
  if (!user) return localRows;

  const { data, error } = await supabase
    .from('saved_campaigns')
    .select('*, campaigns(*, business_profiles(*))')
    .eq('influencer_user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) {
    if (isFallbackSaveError(error)) return localRows;
    throw error;
  }

  const dbRows: SavedCampaignRecord[] = (data || []).map((row: any) => ({
    id: row.id,
    influencer_user_id: row.influencer_user_id,
    campaign_id: row.campaign_id,
    created_at: row.created_at,
    campaign: row.campaigns ? mapCampaignRow(row.campaigns) : null,
  }));

  const merged = new Map<string, SavedCampaignRecord>();
  dbRows.forEach((r) => merged.set(r.campaign_id, r));
  localRows.forEach((r) => {
    if (!merged.has(r.campaign_id)) merged.set(r.campaign_id, r);
  });
  return Array.from(merged.values());
};

export const toggleSaveCampaign = async (campaignId: string, shouldSave: boolean): Promise<void> => {
  const actorId = await getActorId('local-influencer-user');
  const user = await getCurrentSessionUser();
  if (!user) {
    localMarketplace.toggleSaveCampaign(actorId, campaignId, shouldSave);
    return;
  }

  if (shouldSave) {
    const { error } = await supabase.from('saved_campaigns').insert({
      influencer_user_id: user.id,
      campaign_id: campaignId,
    });
    if (error) {
      if (isFallbackSaveError(error) || error.code === '23505') {
        localMarketplace.toggleSaveCampaign(actorId, campaignId, shouldSave);
        return;
      }
      throw error;
    }
    localMarketplace.toggleSaveCampaign(actorId, campaignId, shouldSave);
  } else {
    const { error } = await supabase
      .from('saved_campaigns')
      .delete()
      .eq('influencer_user_id', user.id)
      .eq('campaign_id', campaignId);
    if (error && !isFallbackSaveError(error)) {
      throw error;
    }
    localMarketplace.toggleSaveCampaign(actorId, campaignId, shouldSave);
  }
};

export const submitCampaignReport = async (
  campaignId: string,
  reason: string,
  details?: string
): Promise<void> => {
  const user = await getCurrentSessionUser();
  if (!user) return;
  const { error } = await supabase.from('campaign_reports').insert({
    campaign_id: campaignId,
    reporter_user_id: user.id,
    reason,
    details: details || null,
  });
  if (error && !isMissingSchemaError(error)) throw error;
};

// ============================================================================
// ADMIN APPROVALS
// ============================================================================

export const fetchAdminBrandsForReview = async (): Promise<MarketplaceBrand[]> => {
  const { data, error } = await supabase
    .from('business_profiles')
    .select('*')
    .order('updated_at', { ascending: false });

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.getAllBrands();
    throw error;
  }
  const rows = (data || []).map((row) => mapBrandRow(row));
  return rows.length > 0 ? rows : localMarketplace.getAllBrands();
};

export const adminReviewBrand = async (
  brandId: string,
  updates: {
    publication_status?: MarketplaceBrand['publication_status'];
    verification_status?: MarketplaceBrand['verification_status'];
    can_direct_publish?: boolean;
    rejection_reason?: string | null;
  }
): Promise<void> => {
  const { error } = await supabase.from('business_profiles').update(updates).eq('id', brandId);
  if (error) {
    if (isMissingSchemaError(error)) {
      localMarketplace.adminReviewBrand(brandId, updates);
      return;
    }
    throw error;
  }
};

export const fetchAdminCampaignsForReview = async (): Promise<MarketplaceCampaign[]> => {
  const { data, error } = await supabase
    .from('campaigns')
    .select('*, business_profiles(*)')
    .order('created_at', { ascending: false });

  if (error) {
    if (isMissingSchemaError(error)) return localMarketplace.getAllCampaigns();
    throw error;
  }
  const rows = (data || []).map(mapCampaignRow);
  return rows.length > 0 ? rows : localMarketplace.getAllCampaigns();
};

export const adminReviewCampaign = async (
  campaignId: string,
  updates: {
    approval_status: MarketplaceCampaign['approval_status'];
    campaign_status?: CampaignStatus;
    is_featured?: boolean;
    rejection_reason?: string | null;
  }
): Promise<void> => {
  const { error } = await supabase.from('campaigns').update(updates).eq('id', campaignId);
  if (error) {
    if (isMissingSchemaError(error)) {
      localMarketplace.updateCampaign(campaignId, updates);
      return;
    }
    throw error;
  }
};

// ============================================================================
// NOTIFICATIONS
// ============================================================================

export interface AppNotification {
  id: string;
  user_id: string;
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  related_id: string | null;
  related_campaign_id: string | null;
  related_application_id: string | null;
  created_at: string;
}

export const fetchUserNotifications = async (): Promise<AppNotification[]> => {
  const user = await getCurrentSessionUser();
  if (!user) return [];

  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })
    .limit(100);

  if (error) {
    if (isMissingSchemaError(error)) return [];
    throw error;
  }
  return (data || []).map((n: any) => ({
    ...n,
    is_read: Boolean(n.is_read),
    created_at: n.created_at || new Date().toISOString(),
  }));
};

export const markNotificationRead = async (notificationId: string): Promise<void> => {
  const { error } = await supabase.from('notifications').update({ is_read: true }).eq('id', notificationId);
  if (error && !isMissingSchemaError(error)) throw error;
};

export const markAllNotificationsRead = async (): Promise<void> => {
  const user = await getCurrentSessionUser();
  if (!user) return;
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('user_id', user.id)
    .eq('is_read', false);
  if (error && !isMissingSchemaError(error)) throw error;
};

export const deleteUserNotification = async (notificationId: string): Promise<void> => {
  const { error } = await supabase.from('notifications').delete().eq('id', notificationId);
  if (error && !isMissingSchemaError(error)) throw error;
};
