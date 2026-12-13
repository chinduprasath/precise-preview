import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import {
  Search,
  SlidersHorizontal,
  RotateCcw,
  Megaphone,
  AlertCircle,
  Sparkles,
  Crown,
} from 'lucide-react';
import {
  BUDGET_BRACKETS,
  CAMPAIGN_CATEGORIES,
  CAMPAIGN_PLATFORMS,
  COLLABORATION_TYPES,
  INFLUENCER_TIERS,
  type ApplicationStatus,
  type CampaignFilters,
  type CampaignType,
  type MarketplaceCampaign,
} from '@/types/marketplace';
import {
  useCreatorEntitlements,
  useInfluencerApplications,
  useInfluencerContext,
  usePublishedCampaigns,
  useSavedCampaigns,
  useToggleSaveCampaign,
} from '@/hooks/useMarketplace';
import CampaignCard from './CampaignCard';
import CampaignApplyDialog from './CampaignApplyDialog';
import { getSavedCampaignItems, toggleCampaignWishlist } from '@/utils/brandWishlist';

const INITIAL_CAMPAIGN_FILTERS: CampaignFilters = {
  search: '',
  categories: [],
  platforms: [],
  collaborationTypes: [],
  budgetBrackets: [],
  influencerCategories: [],
  locationType: '',
  locationQuery: '',
  verifiedBrandsOnly: false,
  newCampaignsOnly: false,
  closingSoonOnly: false,
  applicationOpenOnly: true,
  myPreferredCategoriesOnly: false,
  workMode: '',
  sort: 'recommended',
  page: 1,
  pageSize: 12,
};

