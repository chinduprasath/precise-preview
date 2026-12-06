import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { isFuture, isPast } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { trackInfluencerAnalyticsEvent } from '@/services/influencerAnalyticsService';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  ArrowLeft,
  Bookmark,
  Building2,
  ExternalLink,
  Facebook,
  Globe,
  Instagram,
  MapPin,
  Megaphone,
  MessageSquare,
  Twitter,
  UserCheck,
  UserPlus,
  Youtube,
} from 'lucide-react';
import {
  useBrandCampaigns,
  useBrandDetail,
  useCreatorEntitlements,
  useInfluencerApplications,
  useSavedBrands,
  useSavedCampaigns,
  useToggleBrandPreference,
  useToggleSaveCampaign,
} from '@/hooks/useMarketplace';
import { VerifiedBrandBadge } from '@/components/marketplace/MarketplaceStatusBadge';
import CampaignCard from '@/components/marketplace/CampaignCard';
import CampaignApplyDialog from '@/components/marketplace/CampaignApplyDialog';
import { formatINR, getCollaborationTypeLabel, type ApplicationStatus, type MarketplaceCampaign } from '@/types/marketplace';
import { cn } from '@/lib/utils';

const BrandDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const campaignsRef = useRef<HTMLDivElement>(null);
  const [applyTarget, setApplyTarget] = useState<MarketplaceCampaign | null>(null);

  const { data: brand, isLoading, isError } = useBrandDetail(id);
  const { data: campaigns = [], isLoading: loadingCampaigns } = useBrandCampaigns(id);
  const { data: entitlements } = useCreatorEntitlements();
  const { data: savedBrands = [] } = useSavedBrands();
  const { data: savedCampaigns = [] } = useSavedCampaigns();
  const { data: myApplications = [] } = useInfluencerApplications();
  const toggleBrandPref = useToggleBrandPreference();
  const toggleSaveCampaign = useToggleSaveCampaign();

  // Track Brand Marketplace profile view for influencer outreach analytics
  useEffect(() => {
    if (!brand?.id) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user?.id;
      if (!active || !uid) return;
      trackInfluencerAnalyticsEvent({
        domain: 'brand_outreach',
        influencerId: uid,
        eventType: 'brand_profile_view',
        eventSource: 'brand_marketplace',
        relatedEntityId: brand.id,
      });
    });
    return () => {
      active = false;
    };
  }, [brand?.id]);

  const savedRecord = useMemo(() => savedBrands.find((b) => b.brand_id === id), [savedBrands, id]);
  const savedCampaignSet = useMemo(() => new Set(savedCampaigns.map((s) => s.campaign_id)), [savedCampaigns]);
  const appStatusMap = useMemo(() => {
    const map: Record<string, ApplicationStatus> = {};
    for (const a of myApplications) map[a.campaign_id] = a.application_status;
    return map;
  }, [myApplications]);

  const { activeCampaigns, upcomingCampaigns, previousCampaigns } = useMemo(() => {
    const active: MarketplaceCampaign[] = [];
    const upcoming: MarketplaceCampaign[] = [];
    const previous: MarketplaceCampaign[] = [];

    for (const c of campaigns) {
      if (c.campaign_status === 'completed' || isPast(new Date(c.application_deadline))) {
        previous.push(c);
      } else if (c.application_start && isFuture(new Date(c.application_start))) {
        upcoming.push(c);
      } else {
        active.push(c);
      }
    }
    return { activeCampaigns: active, upcomingCampaigns: upcoming, previousCampaigns: previous };
  }, [campaigns]);

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-6xl mx-auto space-y-6">
            <Button variant="outline" size="sm" onClick={() => navigate('/brand-marketplace')} className="gap-1.5 h-9">
              <ArrowLeft className="h-4 w-4" />
              Back to Brand Marketplace
            </Button>

            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-56 w-full rounded-xl" />
                <Skeleton className="h-48 w-full rounded-xl" />
              </div>
            ) : isError || !brand ? (
              <Card className="p-10 text-center space-y-3">
                <Building2 className="h-10 w-10 text-muted-foreground/50 mx-auto" />
                <p className="font-semibold text-foreground">Brand unavailable</p>
                <p className="text-sm text-muted-foreground">
                  This brand profile is not published or may have been removed.
                </p>
                <Button variant="outline" onClick={() => navigate('/brand-marketplace')}>
                  Browse Brand Marketplace
                </Button>
              </Card>
            ) : (
              <>
                {/* Brand Header / Overview */}
                <Card className="overflow-hidden border border-border">
                  <div className="relative h-36 sm:h-48 bg-muted">
                    {brand.cover_image_url ? (
                      <img src={brand.cover_image_url} alt={brand.company_name} className="h-full w-full object-cover" />
                    ) : (
                      <div className="h-full w-full bg-primary/10" />
                    )}
                  </div>
                  <CardContent className="p-5 sm:p-6">
                    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 -mt-12 sm:-mt-14 mb-4">
                      <div className="flex items-end gap-4">
                        <Avatar className="h-20 w-20 rounded-2xl border-4 border-background shadow-sm bg-card">
                          <AvatarImage src={brand.logo_url || undefined} alt={brand.company_name} className="object-cover" />
                          <AvatarFallback className="rounded-2xl bg-primary/10 text-primary text-lg font-bold">
                            {brand.company_name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div className="pb-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h1 className="text-xl sm:text-2xl font-bold text-foreground">{brand.company_name}</h1>
                            <VerifiedBrandBadge verified={brand.verification_status === 'verified'} />
                          </div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-1">
                            {(brand.industry || []).map((ind) => (
                              <Badge key={ind} variant="secondary" className="text-[11px] font-normal">
                                {ind}
                              </Badge>
                            ))}
                            {brand.location && (
                              <span className="inline-flex items-center gap-1">
                                <MapPin className="h-3.5 w-3.5" />
                                {brand.location}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Primary Brand Actions */}
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          variant={savedRecord?.is_following ? 'secondary' : 'outline'}
                          size="sm"
                          disabled={toggleBrandPref.isPending}
                          onClick={() => {
                            const nextVal = !savedRecord?.is_following;
                            toggleBrandPref.mutate({
                              brandId: brand.id,
                              field: 'is_following',
                              nextValue: nextVal,
                            });
                            if (nextVal) {
                              supabase.auth.getSession().then(({ data }) => {
                                const uid = data.session?.user?.id;
                                if (uid) {
                                  trackInfluencerAnalyticsEvent({
                                    domain: 'brand_outreach',
                                    influencerId: uid,
                                    eventType: 'brand_followed',
                                    eventSource: 'brand_marketplace',
                                    relatedEntityId: brand.id,
                                  });
                                }
                              });
                            }
                          }}
                          className="gap-1.5"
                        >
                          {savedRecord?.is_following ? <UserCheck className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                          {savedRecord?.is_following ? 'Following' : 'Follow Brand'}
                        </Button>

                        <Button
                          variant={savedRecord?.is_saved ? 'secondary' : 'outline'}
                          size="sm"
                          disabled={toggleBrandPref.isPending}
                          onClick={() => {
                            const nextVal = !savedRecord?.is_saved;
                            toggleBrandPref.mutate({
                              brandId: brand.id,
                              field: 'is_saved',
                              nextValue: nextVal,
                            });
                            if (nextVal) {
                              supabase.auth.getSession().then(({ data }) => {
                                const uid = data.session?.user?.id;
                                if (uid) {
                                  trackInfluencerAnalyticsEvent({
                                    domain: 'brand_outreach',
                                    influencerId: uid,
                                    eventType: 'brand_saved',
                                    eventSource: 'brand_marketplace',
                                    relatedEntityId: brand.id,
                                  });
                                }
                              });
                            }
                          }}
                          className={cn('gap-1.5', savedRecord?.is_saved && 'text-primary')}
                        >
                          <Bookmark className={cn('h-4 w-4', savedRecord?.is_saved && 'fill-current')} />
                          {savedRecord?.is_saved ? 'Saved' : 'Save Brand'}
                        </Button>

                        <Button
                          size="sm"
                          onClick={() => campaignsRef.current?.scrollIntoView({ behavior: 'smooth' })}
                          className="gap-1.5"
                        >
                          <Megaphone className="h-4 w-4" />
                          View Campaigns ({activeCampaigns.length})
                        </Button>

                        {/* Only show Direct Contact if explicitly enabled by the business */}
                        {brand.allow_direct_contact && (
                          <Button variant="outline" size="sm" onClick={() => navigate('/chats')} className="gap-1.5">
                            <MessageSquare className="h-4 w-4" />
                            Contact Brand
                          </Button>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {brand.description || 'No brand description provided yet.'}
                    </p>

                    {/* Website, Social Links & Verified Presence */}
                    <div className="flex flex-wrap items-center gap-4 mt-4 pt-4 border-t border-border text-xs">
                      {brand.website && (
                        <a
                          href={brand.website.startsWith('http') ? brand.website : `https://${brand.website}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-primary hover:underline font-medium"
                        >
                          <Globe className="h-4 w-4" />
                          {brand.website}
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                      {brand.social_links?.instagram && (
                        <a
                          href={brand.social_links.instagram}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-pink-600 hover:underline"
                        >
                          <Instagram className="h-4 w-4" />
                          Instagram
                          {brand.social_presence?.verified_social && brand.social_presence.instagram_followers
                            ? ` (${brand.social_presence.instagram_followers.toLocaleString()})`
                            : ''}
                        </a>
                      )}
                      {brand.social_links?.youtube && (
                        <a
                          href={brand.social_links.youtube}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-red-600 hover:underline"
                        >
                          <Youtube className="h-4 w-4" />
                          YouTube
                        </a>
                      )}
                      {brand.social_links?.facebook && (
                        <a
                          href={brand.social_links.facebook}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                        >
                          <Facebook className="h-4 w-4" />
                          Facebook
                        </a>
                      )}
                      {brand.social_links?.twitter && (
                        <a
                          href={brand.social_links.twitter}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-sky-500 hover:underline"
                        >
                          <Twitter className="h-4 w-4" />
                          Twitter / X
                        </a>
                      )}
                      <span className="text-muted-foreground ml-auto">
                        {brand.follower_count} {brand.follower_count === 1 ? 'creator follower' : 'creator followers'}
                      </span>
                    </div>
                  </CardContent>
                </Card>

                {/* Overview Details & Collaboration Preferences */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  <Card className="border border-border">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Products & Services</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-sm">
                      {brand.products_services.length > 0 ? (
                        <div className="flex flex-wrap gap-2">
                          {brand.products_services.map((item) => (
                            <Badge key={item} variant="secondary" className="font-normal">
                              {item}
                            </Badge>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-muted-foreground">No specific product listings added yet.</p>
                      )}
                      {brand.location && (
                        <div className="pt-2 border-t border-border/60 text-xs">
                          <span className="text-muted-foreground">Headquarters / Location: </span>
                          <span className="font-medium text-foreground">{brand.location}</span>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border border-border">
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">Collaboration Preferences</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <span className="text-muted-foreground block mb-1">Preferred Creator Categories</span>
                          <div className="flex flex-wrap gap-1">
                            {brand.preferred_categories.length > 0
                              ? brand.preferred_categories.map((c) => <Badge key={c} variant="outline">{c}</Badge>)
                              : <span className="text-foreground">Open to all categories</span>}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground block mb-1">Preferred Platforms</span>
                          <div className="flex flex-wrap gap-1">
                            {brand.preferred_platforms.length > 0
                              ? brand.preferred_platforms.map((p) => (
                                  <Badge key={p} variant="outline" className="capitalize">{p}</Badge>
                                ))
                              : <span className="text-foreground">All major platforms</span>}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground block mb-1">Preferred Follower Ranges</span>
                          <div className="flex flex-wrap gap-1">
                            {brand.preferred_follower_ranges.length > 0
                              ? brand.preferred_follower_ranges.map((r) => <Badge key={r} variant="secondary">{r}</Badge>)
                              : <span className="text-foreground">Nano to Mega</span>}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground block mb-1">Preferred Audience Locations</span>
                          <span className="font-medium text-foreground">
                            {brand.preferred_audience_locations.length > 0
                              ? brand.preferred_audience_locations.join(', ')
                              : 'Pan India / Global'}
                          </span>
                        </div>
                      </div>

                      {brand.collaboration_types.length > 0 && (
                        <div className="pt-2 border-t border-border/60">
                          <span className="text-muted-foreground block mb-1">Collaboration Types</span>
                          <div className="flex flex-wrap gap-1.5">
                            {brand.collaboration_types.map((t) => (
                              <Badge key={t} variant="outline">{getCollaborationTypeLabel(t)}</Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {brand.disclose_avg_budget && (brand.avg_campaign_budget_min || brand.avg_campaign_budget_max) && (
                        <div className="pt-2 border-t border-border/60 flex items-center justify-between">
                          <span className="text-muted-foreground">Average Campaign Budget</span>
                          <span className="font-bold text-foreground">
                            {formatINR(brand.avg_campaign_budget_min)} – {formatINR(brand.avg_campaign_budget_max)}
                          </span>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>

                {/* Brand Campaigns Section */}
                <div ref={campaignsRef} className="space-y-4">
                  <h2 className="text-lg font-bold text-foreground">Brand Campaigns</h2>
                  <Tabs defaultValue="active" className="space-y-4">
                    <TabsList>
                      <TabsTrigger value="active">Active ({activeCampaigns.length})</TabsTrigger>
                      <TabsTrigger value="upcoming">Upcoming ({upcomingCampaigns.length})</TabsTrigger>
                      <TabsTrigger value="previous">Previous ({previousCampaigns.length})</TabsTrigger>
                    </TabsList>

                    {[
                      { key: 'active', items: activeCampaigns, empty: 'No currently active campaigns from this brand.' },
                      { key: 'upcoming', items: upcomingCampaigns, empty: 'No upcoming published campaigns.' },
                      { key: 'previous', items: previousCampaigns, empty: 'No publicly listed previous campaigns.' },
                    ].map((group) => (
                      <TabsContent key={group.key} value={group.key}>
                        {loadingCampaigns ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            <Skeleton className="h-80 rounded-xl" />
                            <Skeleton className="h-80 rounded-xl" />
                          </div>
                        ) : group.items.length === 0 ? (
                          <Card className="p-8 text-center text-sm text-muted-foreground">{group.empty}</Card>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {group.items.map((c) => (
                              <CampaignCard
                                key={c.id}
                                campaign={c}
                                isSaved={savedCampaignSet.has(c.id)}
                                existingApplicationStatus={appStatusMap[c.id] || null}
                                showMatchScore={Boolean(entitlements?.match_score)}
                                onSaveToggle={(campaignId, shouldSave) =>
                                  toggleSaveCampaign.mutate({ campaignId, shouldSave })
                                }
                                onApply={(camp) => setApplyTarget(camp)}
                                onViewCampaign={(cid) => navigate(`/discover/campaigns/${cid}`)}
                              />
                            ))}
                          </div>
                        )}
                      </TabsContent>
                    ))}
                  </Tabs>
                </div>
              </>
            )}
          </div>
        </main>
      </div>
      <MobileBottomNav />
      <CampaignApplyDialog
        campaign={applyTarget}
        open={Boolean(applyTarget)}
        onOpenChange={(open) => !open && setApplyTarget(null)}
      />
    </div>
  );
};

export default BrandDetailPage;
