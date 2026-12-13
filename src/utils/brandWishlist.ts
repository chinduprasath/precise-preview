import type { MarketplaceBrand, MarketplaceCampaign } from '@/types/marketplace';

export const BRAND_WISHLIST_STORAGE_KEY = 'brandWishlist';
export const CAMPAIGN_SAVED_STORAGE_KEY = 'savedCampaignsWishlist';

export interface WishlistedBrand {
  id: string;
  company_name: string;
  logo_url?: string | null;
  industry: string[];
  location?: string | null;
  city?: string | null;
  state?: string | null;
  website?: string | null;
  verification_status?: string | null;
  active_campaigns_count?: number;
  social_links?: {
    instagram?: string;
    facebook?: string;
    youtube?: string;
    twitter?: string;
  };
  saved_at: string;
}

export interface SavedCampaignWishlistItem {
  id: string;
  title: string;
  category: string;
  campaign_type: string;
  cover_image_url?: string | null;
  brand_name: string;
  brand_logo?: string | null;
  brand_verified?: boolean;
  location?: string | null;
  is_remote?: boolean;
  platforms: string[];
  budget_min?: number | null;
  budget_max?: number | null;
  compensation_type?: string | null;
  application_deadline?: string | null;
  campaign_status?: string | null;
  saved_at: string;
}

export function getWishlistedBrands(): WishlistedBrand[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(BRAND_WISHLIST_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveWishlistedBrands(items: WishlistedBrand[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(BRAND_WISHLIST_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function isBrandWishlisted(brandId: string): boolean {
  return getWishlistedBrands().some((b) => b.id === brandId);
}

export function toggleBrandWishlist(brand: MarketplaceBrand): {
  saved: boolean;
  items: WishlistedBrand[];
} {
  const current = getWishlistedBrands();
  const exists = current.some((b) => b.id === brand.id);
  if (exists) {
    const next = current.filter((b) => b.id !== brand.id);
    saveWishlistedBrands(next);
    return { saved: false, items: next };
  }

  const entry: WishlistedBrand = {
    id: brand.id,
    company_name: brand.company_name,
    logo_url: brand.logo_url,
    industry: brand.industry || [],
    location: brand.location,
    city: brand.city,
    state: brand.state,
    website: brand.website,
    verification_status: brand.verification_status,
    active_campaigns_count: brand.active_campaigns_count || 0,
    social_links: brand.social_links || {},
    saved_at: new Date().toISOString(),
  };

  const next = [entry, ...current];
  saveWishlistedBrands(next);
  return { saved: true, items: next };
}

export function removeBrandFromWishlist(brandId: string): WishlistedBrand[] {
  const next = getWishlistedBrands().filter((b) => b.id !== brandId);
  saveWishlistedBrands(next);
  return next;
}

// ============================================================================
// SAVED CAMPAIGNS (INFLUENCER CAMPAIGN MARKETPLACE)
// ============================================================================

export function getSavedCampaignItems(): SavedCampaignWishlistItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(CAMPAIGN_SAVED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCampaignWishlistItems(items: SavedCampaignWishlistItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(CAMPAIGN_SAVED_STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export function toggleCampaignWishlist(campaign: MarketplaceCampaign): {
  saved: boolean;
  items: SavedCampaignWishlistItem[];
} {
  const current = getSavedCampaignItems();
  const exists = current.some((c) => c.id === campaign.id);
  if (exists) {
    const next = current.filter((c) => c.id !== campaign.id);
    saveCampaignWishlistItems(next);
    return { saved: false, items: next };
  }

  const entry: SavedCampaignWishlistItem = {
    id: campaign.id,
    title: campaign.title,
    category: campaign.category,
    campaign_type: campaign.campaign_type,
    cover_image_url: campaign.cover_image_url,
    brand_name: campaign.brand?.company_name || 'Brand Partner',
    brand_logo: campaign.brand?.logo_url || null,
    brand_verified: campaign.brand?.verification_status === 'verified',
    location: campaign.location || null,
    is_remote: campaign.is_remote,
    platforms: campaign.platforms || [],
    budget_min: campaign.budget_min,
    budget_max: campaign.budget_max,
    compensation_type: campaign.compensation_type,
    application_deadline: campaign.application_deadline,
    campaign_status: campaign.campaign_status,
    saved_at: new Date().toISOString(),
  };

  const next = [entry, ...current];
  saveCampaignWishlistItems(next);
  return { saved: true, items: next };
}

export function removeCampaignFromWishlist(campaignId: string): SavedCampaignWishlistItem[] {
  const next = getSavedCampaignItems().filter((c) => c.id !== campaignId);
  saveCampaignWishlistItems(next);
  return next;
}