const CampaignsMarketplaceTab: React.FC = () => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<CampaignFilters>(INITIAL_CAMPAIGN_FILTERS);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [applyTarget, setApplyTarget] = useState<MarketplaceCampaign | null>(null);

  const { data: entitlements } = useCreatorEntitlements();
  const { data: influencerCtx } = useInfluencerContext();
  const { data: campaignsData, isLoading, isError, error, refetch } = usePublishedCampaigns(filters);
  const { data: savedCampaigns = [] } = useSavedCampaigns();
  const { data: myApplications = [] } = useInfluencerApplications();
  const toggleSave = useToggleSaveCampaign();
  const [localSavedCampaignIds, setLocalSavedCampaignIds] = useState<string[]>(() =>
    getSavedCampaignItems().map((c) => c.id)
  );

  const savedSet = useMemo(() => {
    const merged = new Set(savedCampaigns.map((s) => s.campaign_id));
    localSavedCampaignIds.forEach((id) => merged.add(id));
    return merged;
  }, [savedCampaigns, localSavedCampaignIds]);
  const appStatusMap = useMemo(() => {
    const map: Record<string, ApplicationStatus> = {};
    for (const app of myApplications) {
      map[app.campaign_id] = app.application_status;
    }
    return map;
  }, [myApplications]);

  const campaigns = campaignsData?.items || [];
  const allMatching = campaignsData?.allMatching || [];
  const total = campaignsData?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / filters.pageSize));

  const hasActiveFilters =
    Boolean(filters.search.trim()) ||
    filters.categories.length > 0 ||
    filters.platforms.length > 0 ||
    filters.collaborationTypes.length > 0 ||
    filters.budgetBrackets.length > 0 ||
    filters.influencerCategories.length > 0 ||
    Boolean(filters.locationType) ||
    Boolean(filters.locationQuery.trim()) ||
    filters.verifiedBrandsOnly ||
    filters.newCampaignsOnly ||
    filters.closingSoonOnly ||
    filters.myPreferredCategoriesOnly ||
    Boolean(filters.workMode);

  // Curated 9 sections derived dynamically from published DB campaigns
  const sections = useMemo(() => {
    if (hasActiveFilters || filters.page > 1 || allMatching.length === 0) return null;
    const now = Date.now();
    const fiveDaysMs = 5 * 24 * 60 * 60 * 1000;
    const userCity = influencerCtx?.location?.toLowerCase().split(',')[0]?.trim();

    return [
      {
        id: 'recommended',
        title: entitlements?.ai_recommendations ? 'AI-Powered Recommendations for You' : 'Recommended for You',
        subtitle: 'Matched to your niche, platforms, and audience profile',
        items: [...allMatching].sort((a, b) => (b.match_score || 0) - (a.match_score || 0)).slice(0, 6),
      },
      {
        id: 'newly_published',
        title: 'Newly Published Campaigns',
        subtitle: 'Fresh opportunities recently approved on the marketplace',
        items: [...allMatching]
          .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
          .slice(0, 6),
      },
      {
        id: 'featured',
        title: 'Featured Campaigns',
        subtitle: 'Highlighted collaborations from verified brands',
        items: allMatching.filter((c) => c.is_featured).slice(0, 6),
      },
      {
        id: 'closing_soon',
        title: 'Closing Soon',
        subtitle: 'Apply before deadlines close',
        items: allMatching
          .filter((c) => {
            const diff = new Date(c.application_deadline).getTime() - now;
            return diff > 0 && diff <= fiveDaysMs;
          })
          .sort((a, b) => new Date(a.application_deadline).getTime() - new Date(b.application_deadline).getTime())
          .slice(0, 6),
      },
      {
        id: 'paid',
        title: 'Paid Collaborations',
        subtitle: 'Direct monetary compensation campaigns',
        items: allMatching.filter((c) => c.campaign_type === 'paid').slice(0, 6),
      },
      {
        id: 'barter',
        title: 'Barter Collaborations',
        subtitle: 'Product exchange and gifting partnerships',
        items: allMatching.filter((c) => c.campaign_type === 'barter').slice(0, 6),
      },
      {
        id: 'affiliate',
        title: 'Affiliate Campaigns',
        subtitle: 'Performance and commission-based brand campaigns',
        items: allMatching.filter((c) => c.campaign_type === 'affiliate').slice(0, 6),
      },
      {
        id: 'local',
        title: 'Local Campaigns',
        subtitle: userCity ? `On-location & regional opportunities near ${influencerCtx?.location}` : 'On-location store visits & events',
        items: allMatching
          .filter((c) => !c.is_remote || (userCity && c.location?.toLowerCase().includes(userCity)))
          .slice(0, 6),
      },
    ];
  }, [allMatching, hasActiveFilters, filters.page, influencerCtx, entitlements]);

  const toggleItem = <T extends string>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];

  const handleToggleCampaignSave = (campaign: MarketplaceCampaign, shouldSave: boolean) => {
    const { items } = toggleCampaignWishlist(campaign);
    setLocalSavedCampaignIds(items.map((c) => c.id));
    toggleSave.mutate({ campaignId: campaign.id, shouldSave });
  };

  const renderCampaignGrid = (list: MarketplaceCampaign[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {list.map((campaign) => (
        <CampaignCard
          key={campaign.id}
          campaign={campaign}
          isSaved={savedSet.has(campaign.id)}
          existingApplicationStatus={appStatusMap[campaign.id] || null}
          showMatchScore={Boolean(entitlements?.match_score)}
          busy={toggleSave.isPending}
          onSaveToggle={(_, shouldSave) => handleToggleCampaignSave(campaign, shouldSave)}
          onApply={(c) => setApplyTarget(c)}
          onViewCampaign={(id) => navigate(`/discover/campaigns/${id}`)}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Creator Plan Status Strip (Informational only — Free users always have full application access) */}
      {entitlements && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-xl border border-border bg-card px-4 py-2.5 text-xs">
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant={entitlements.plan === 'free' ? 'secondary' : 'default'} className="capitalize gap-1">
              {entitlements.plan === 'pro' ? (
                <Crown className="h-3 w-3" />
              ) : (
                <Sparkles className="h-3 w-3" />
              )}
              Creator {entitlements.plan}
            </Badge>
            <span className="text-muted-foreground">
              {entitlements.plan === 'free'
                ? `All open campaigns are free to apply • Saved campaigns: ${savedCampaigns.length}/${entitlements.max_saved_campaigns ?? 5}`
                : entitlements.plan === 'plus'
                  ? 'Unlimited saved items • Match scores & advanced filters unlocked'
                  : 'Unlimited saved items • AI match insights, trend & competitor analytics unlocked'}
            </span>
          </div>
          {entitlements.plan === 'free' && (
            <Button variant="link" size="sm" className="h-auto p-0 text-xs self-start sm:self-auto" onClick={() => navigate('/billing')}>
              Explore Creator Plus / Pro
            </Button>
          )}
        </div>
      )}

      {/* Search, Sort & Multi-Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
            placeholder="Search campaigns by title, niche, or code..."
            className="pl-9 h-10 bg-card"
          />
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={filters.sort}
            onValueChange={(val: CampaignFilters['sort']) =>
              setFilters((prev) => ({ ...prev, sort: val, page: 1 }))
            }
          >
            <SelectTrigger className="w-full sm:w-[175px] h-10 bg-card">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recommended">Recommended</SelectItem>
              <SelectItem value="latest">Latest</SelectItem>
              <SelectItem value="highest_budget">Highest Budget</SelectItem>
              <SelectItem value="most_relevant">Most Relevant</SelectItem>
              <SelectItem value="closing_soon">Closing Soon</SelectItem>
            </SelectContent>
          </Select>

          <Sheet open={filterSheetOpen} onOpenChange={setFilterSheetOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" className="h-10 gap-2 shrink-0 bg-card">
                <SlidersHorizontal className="h-4 w-4" />
                <span>Filters</span>
                {hasActiveFilters && (
                  <Badge variant="secondary" className="px-1.5 text-[11px]">
                    Active
                  </Badge>
                )}
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full sm:max-w-md overflow-y-auto">
              <SheetHeader>
                <SheetTitle>Filter Campaigns</SheetTitle>
                <SheetDescription>Apply multiple filters simultaneously to find ideal collaborations.</SheetDescription>
              </SheetHeader>

              <div className="space-y-6 py-5">
                {/* Category */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Campaign Category
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {CAMPAIGN_CATEGORIES.map((cat) => (
                      <Badge
                        key={cat}
                        variant={filters.categories.includes(cat) ? 'default' : 'outline'}
                        className="cursor-pointer py-1 px-2.5 text-xs"
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            categories: toggleItem(prev.categories, cat),
                            page: 1,
                          }))
                        }
                      >
                        {cat}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Platforms */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Social Media Platform
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {CAMPAIGN_PLATFORMS.map((p) => (
                      <Badge
                        key={p.value}
                        variant={filters.platforms.includes(p.value) ? 'default' : 'outline'}
                        className="cursor-pointer py-1 px-2.5 text-xs"
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            platforms: toggleItem(prev.platforms, p.value),
                            page: 1,
                          }))
                        }
                      >
                        {p.label}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Collaboration Type */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Collaboration Type
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {COLLABORATION_TYPES.map((ct) => (
                      <Badge
                        key={ct.value}
                        variant={filters.collaborationTypes.includes(ct.value) ? 'default' : 'outline'}
                        className="cursor-pointer py-1 px-2.5 text-xs"
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            collaborationTypes: toggleItem<CampaignType>(prev.collaborationTypes, ct.value),
                            page: 1,
                          }))
                        }
                      >
                        {ct.label}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Budget */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Budget Range
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {BUDGET_BRACKETS.map((b) => (
                      <Badge
                        key={b.value}
                        variant={filters.budgetBrackets.includes(b.value) ? 'default' : 'outline'}
                        className="cursor-pointer py-1 px-2.5 text-xs"
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            budgetBrackets: toggleItem(prev.budgetBrackets, b.value),
                            page: 1,
                          }))
                        }
                      >
                        {b.label}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Influencer Category */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Influencer Category
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {INFLUENCER_TIERS.map((tier) => (
                      <Badge
                        key={tier.value}
                        variant={filters.influencerCategories.includes(tier.value) ? 'default' : 'outline'}
                        className="cursor-pointer py-1 px-2.5 text-xs"
                        onClick={() =>
                          setFilters((prev) => ({
                            ...prev,
                            influencerCategories: toggleItem(prev.influencerCategories, tier.value),
                            page: 1,
                          }))
                        }
                      >
                        {tier.label}
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Location & Work Mode */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Location Scope
                    </Label>
                    <Select
                      value={filters.locationType || 'any'}
                      onValueChange={(val) =>
                        setFilters((prev) => ({
                          ...prev,
                          locationType: val === 'any' ? '' : (val as CampaignFilters['locationType']),
                          page: 1,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Any Location" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">Any Location</SelectItem>
                        <SelectItem value="nearby">Nearby</SelectItem>
                        <SelectItem value="city">City</SelectItem>
                        <SelectItem value="state">State</SelectItem>
                        <SelectItem value="pan_india">Pan India</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Execution Mode
                    </Label>
                    <Select
                      value={filters.workMode || 'any'}
                      onValueChange={(val) =>
                        setFilters((prev) => ({
                          ...prev,
                          workMode: val === 'any' ? '' : (val as CampaignFilters['workMode']),
                          page: 1,
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="All Modes" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="any">All Modes</SelectItem>
                        <SelectItem value="remote">Remote / Online</SelectItem>
                        <SelectItem value="on_location">On-location</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {(filters.locationType === 'city' || filters.locationType === 'state') && (
                  <Input
                    placeholder={`Enter ${filters.locationType} name...`}
                    value={filters.locationQuery}
                    onChange={(e) => setFilters((prev) => ({ ...prev, locationQuery: e.target.value, page: 1 }))}
                  />
                )}

                {/* Other Filters */}
                <div className="space-y-3 pt-2 border-t border-border">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Other Filters
                  </Label>
                  {[
                    { key: 'verifiedBrandsOnly', label: 'Verified Brands only' },
                    { key: 'newCampaignsOnly', label: 'New Campaigns (Last 7 days)' },
                    { key: 'closingSoonOnly', label: 'Closing Soon (Next 5 days)' },
                    { key: 'applicationOpenOnly', label: 'Application Open' },
                    { key: 'myPreferredCategoriesOnly', label: 'My Preferred Categories' },
                  ].map((item) => (
                    <div key={item.key} className="flex items-center justify-between">
                      <Label htmlFor={`filter-${item.key}`} className="text-sm">
                        {item.label}
                      </Label>
                      <Switch
                        id={`filter-${item.key}`}
                        checked={Boolean((filters as any)[item.key])}
                        onCheckedChange={(checked) =>
                          setFilters((prev) => ({ ...prev, [item.key]: checked, page: 1 }))
                        }
                      />
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2 pt-4 border-t border-border">
                  <Button
                    variant="outline"
                    className="flex-1 gap-1.5"
                    onClick={() => setFilters(INITIAL_CAMPAIGN_FILTERS)}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                  <Button className="flex-1" onClick={() => setFilterSheetOpen(false)}>
                    Apply Filters
                  </Button>
                </div>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>

      {/* Quick Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <Badge
          variant={filters.categories.length === 0 ? 'default' : 'outline'}
          className="cursor-pointer shrink-0 py-1 px-3 text-xs"
          onClick={() => setFilters((prev) => ({ ...prev, categories: [], page: 1 }))}
        >
          All Categories
        </Badge>
        {CAMPAIGN_CATEGORIES.map((cat) => (
          <Badge
            key={cat}
            variant={filters.categories.includes(cat) ? 'default' : 'outline'}
            className="cursor-pointer shrink-0 py-1 px-3 text-xs"
            onClick={() =>
              setFilters((prev) => ({
                ...prev,
                categories: toggleItem(prev.categories, cat),
                page: 1,
              }))
            }
          >
            {cat}
          </Badge>
        ))}
      </div>

      {/* Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-96 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-destructive mx-auto" />
          <div>
            <p className="font-semibold text-foreground">Unable to load campaigns</p>
            <p className="text-xs text-muted-foreground mt-1">{(error as Error)?.message}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      ) : campaigns.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center space-y-3">
          <Megaphone className="h-10 w-10 text-muted-foreground/50 mx-auto" />
          <div>
            <p className="font-semibold text-foreground">No active campaigns match your view</p>
            <p className="text-sm text-muted-foreground mt-1">
              {hasActiveFilters
                ? 'Try widening your filters or clearing search terms.'
                : 'Approved campaigns published by businesses will appear here automatically.'}
            </p>
          </div>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={() => setFilters(INITIAL_CAMPAIGN_FILTERS)}>
              Reset Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Curated Discovery Sections */}
          {sections &&
            sections
              .filter((sec) => sec.items.length > 0)
              .map((sec) => (
                <section key={sec.id} className="space-y-3">
                  <div>
                    <h2 className="text-base sm:text-lg font-semibold text-foreground">{sec.title}</h2>
                    <p className="text-xs text-muted-foreground">{sec.subtitle}</p>
                  </div>
                  {renderCampaignGrid(sec.items)}
                </section>
              ))}

          {/* All Campaigns + Pagination */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-foreground">
                  {hasActiveFilters ? `Filtered Campaigns (${total})` : `All Campaigns (${total})`}
                </h2>
                <p className="text-xs text-muted-foreground">Live opportunities published by approved brands</p>
              </div>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilters(INITIAL_CAMPAIGN_FILTERS)}
                  className="text-xs gap-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear all
                </Button>
              )}
            </div>

            {renderCampaignGrid(campaigns)}

            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-4 border-t border-border">
                <p className="text-xs text-muted-foreground">
                  Page {filters.page} of {totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={filters.page <= 1}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page - 1 }))}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={filters.page >= totalPages}
                    onClick={() => setFilters((prev) => ({ ...prev, page: prev.page + 1 }))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Apply Workflow Dialog */}
      <CampaignApplyDialog
        campaign={applyTarget}
        open={Boolean(applyTarget)}
        onOpenChange={(open) => {
          if (!open) setApplyTarget(null);
        }}
      />
    </div>
  );
};

export default CampaignsMarketplaceTab;
