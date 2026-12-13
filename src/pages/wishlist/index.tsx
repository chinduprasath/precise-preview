import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Bookmark,
  Heart,
  Instagram,
  Facebook,
  Youtube,
  Twitter,
  Search,
  MapPin,
  Building2,
  ExternalLink,
  CheckCircle2,
  Megaphone,
  Calendar,
  Globe,
  Layers,
} from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Influencer } from '@/types/location';
import {
  getSavedCampaignItems,
  getWishlistedBrands,
  removeBrandFromWishlist,
  removeCampaignFromWishlist,
  SavedCampaignWishlistItem,
  WishlistedBrand,
} from '@/utils/brandWishlist';
import {
  usePublishedBrands,
  usePublishedCampaigns,
  useSavedBrands,
  useSavedCampaigns,
  useToggleBrandPreference,
  useToggleSaveCampaign,
} from '@/hooks/useMarketplace';
import { useToast } from '@/hooks/use-toast';

const formatBudgetDisplay = (item: SavedCampaignWishlistItem): string => {
  const min = item.budget_min ?? 0;
  const max = item.budget_max ?? 0;
  if (min > 0 && max > 0 && min !== max) {
    return `₹${min.toLocaleString('en-IN')} – ₹${max.toLocaleString('en-IN')}`;
  }
  if (min > 0) return `₹${min.toLocaleString('en-IN')}`;
  if (max > 0) return `₹${max.toLocaleString('en-IN')}`;
  return item.campaign_type === 'barter' ? 'Barter Collaboration' : 'Flexible';
};

