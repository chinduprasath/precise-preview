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
import { Search, SlidersHorizontal, RotateCcw, Building2, AlertCircle } from 'lucide-react';
import {
  BRAND_INDUSTRIES,
  COLLABORATION_TYPES,
  type BrandFilters,
  type MarketplaceBrand,
} from '@/types/marketplace';
import {
  useCreatorEntitlements,
  useInfluencerContext,
  usePublishedBrands,
  useSavedBrands,
  useToggleBrandPreference,
} from '@/hooks/useMarketplace';
import BrandCard from './BrandCard';

const INITIAL_BRAND_FILTERS: BrandFilters = {
  search: '',
  industries: [],
  location: '',
  verifiedOnly: false,
  withActiveCampaigns: false,
  collaborationTypes: [],
  sort: 'recommended',
  page: 1,
  pageSize: 12,
};

const BrandsMarketplaceTab: React.FC = () => {
  const navigate = useNavigate();
  const [filters, setFilters] = useState<BrandFilters>(INITIAL_BRAND_FILTERS);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const { data: entitlements } = useCreatorEntitlements();
  const { data: influencerCtx } = useInfluencerContext();
  const { data: brandsData, isLoading, isError, error, refetch } = usePublishedBrands(filters);
  const { data: savedBrands = [] } = useSavedBrands();
  const togglePref = useToggleBrandPreference();

  const savedMap = useMemo(() => {
    const map: Record<string, { isSaved: boolean; isFollowing: boolean }> = {};
    for (const row of savedBrands) {
      map[row.brand_id] = { isSaved: row.is_saved, isFollowing: row.is_following };
    }
    return map;
  }, [savedBrands]);

  const brands = brandsData?.items || [];
  const total = brandsData?.total || 0;
  const totalPages = Math.max(1, Math.ceil(total / filters.pageSize));

  const hasActiveFilters =
    Boolean(filters.search.trim()) ||
    filters.industries.length > 0 ||
    Boolean(filters.location.trim()) ||
    filters.verifiedOnly ||
    filters.withActiveCampaigns ||
    filters.collaborationTypes.length > 0;

  // Curated 6 sections derived dynamically from DB records when browsing unfiltered homepage
  const sections = useMemo(() => {
    if (hasActiveFilters || filters.page > 1) return null;
    const userCity = influencerCtx?.location?.toLowerCase().split(',')[0]?.trim();

    const recommended = [...brands].sort((a, b) => (b.match_score || 0) - (a.match_score || 0)).slice(0, 6);
    const popular = [...brands].sort((a, b) => (b.follower_count || 0) - (a.follower_count || 0)).slice(0, 6);
    const recent = [...brands]
      .sort((a, b) => new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime())
      .slice(0, 6);
    const hiring = brands.filter((b) => (b.active_campaigns_count || 0) > 0).slice(0, 6);
    const nearYou = userCity
      ? brands.filter((b) => b.location?.toLowerCase().includes(userCity)).slice(0, 6)
      : [];

    return [
      { id: 'recommended', title: 'Recommended Brands', subtitle: 'Matched to your creator profile and niche', items: recommended },
      { id: 'popular', title: 'Popular Brands', subtitle: 'Most followed brands by creators', items: popular },
      { id: 'recent', title: 'Recently Joined Brands', subtitle: 'New approved brands on Influencer Connect', items: recent },
      { id: 'hiring', title: 'Brands Hiring Creators', subtitle: 'Brands with open active campaigns right now', items: hiring },
      { id: 'nearby', title: 'Brands Near You', subtitle: userCity ? `Brands around ${influencerCtx?.location}` : 'Set your profile location for local matches', items: nearYou },
    ];
  }, [brands, hasActiveFilters, filters.page, influencerCtx]);

  const toggleArrayItem = (arr: string[], val: string) =>
    arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];

  const renderBrandGrid = (list: MarketplaceBrand[]) => (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
      {list.map((brand) => (
        <BrandCard
          key={brand.id}
          brand={brand}
          isSaved={savedMap[brand.id]?.isSaved}
          isFollowing={savedMap[brand.id]?.isFollowing}
          showMatchScore={Boolean(entitlements?.match_score)}
          busy={togglePref.isPending}
          onSaveToggle={(brandId, nextSaved) =>
            togglePref.mutate({ brandId, field: 'is_saved', nextValue: nextSaved })
          }
          onFollowToggle={(brandId, nextFollowing) =>
            togglePref.mutate({ brandId, field: 'is_following', nextValue: nextFollowing })
          }
          onViewBrand={(id) => navigate(`/discover/brands/${id}`)}
        />
      ))}
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Search, Sort & Filter Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value, page: 1 }))}
            placeholder="Search brands by name, category, or city..."
            className="pl-9 h-10 bg-card"
          />
        </div>

        <div className="flex items-center gap-2">
          <Select
            value={filters.sort}
            onValueChange={(val: BrandFilters['sort']) =>
              setFilters((prev) => ({ ...prev, sort: val, page: 1 }))
            }
          >
            <SelectTrigger className="w-full sm:w-[175px] h-10 bg-card">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="recommended">Recommended</SelectItem>
              <SelectItem value="most_popular">Most Popular</SelectItem>
              <SelectItem value="recently_joined">Recently Joined</SelectItem>
              <SelectItem value="most_active">Most Active</SelectItem>
              <SelectItem value="nearby">Nearby</SelectItem>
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
                <SheetTitle>Filter Brands</SheetTitle>
                <SheetDescription>Combine filters to discover the right brand partners.</SheetDescription>
              </SheetHeader>

              <div className="space-y-6 py-5">
                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Location (City / State)
                  </Label>
                  <Input
                    placeholder="e.g., Mumbai, Bengaluru, Delhi"
                    value={filters.location}
                    onChange={(e) => setFilters((prev) => ({ ...prev, location: e.target.value, page: 1 }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Industry / Category
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {BRAND_INDUSTRIES.map((ind) => {
                      const active = filters.industries.includes(ind);
                      return (
                        <Badge
                          key={ind}
                          variant={active ? 'default' : 'outline'}
                          className="cursor-pointer select-none py-1 px-2.5 text-xs"
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              industries: toggleArrayItem(prev.industries, ind),
                              page: 1,
                            }))
                          }
                        >
                          {ind}
                        </Badge>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-2">
                  <Label className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Collaboration Type
                  </Label>
                  <div className="flex flex-wrap gap-1.5">
                    {COLLABORATION_TYPES.map((ct) => {
                      const active = filters.collaborationTypes.includes(ct.value);
                      return (
                        <Badge
                          key={ct.value}
                          variant={active ? 'default' : 'outline'}
                          className="cursor-pointer select-none py-1 px-2.5 text-xs"
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              collaborationTypes: toggleArrayItem(prev.collaborationTypes, ct.value),
                              page: 1,
                            }))
                          }
                        >
                          {ct.label}
                        </Badge>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3 pt-2 border-t border-border">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="verified-brands-only" className="text-sm">
                      Verified brands only
                    </Label>
                    <Switch
                      id="verified-brands-only"
                      checked={filters.verifiedOnly}
                      onCheckedChange={(checked) =>
                        setFilters((prev) => ({ ...prev, verifiedOnly: checked, page: 1 }))
                      }
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="brands-with-campaigns" className="text-sm">
                      Brands with active campaigns
                    </Label>
                    <Switch
                      id="brands-with-campaigns"
                      checked={filters.withActiveCampaigns}
                      onCheckedChange={(checked) =>
                        setFilters((prev) => ({ ...prev, withActiveCampaigns: checked, page: 1 }))
                      }
                    />
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-4 border-t border-border">
                  <Button
                    variant="outline"
                    className="flex-1 gap-1.5"
                    onClick={() => setFilters(INITIAL_BRAND_FILTERS)}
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

      {/* Quick Industry Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        <Badge
          variant={filters.industries.length === 0 ? 'default' : 'outline'}
          className="cursor-pointer shrink-0 py-1 px-3 text-xs"
          onClick={() => setFilters((prev) => ({ ...prev, industries: [], page: 1 }))}
        >
          All Industries
        </Badge>
        {BRAND_INDUSTRIES.map((industry) => {
          const active = filters.industries.includes(industry);
          return (
            <Badge
              key={industry}
              variant={active ? 'default' : 'outline'}
              className="cursor-pointer shrink-0 py-1 px-3 text-xs"
              onClick={() =>
                setFilters((prev) => ({
                  ...prev,
                  industries: toggleArrayItem(prev.industries, industry),
                  page: 1,
                }))
              }
            >
              {industry}
            </Badge>
          );
        })}
      </div>

      {/* Loading State */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-64 rounded-xl" />
          ))}
        </div>
      ) : isError ? (
        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-6 text-center space-y-3">
          <AlertCircle className="h-8 w-8 text-destructive mx-auto" />
          <div>
            <p className="font-semibold text-foreground">Unable to load brands</p>
            <p className="text-xs text-muted-foreground mt-1">{(error as Error)?.message}</p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Try Again
          </Button>
        </div>
      ) : brands.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-10 text-center space-y-3">
          <Building2 className="h-10 w-10 text-muted-foreground/50 mx-auto" />
          <div>
            <p className="font-semibold text-foreground">No published brands found</p>
            <p className="text-sm text-muted-foreground mt-1">
              {hasActiveFilters
                ? 'Try adjusting or clearing your search filters.'
                : 'Approved and published brand profiles will appear here automatically.'}
            </p>
          </div>
          {hasActiveFilters && (
            <Button variant="outline" size="sm" onClick={() => setFilters(INITIAL_BRAND_FILTERS)}>
              Clear Filters
            </Button>
          )}
        </div>
      ) : (
        <div className="space-y-8">
          {/* Curated Sections */}
          {sections &&
            sections
              .filter((sec) => sec.items.length > 0)
              .map((sec) => (
                <section key={sec.id} className="space-y-3">
                  <div className="flex items-end justify-between gap-2">
                    <div>
                      <h2 className="text-base sm:text-lg font-semibold text-foreground">{sec.title}</h2>
                      <p className="text-xs text-muted-foreground">{sec.subtitle}</p>
                    </div>
                  </div>
                  {renderBrandGrid(sec.items)}
                </section>
              ))}

          {/* All Brands Section with Pagination */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-foreground">
                  {hasActiveFilters ? `Matching Brands (${total})` : `All Brands (${total})`}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Showing approved brands published on Influencer Connect
                </p>
              </div>
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setFilters(INITIAL_BRAND_FILTERS)}
                  className="text-xs gap-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear filters
                </Button>
              )}
            </div>

            {renderBrandGrid(brands)}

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
    </div>
  );
};

export default BrandsMarketplaceTab;