const WishlistPage = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const userType = localStorage.getItem('userType') || 'business';
  const isInfluencer = userType === 'influencer';

  const [wishlistInfluencers, setWishlistInfluencers] = useState<Influencer[]>([]);
  const [localBrands, setLocalBrands] = useState<WishlistedBrand[]>(() => getWishlistedBrands());
  const [localCampaigns, setLocalCampaigns] = useState<SavedCampaignWishlistItem[]>(() =>
    getSavedCampaignItems()
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'brands' | 'campaigns'>('brands');

  // Sync Supabase saved brands & saved campaigns for influencers
  const { data: savedBrandRecords = [] } = useSavedBrands();
  const { data: publishedBrandsRes } = usePublishedBrands({ page: 1, pageSize: 100 });
  const { data: savedCampaignRecords = [] } = useSavedCampaigns();
  const { data: publishedCampaignsRes } = usePublishedCampaigns({ page: 1, pageSize: 100 });
  const toggleBrandPref = useToggleBrandPreference();
  const toggleSaveCampaign = useToggleSaveCampaign();

  useEffect(() => {
    const savedWishlist = localStorage.getItem('influencerWishlist');
    if (savedWishlist) {
      try {
        setWishlistInfluencers(JSON.parse(savedWishlist));
      } catch {
        setWishlistInfluencers([]);
      }
    }
    setLocalBrands(getWishlistedBrands());
    setLocalCampaigns(getSavedCampaignItems());
  }, []);

  // Merge localStorage saved brands + Supabase saved_brands records
  const savedBrands = useMemo<WishlistedBrand[]>(() => {
    const byId = new Map<string, WishlistedBrand>();
    localBrands.forEach((b) => byId.set(b.id, b));

    const published = publishedBrandsRes?.items || [];
    savedBrandRecords
      .filter((r) => r.is_saved)
      .forEach((rec) => {
        if (byId.has(rec.brand_id)) return;
        const match = rec.brand || published.find((b) => b.id === rec.brand_id);
        if (match) {
          byId.set(match.id, {
            id: match.id,
            company_name: match.company_name,
            logo_url: match.logo_url,
            industry: match.industry || [],
            location: match.location,
            city: match.city,
            state: match.state,
            website: match.website,
            verification_status: match.verification_status,
            active_campaigns_count: match.active_campaigns_count || 0,
            social_links: match.social_links || {},
            saved_at: rec.created_at || new Date().toISOString(),
          });
        }
      });

    return Array.from(byId.values());
  }, [localBrands, savedBrandRecords, publishedBrandsRes?.items]);

  // Merge localStorage saved campaigns + Supabase saved_campaigns records
  const savedCampaigns = useMemo<SavedCampaignWishlistItem[]>(() => {
    const byId = new Map<string, SavedCampaignWishlistItem>();
    localCampaigns.forEach((c) => byId.set(c.id, c));

    const published = publishedCampaignsRes?.allMatching || publishedCampaignsRes?.items || [];
    savedCampaignRecords.forEach((rec) => {
      if (byId.has(rec.campaign_id)) return;
      const match = rec.campaign || published.find((c) => c.id === rec.campaign_id);
      if (match) {
        byId.set(match.id, {
          id: match.id,
          title: match.title,
          category: match.category,
          campaign_type: match.campaign_type,
          cover_image_url: match.cover_image_url,
          brand_name: match.brand?.company_name || 'Brand Partner',
          brand_logo: match.brand?.logo_url || null,
          brand_verified: match.brand?.verification_status === 'verified',
          location: match.location || null,
          is_remote: match.is_remote,
          platforms: match.platforms || [],
          budget_min: match.budget_min,
          budget_max: match.budget_max,
          compensation_type: match.compensation_type,
          application_deadline: match.application_deadline,
          campaign_status: match.campaign_status,
          saved_at: rec.created_at || new Date().toISOString(),
        });
      }
    });

    return Array.from(byId.values());
  }, [localCampaigns, savedCampaignRecords, publishedCampaignsRes]);

  const removeFromInfluencerWishlist = (influencerId: string) => {
    const updatedWishlist = wishlistInfluencers.filter((inf) => inf.id !== influencerId);
    setWishlistInfluencers(updatedWishlist);
    localStorage.setItem('influencerWishlist', JSON.stringify(updatedWishlist));
  };

  const handleRemoveBrand = (brand: WishlistedBrand) => {
    const updated = removeBrandFromWishlist(brand.id);
    setLocalBrands(updated);
    toggleBrandPref.mutate({ brandId: brand.id, field: 'is_saved', nextValue: false });
  };

  const handleRemoveCampaign = (campaign: SavedCampaignWishlistItem) => {
    const updated = removeCampaignFromWishlist(campaign.id);
    setLocalCampaigns(updated);
    toggleSaveCampaign.mutate({ campaignId: campaign.id, shouldSave: false });
  };

  const formatNumber = (num: number): string => {
    if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
    if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
    return num.toString();
  };

  const getSocialMediaPageName = (influencer: Influencer) => {
    if (influencer.followers_instagram && influencer.followers_instagram > 0) {
      return `@${influencer.name.toLowerCase().replace(/\s+/g, '_')}`;
    }
    if (influencer.followers_facebook && influencer.followers_facebook > 0) {
      return `${influencer.name.replace(/\s+/g, '_')} on Facebook`;
    }
    if (influencer.followers_youtube && influencer.followers_youtube > 0) {
      return `${influencer.name.replace(/\s+/g, '_')} YouTube`;
    }
    if (influencer.followers_twitter && influencer.followers_twitter > 0) {
      return `@${influencer.name.toLowerCase().replace(/\s+/g, '_')}`;
    }
    return `@${influencer.name.toLowerCase().replace(/\s+/g, '_')}`;
  };

  const getSocialMediaIcons = (influencer: Influencer) => {
    const socialMedia = [];
    if (influencer.followers_instagram && influencer.followers_instagram > 0) {
      socialMedia.push({ icon: <Instagram className="h-3 w-3" />, count: influencer.followers_instagram, color: 'text-pink-500' });
    }
    if (influencer.followers_youtube && influencer.followers_youtube > 0) {
      socialMedia.push({ icon: <Youtube className="h-3 w-3" />, count: influencer.followers_youtube, color: 'text-red-500' });
    }
    if (influencer.followers_facebook && influencer.followers_facebook > 0) {
      socialMedia.push({ icon: <Facebook className="h-3 w-3" />, count: influencer.followers_facebook, color: 'text-blue-500' });
    }
    if (influencer.followers_twitter && influencer.followers_twitter > 0) {
      socialMedia.push({ icon: <Twitter className="h-3 w-3" />, count: influencer.followers_twitter, color: 'text-blue-400' });
    }
    return socialMedia;
  };

  const handleInfluencerClick = (influencer: Influencer) => {
    navigate('/influencers', { state: { selectedInfluencer: influencer } });
  };

  const handleBrandClick = (brand: WishlistedBrand) => {
    navigate('/brand-marketplace', { state: { selectedBrandId: brand.id } });
  };

  const handleCampaignClick = (campaign: SavedCampaignWishlistItem) => {
    navigate(`/discover/campaigns/${campaign.id}`);
  };

  const filteredInfluencers = wishlistInfluencers.filter(
    (influencer) =>
      influencer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (influencer.niche && influencer.niche.name.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const filteredBrands = savedBrands.filter((brand) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      brand.company_name.toLowerCase().includes(q) ||
      (brand.industry || []).some((ind) => ind.toLowerCase().includes(q)) ||
      (brand.city || '').toLowerCase().includes(q) ||
      (brand.location || '').toLowerCase().includes(q)
    );
  });

  const filteredCampaigns = savedCampaigns.filter((campaign) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    return (
      campaign.title.toLowerCase().includes(q) ||
      campaign.brand_name.toLowerCase().includes(q) ||
      campaign.category.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-auto p-6">
          <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-1 flex items-center gap-2.5">
                {isInfluencer ? (
                  <>
                    <Bookmark className="w-6 h-6 text-primary fill-primary/15" />
                    <span>Saved Brands &amp; Campaigns</span>
                  </>
                ) : (
                  <span>My Wishlist</span>
                )}
              </h1>
              <p className="text-sm text-muted-foreground">
                {isInfluencer
                  ? `${savedBrands.length} saved brand${savedBrands.length !== 1 ? 's' : ''} • ${savedCampaigns.length} saved campaign${savedCampaigns.length !== 1 ? 's' : ''}`
                  : `${filteredInfluencers.length} of ${wishlistInfluencers.length} influencer${wishlistInfluencers.length !== 1 ? 's' : ''}${searchQuery ? ' found' : ''}`}
              </p>
            </div>
            <div className="relative w-full sm:w-80">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                placeholder={isInfluencer ? 'Search saved brands or campaigns...' : 'Search influencers...'}
                className="pl-10"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* INFLUENCER VIEW: SAVED BRANDS + SAVED CAMPAIGNS */}
          {isInfluencer ? (
            <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'brands' | 'campaigns')} className="space-y-5">
              <TabsList className="grid w-full max-w-md grid-cols-2">
                <TabsTrigger value="brands" className="gap-2">
                  <Building2 className="w-4 h-4" />
                  Saved Brands ({savedBrands.length})
                </TabsTrigger>
                <TabsTrigger value="campaigns" className="gap-2">
                  <Megaphone className="w-4 h-4" />
                  Saved Campaigns ({savedCampaigns.length})
                </TabsTrigger>
              </TabsList>

              {/* Tab 1: Saved Brands */}
              <TabsContent value="brands">
                {savedBrands.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-center">
                    <Bookmark className="h-14 w-14 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-medium text-muted-foreground mb-2">
                      No Saved Brands Yet
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4 max-w-md">
                      Click the save icon on any brand in the Brand Marketplace to keep it here for quick access.
                    </p>
                    <Button onClick={() => navigate('/brand-marketplace')}>
                      Browse Brand Marketplace
                    </Button>
                  </div>
                ) : filteredBrands.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-center">
                    <Search className="h-14 w-14 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-medium text-muted-foreground mb-2">No Brands Found</h3>
                    <p className="text-muted-foreground mb-4">Try adjusting your search terms</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredBrands.map((brand) => {
                      const locationText =
                        brand.city && brand.state
                          ? `${brand.city}, ${brand.state}`
                          : brand.location || 'India';
                      return (
                        <div
                          key={brand.id}
                          onClick={() => handleBrandClick(brand)}
                          className="bg-card rounded-xl border border-border p-4 hover:shadow-md hover:border-primary/40 transition-all cursor-pointer flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2 mb-3">
                              <div className="flex items-center gap-3 min-w-0">
                                <Avatar className="h-12 w-12 ring-1 ring-border shrink-0">
                                  <AvatarImage
                                    src={brand.logo_url || undefined}
                                    alt={brand.company_name}
                                    className="h-full w-full object-cover"
                                  />
                                  <AvatarFallback className="font-bold text-sm bg-primary/10 text-primary">
                                    {brand.company_name.slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <h3 className="font-semibold text-sm text-foreground truncate">
                                      {brand.company_name}
                                    </h3>
                                    {brand.verification_status === 'verified' && (
                                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                    )}
                                  </div>
                                  <p className="text-xs text-muted-foreground truncate">
                                    {(brand.industry || []).join(' & ') || 'Brand'}
                                  </p>
                                </div>
                              </div>

                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 bg-primary/10 hover:bg-primary/20 text-primary rounded-full shrink-0"
                                title="Remove from Saved Brands"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveBrand(brand);
                                }}
                              >
                                <Bookmark className="h-3.5 w-3.5 fill-current" />
                              </Button>
                            </div>

                            <div className="space-y-1.5 text-xs text-muted-foreground">
                              <div className="flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-primary shrink-0" />
                                <span className="truncate">{locationText}</span>
                              </div>
                              {brand.website && (
                                <a
                                  href={brand.website.startsWith('http') ? brand.website : `https://${brand.website}`}
                                  target="_blank"
                                  rel="noreferrer"
                                  onClick={(e) => e.stopPropagation()}
                                  className="inline-flex items-center gap-1 text-primary hover:underline truncate max-w-full"
                                >
                                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                                  <span className="truncate">{brand.website.replace(/^https?:\/\//, '')}</span>
                                  <ExternalLink className="w-3 h-3 shrink-0" />
                                </a>
                              )}
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-border/60 flex items-center justify-between gap-2">
                            <Badge variant="secondary" className="text-[11px] gap-1">
                              <Megaphone className="w-3 h-3 text-primary" />
                              {brand.active_campaigns_count || 0} active campaign
                              {(brand.active_campaigns_count || 0) === 1 ? '' : 's'}
                            </Badge>
                            <div className="flex items-center gap-1.5">
                              {brand.social_links?.instagram && (
                                <Instagram className="w-3.5 h-3.5 text-pink-500" />
                              )}
                              {brand.social_links?.youtube && (
                                <Youtube className="w-3.5 h-3.5 text-red-500" />
                              )}
                              {brand.social_links?.facebook && (
                                <Facebook className="w-3.5 h-3.5 text-blue-600" />
                              )}
                              {brand.social_links?.twitter && (
                                <Twitter className="w-3.5 h-3.5 text-sky-500" />
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </TabsContent>

              {/* Tab 2: Saved Campaigns */}
              <TabsContent value="campaigns">
                {savedCampaigns.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-center">
                    <Bookmark className="h-14 w-14 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-medium text-muted-foreground mb-2">
                      No Saved Campaigns Yet
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4 max-w-md">
                      Click the save icon on any campaign in the Campaign Marketplace to bookmark it here.
                    </p>
                    <Button onClick={() => navigate('/campaign-marketplace')}>
                      Browse Campaign Marketplace
                    </Button>
                  </div>
                ) : filteredCampaigns.length === 0 ? (
                  <div className="flex flex-col items-center justify-center h-64 text-center">
                    <Search className="h-14 w-14 text-muted-foreground mb-4" />
                    <h3 className="text-xl font-medium text-muted-foreground mb-2">No Campaigns Found</h3>
                    <p className="text-muted-foreground mb-4">Try adjusting your search terms</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filteredCampaigns.map((campaign) => (
                      <div
                        key={campaign.id}
                        onClick={() => handleCampaignClick(campaign)}
                        className="bg-card rounded-xl border border-border overflow-hidden hover:shadow-md hover:border-primary/40 transition-all cursor-pointer flex flex-col justify-between"
                      >
                        <div>
                          <div className="relative h-36 bg-muted">
                            {campaign.cover_image_url ? (
                              <img
                                src={campaign.cover_image_url}
                                alt={campaign.title}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <div className="w-full h-full flex items-center justify-center bg-primary/5">
                                <Layers className="w-8 h-8 text-primary/40" />
                              </div>
                            )}
                            <div className="absolute top-2.5 left-2.5 right-2.5 flex items-center justify-between gap-2">
                              <Badge className="bg-background/90 text-foreground border border-border/80 text-[11px] hover:bg-background/90">
                                {campaign.category}
                              </Badge>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 bg-background/90 hover:bg-background text-primary rounded-full shadow-xs"
                                title="Remove from Saved Campaigns"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveCampaign(campaign);
                                }}
                              >
                                <Bookmark className="h-3.5 w-3.5 fill-current" />
                              </Button>
                            </div>
                          </div>

                          <div className="p-4 space-y-2.5">
                            <div className="flex items-center gap-2">
                              <Avatar className="h-6 w-6 rounded-md border border-border">
                                <AvatarImage src={campaign.brand_logo || undefined} alt={campaign.brand_name} />
                                <AvatarFallback className="text-[10px] font-bold bg-primary/10 text-primary">
                                  {campaign.brand_name.slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-xs text-muted-foreground font-medium truncate">
                                {campaign.brand_name}
                              </span>
                              {campaign.brand_verified && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              )}
                            </div>

                            <h3 className="font-semibold text-sm text-foreground line-clamp-2">
                              {campaign.title}
                            </h3>

                            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                              <span className="inline-flex items-center gap-1">
                                {campaign.is_remote ? (
                                  <Globe className="w-3.5 h-3.5" />
                                ) : (
                                  <MapPin className="w-3.5 h-3.5" />
                                )}
                                {campaign.location || (campaign.is_remote ? 'Remote' : 'On-location')}
                              </span>
                              {campaign.application_deadline && (
                                <span className="inline-flex items-center gap-1">
                                  <Calendar className="w-3.5 h-3.5" />
                                  Due {format(new Date(campaign.application_deadline), 'MMM dd')}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="px-4 py-3 border-t border-border/60 bg-muted/20 flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-primary">
                            {formatBudgetDisplay(campaign)}
                          </span>
                          <Button size="sm" variant="outline" className="h-7 text-xs">
                            View Campaign
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>
            </Tabs>
          ) : wishlistInfluencers.length === 0 ? (
            /* BUSINESS VIEW: EXISTING INFLUENCERS WISHLIST */
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <Heart className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-medium text-muted-foreground mb-2">
                No Influencers in Wishlist
              </h3>
              <p className="text-muted-foreground mb-4">
                Start adding influencers to your wishlist to see them here
              </p>
              <Button onClick={() => navigate('/influencers')}>Browse Influencers</Button>
            </div>
          ) : filteredInfluencers.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-center">
              <Search className="h-16 w-16 text-muted-foreground mb-4" />
              <h3 className="text-xl font-medium text-muted-foreground mb-2">No Results Found</h3>
              <p className="text-muted-foreground mb-4">Try adjusting your search terms</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredInfluencers.map((influencer) => (
                <div
                  key={influencer.id}
                  className="bg-card rounded-lg border border-border p-4 hover:shadow-md transition-shadow cursor-pointer"
                  onClick={() => handleInfluencerClick(influencer)}
                >
                  <div className="relative mb-3">
                    <Avatar className="h-16 w-16 mx-auto">
                      <img
                        src={
                          influencer.image_url ||
                          'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200'
                        }
                        alt={influencer.name}
                        className={`h-full w-full object-cover ${influencer.is_blurred ? 'blur-sm' : ''}`}
                      />
                    </Avatar>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute -top-1 -right-1 h-6 w-6 bg-red-500 hover:bg-red-600 text-white rounded-full"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeFromInfluencerWishlist(influencer.id);
                      }}
                    >
                      <Heart className="h-3 w-3 fill-current" />
                    </Button>
                  </div>

                  <div className="text-center">
                    <h3 className="font-medium text-sm text-foreground mb-1 truncate">
                      {getSocialMediaPageName(influencer)}
                    </h3>
                    {influencer.niche && (
                      <p className="text-xs text-muted-foreground mb-3 truncate">
                        {influencer.niche.name}
                      </p>
                    )}

                    <div className="flex flex-wrap justify-center gap-2">
                      {getSocialMediaIcons(influencer).map((social, index) => (
                        <div key={index} className="flex items-center gap-1">
                          <span className={social.color}>{social.icon}</span>
                          <span className="text-xs text-muted-foreground">
                            {formatNumber(social.count)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default WishlistPage;
