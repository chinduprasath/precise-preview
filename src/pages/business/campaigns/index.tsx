import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Archive,
  BarChart3,
  Building2,
  CheckCircle2,
  Copy,
  Edit,
  Eye,
  LayoutGrid,
  List,
  Megaphone,
  MoreVertical,
  PauseCircle,
  PlayCircle,
  Plus,
  RotateCcw,
  Search,
  Users,
} from 'lucide-react';
import {
  useBusinessCampaigns,
  useDuplicateCampaign,
  useOwnBrandProfile,
  useUpdateCampaignStatus,
} from '@/hooks/useMarketplace';
import {
  BUDGET_BRACKETS,
  CAMPAIGN_CATEGORIES,
  COLLABORATION_TYPES,
  formatCampaignBudget,
  getCollaborationTypeLabel,
  type CampaignStatus,
  type MarketplaceCampaign,
} from '@/types/marketplace';
import { CampaignStatusBadge, VerifiedBrandBadge } from '@/components/marketplace/MarketplaceStatusBadge';
import BrandMarketplaceSettingsDialog from '@/components/marketplace/BrandMarketplaceSettingsDialog';

const STATUS_TABS: { value: 'all' | CampaignStatus; label: string }[] = [
  { value: 'all', label: 'All Campaigns' },
  { value: 'draft', label: 'Draft' },
  { value: 'pending_approval', label: 'Pending Approval' },
  { value: 'active', label: 'Active' },
  { value: 'paused', label: 'Paused' },
  { value: 'completed', label: 'Completed' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'archived', label: 'Archived' },
];

type ConfirmAction = {
  campaign: MarketplaceCampaign;
  nextStatus: CampaignStatus;
  title: string;
  description: string;
};

const BusinessCampaignsPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: campaigns = [], isLoading } = useBusinessCampaigns();
  const { data: ownBrand } = useOwnBrandProfile();
  const statusMutation = useUpdateCampaignStatus();
  const duplicateMutation = useDuplicateCampaign();

  const [viewMode, setViewMode] = useState<'table' | 'grid'>('table');
  const [statusTab, setStatusTab] = useState<'all' | CampaignStatus>('all');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [budgetFilter, setBudgetFilter] = useState('all');
  const [createdAfter, setCreatedAfter] = useState('');
  const [campaignDateAfter, setCampaignDateAfter] = useState('');
  const [sortBy, setSortBy] = useState('recent');
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [confirmAction, setConfirmAction] = useState<ConfirmAction | null>(null);
  const [brandDialogOpen, setBrandDialogOpen] = useState(false);

  // Dynamic Summary Counts from real DB records
  const summary = useMemo(() => {
    return {
      total: campaigns.length,
      active: campaigns.filter((c) => c.campaign_status === 'active').length,
      draft: campaigns.filter((c) => c.campaign_status === 'draft').length,
      pendingApproval: campaigns.filter((c) => c.campaign_status === 'pending_approval').length,
      completed: campaigns.filter((c) => c.campaign_status === 'completed').length,
      totalApplications: campaigns.reduce((sum, c) => sum + (c.applicant_count || 0), 0),
      shortlisted: campaigns.reduce((sum, c) => sum + (c.shortlisted_count || 0), 0),
      selected: campaigns.reduce((sum, c) => sum + (c.accepted_count || 0), 0),
    };
  }, [campaigns]);

  const filtered = useMemo(() => {
    let list = [...campaigns];

    if (statusTab !== 'all') {
      list = list.filter((c) => c.campaign_status === statusTab);
    }

    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (c) => c.title.toLowerCase().includes(q) || c.campaign_code.toLowerCase().includes(q)
      );
    }

    if (categoryFilter !== 'all') {
      list = list.filter((c) => c.category === categoryFilter);
    }

    if (typeFilter !== 'all') {
      list = list.filter((c) => c.campaign_type === typeFilter);
    }

    if (budgetFilter !== 'all') {
      const bracket = BUDGET_BRACKETS.find((b) => b.value === budgetFilter);
      if (bracket) {
        list = list.filter((c) => {
          const val = Math.max(c.budget_min, c.budget_max);
          return val >= bracket.min && val <= bracket.max;
        });
      }
    }

    if (createdAfter) {
      const minCreated = new Date(createdAfter).getTime();
      list = list.filter((c) => new Date(c.created_at).getTime() >= minCreated);
    }

    if (campaignDateAfter) {
      const minStart = new Date(campaignDateAfter).getTime();
      list = list.filter((c) => c.campaign_start && new Date(c.campaign_start).getTime() >= minStart);
    }

    list.sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      if (sortBy === 'highest_budget') return Math.max(b.budget_max, b.budget_min) - Math.max(a.budget_max, a.budget_min);
      if (sortBy === 'most_applications') return (b.applicant_count || 0) - (a.applicant_count || 0);
      if (sortBy === 'closing_soon') return new Date(a.application_deadline).getTime() - new Date(b.application_deadline).getTime();
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });

    return list;
  }, [campaigns, statusTab, search, categoryFilter, typeFilter, budgetFilter, createdAfter, campaignDateAfter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const resetFilters = () => {
    setSearch('');
    setCategoryFilter('all');
    setTypeFilter('all');
    setBudgetFilter('all');
    setCreatedAfter('');
    setCampaignDateAfter('');
    setSortBy('recent');
    setPage(1);
  };

  const renderActionsMenu = (campaign: MarketplaceCampaign) => (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="h-8 w-8">
          <MoreVertical className="h-4 w-4" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem onClick={() => navigate(`/business/campaigns/${campaign.id}`)}>
          <Eye className="h-4 w-4 mr-2" />
          View Details & Analytics
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate(`/business/campaigns/${campaign.id}/applications`)}>
          <Users className="h-4 w-4 mr-2" />
          View Applications ({campaign.applicant_count})
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => navigate(`/business/campaigns/${campaign.id}/edit`)}>
          <Edit className="h-4 w-4 mr-2" />
          Edit Campaign
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => duplicateMutation.mutate(campaign)}>
          <Copy className="h-4 w-4 mr-2" />
          Duplicate Campaign
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        {campaign.campaign_status === 'active' && (
          <DropdownMenuItem
            onClick={() =>
              setConfirmAction({
                campaign,
                nextStatus: 'paused',
                title: 'Pause Campaign?',
                description:
                  'Pausing hides this campaign from active creator discovery until you resume it.',
              })
            }
          >
            <PauseCircle className="h-4 w-4 mr-2 text-amber-600" />
            Pause Campaign
          </DropdownMenuItem>
        )}

        {campaign.campaign_status === 'paused' && (
          <DropdownMenuItem
            onClick={() => statusMutation.mutate({ id: campaign.id, status: 'active' })}
          >
            <PlayCircle className="h-4 w-4 mr-2 text-emerald-600" />
            Resume Campaign
          </DropdownMenuItem>
        )}

        {(campaign.campaign_status === 'active' || campaign.campaign_status === 'paused') && (
          <DropdownMenuItem
            onClick={() =>
              setConfirmAction({
                campaign,
                nextStatus: 'completed',
                title: 'Mark Campaign as Completed?',
                description:
                  'Marking as completed closes new applications and records this campaign as finished.',
              })
            }
          >
            <CheckCircle2 className="h-4 w-4 mr-2 text-blue-600" />
            Mark as Completed
          </DropdownMenuItem>
        )}

        {campaign.campaign_status !== 'archived' && (
          <DropdownMenuItem
            className="text-destructive focus:text-destructive"
            onClick={() =>
              setConfirmAction({
                campaign,
                nextStatus: 'archived',
                title: 'Archive Campaign?',
                description:
                  'Archived campaigns are removed from active discovery and moved to the Archived tab.',
              })
            }
          >
            <Archive className="h-4 w-4 mr-2" />
            Archive Campaign
          </DropdownMenuItem>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Page Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
                  <Megaphone className="h-6 w-6 text-primary" />
                  <span>Campaign Management</span>
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  Create campaigns, review creator applications, and monitor real-time performance.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => setBrandDialogOpen(true)} className="gap-1.5 h-9">
                  <Building2 className="h-4 w-4" />
                  <span>Brand Profile</span>
                </Button>
                <Button size="sm" onClick={() => navigate('/business/campaigns/new')} className="gap-1.5 h-9">
                  <Plus className="h-4 w-4" />
                  <span>Create Campaign</span>
                </Button>
              </div>
            </div>

            {/* Brand Marketplace Visibility Banner */}
            <Card className="border border-border bg-card">
              <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-10 w-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Building2 className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold text-sm text-foreground">
                        {ownBrand?.company_name || 'Complete Your Brand Marketplace Profile'}
                      </span>
                      <VerifiedBrandBadge verified={ownBrand?.verification_status === 'verified'} />
                      <Badge variant="outline" className="text-[11px] capitalize">
                        Brand: {(ownBrand?.publication_status || 'draft').replace(/_/g, ' ')}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {ownBrand?.publication_status === 'published'
                        ? 'Your brand is live in the Brand Marketplace. Approved campaigns link automatically to your brand page.'
                        : ownBrand?.publication_status === 'pending_approval'
                          ? 'Your brand profile is currently awaiting administrator review.'
                          : 'Fill in your brand overview & collaboration preferences and submit for marketplace approval.'}
                    </p>
                  </div>
                </div>
                <Button variant="outline" size="sm" onClick={() => setBrandDialogOpen(true)} className="shrink-0 text-xs">
                  {ownBrand ? 'Edit Brand Marketplace Profile' : 'Setup Brand Profile'}
                </Button>
              </CardContent>
            </Card>

            {/* 8 Dynamic Overview Summary Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
              {[
                { label: 'Total Campaigns', value: summary.total },
                { label: 'Active Campaigns', value: summary.active },
                { label: 'Draft Campaigns', value: summary.draft },
                { label: 'Pending Approval', value: summary.pendingApproval },
                { label: 'Completed Campaigns', value: summary.completed },
                { label: 'Total Applications', value: summary.totalApplications },
                { label: 'Shortlisted Influencers', value: summary.shortlisted },
                { label: 'Selected Influencers', value: summary.selected },
              ].map((stat) => (
                <Card key={stat.label} className="border border-border">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                    <p className="text-2xl font-bold text-foreground mt-1">{stat.value}</p>
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* 8 Status Tabs */}
            <Tabs value={statusTab} onValueChange={(v) => { setStatusTab(v as any); setPage(1); }}>
              <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60 p-1">
                {STATUS_TABS.map((t) => {
                  const count =
                    t.value === 'all'
                      ? campaigns.length
                      : campaigns.filter((c) => c.campaign_status === t.value).length;
                  return (
                    <TabsTrigger key={t.value} value={t.value} className="text-xs gap-1.5">
                      <span>{t.label}</span>
                      <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
                        {count}
                      </Badge>
                    </TabsTrigger>
                  );
                })}
              </TabsList>
            </Tabs>

            {/* Search, Filters, Sort & View Toggle */}
            <Card className="border border-border">
              <CardContent className="p-4 space-y-3">
                <div className="flex flex-col lg:flex-row gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search by campaign name or Campaign ID (e.g., CMP-...)"
                      value={search}
                      onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                      className="pl-9 h-9"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Select value={sortBy} onValueChange={setSortBy}>
                      <SelectTrigger className="w-[175px] h-9 text-xs">
                        <SelectValue placeholder="Sort by" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="recent">Recently Created</SelectItem>
                        <SelectItem value="oldest">Oldest First</SelectItem>
                        <SelectItem value="highest_budget">Highest Budget</SelectItem>
                        <SelectItem value="most_applications">Most Applications</SelectItem>
                        <SelectItem value="closing_soon">Closing Soon</SelectItem>
                      </SelectContent>
                    </Select>

                    <div className="inline-flex rounded-md border border-border p-0.5 bg-muted/40">
                      <Button
                        type="button"
                        variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setViewMode('table')}
                        title="Table View"
                      >
                        <List className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant={viewMode === 'grid' ? 'secondary' : 'ghost'}
                        size="icon"
                        className="h-8 w-8"
                        onClick={() => setViewMode('grid')}
                        title="Grid View"
                      >
                        <LayoutGrid className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
                  <Select value={categoryFilter} onValueChange={(v) => { setCategoryFilter(v); setPage(1); }}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Categories</SelectItem>
                      {CAMPAIGN_CATEGORIES.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={typeFilter} onValueChange={(v) => { setTypeFilter(v); setPage(1); }}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Campaign Type" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Types</SelectItem>
                      {COLLABORATION_TYPES.map((t) => (
                        <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={budgetFilter} onValueChange={(v) => { setBudgetFilter(v); setPage(1); }}>
                    <SelectTrigger className="h-9 text-xs">
                      <SelectValue placeholder="Budget Range" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">All Budgets</SelectItem>
                      {BUDGET_BRACKETS.map((b) => (
                        <SelectItem key={b.value} value={b.value}>{b.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Input
                    type="date"
                    value={createdAfter}
                    onChange={(e) => { setCreatedAfter(e.target.value); setPage(1); }}
                    title="Created after"
                    className="h-9 text-xs"
                  />

                  <Input
                    type="date"
                    value={campaignDateAfter}
                    onChange={(e) => { setCampaignDateAfter(e.target.value); setPage(1); }}
                    title="Campaign start date after"
                    className="h-9 text-xs"
                  />

                  <Button variant="outline" size="sm" onClick={resetFilters} className="h-9 text-xs gap-1.5">
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Campaigns List / Grid */}
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-24 w-full rounded-xl" />
                <Skeleton className="h-24 w-full rounded-xl" />
              </div>
            ) : paginated.length === 0 ? (
              <Card className="p-10 text-center space-y-3">
                <Megaphone className="h-10 w-10 text-muted-foreground/50 mx-auto" />
                <p className="font-semibold text-foreground">No campaigns found</p>
                <p className="text-sm text-muted-foreground">
                  {campaigns.length === 0
                    ? 'Create your first campaign to start receiving creator applications.'
                    : 'No campaigns match your selected tab or filters.'}
                </p>
                <Button size="sm" onClick={() => navigate('/business/campaigns/new')} className="gap-1.5">
                  <Plus className="h-4 w-4" />
                  Create Campaign
                </Button>
              </Card>
            ) : viewMode === 'table' ? (
              <Card className="border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead>Campaign</TableHead>
                        <TableHead>Category & Type</TableHead>
                        <TableHead>Platforms</TableHead>
                        <TableHead>Budget</TableHead>
                        <TableHead>Applications</TableHead>
                        <TableHead>Timeline</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {paginated.map((c) => (
                        <TableRow key={c.id} className="hover:bg-muted/30">
                          <TableCell>
                            <div className="flex items-center gap-3 min-w-[200px]">
                              {c.cover_image_url ? (
                                <img
                                  src={c.cover_image_url}
                                  alt={c.title}
                                  className="h-10 w-14 rounded-md object-cover border border-border shrink-0"
                                />
                              ) : (
                                <div className="h-10 w-14 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                                  <Megaphone className="h-4 w-4 text-primary" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <p
                                  onClick={() => navigate(`/business/campaigns/${c.id}`)}
                                  className="font-semibold text-sm text-foreground hover:text-primary cursor-pointer truncate max-w-[220px]"
                                >
                                  {c.title}
                                </p>
                                <p className="text-[11px] font-mono text-muted-foreground">
                                  {c.campaign_code} • Created {format(new Date(c.created_at), 'dd MMM yy')}
                                </p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell className="text-xs">
                            <p className="font-medium text-foreground">{c.category}</p>
                            <p className="text-muted-foreground">{getCollaborationTypeLabel(c.campaign_type)}</p>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-wrap gap-1 max-w-[140px]">
                              {c.platforms.map((p) => (
                                <Badge key={p} variant="secondary" className="text-[10px] capitalize">
                                  {p}
                                </Badge>
                              ))}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs font-semibold text-foreground whitespace-nowrap">
                            {formatCampaignBudget(c)}
                          </TableCell>
                          <TableCell className="text-xs whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => navigate(`/business/campaigns/${c.id}/applications`)}
                              className="text-left hover:underline"
                            >
                              <p className="font-semibold text-foreground">{c.applicant_count} applied</p>
                              <p className="text-muted-foreground">
                                {c.shortlisted_count} shortlisted • {c.accepted_count}/{c.required_influencer_count} accepted
                              </p>
                            </button>
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                            <p>Due: {format(new Date(c.application_deadline), 'dd MMM yyyy')}</p>
                            {c.campaign_start && (
                              <p>
                                {format(new Date(c.campaign_start), 'dd MMM')}
                                {c.campaign_end ? ` – ${format(new Date(c.campaign_end), 'dd MMM')}` : ''}
                              </p>
                            )}
                          </TableCell>
                          <TableCell>
                            <CampaignStatusBadge status={c.campaign_status} />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => navigate(`/business/campaigns/${c.id}/applications`)}
                              >
                                Applications
                              </Button>
                              {renderActionsMenu(c)}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {paginated.map((c) => (
                  <Card key={c.id} className="border border-border overflow-hidden flex flex-col">
                    <div className="relative h-36 bg-muted">
                      {c.cover_image_url ? (
                        <img src={c.cover_image_url} alt={c.title} className="h-full w-full object-cover" />
                      ) : (
                        <div className="h-full w-full bg-primary/10 flex items-center justify-center">
                          <Megaphone className="h-8 w-8 text-primary/40" />
                        </div>
                      )}
                      <div className="absolute top-2.5 left-2.5">
                        <CampaignStatusBadge status={c.campaign_status} className="bg-background/90 backdrop-blur" />
                      </div>
                      <div className="absolute top-2 right-2 bg-background/90 rounded-md">
                        {renderActionsMenu(c)}
                      </div>
                    </div>
                    <CardContent className="p-4 flex flex-col flex-1 gap-3 text-xs">
                      <div>
                        <p className="font-mono text-[11px] text-muted-foreground">{c.campaign_code}</p>
                        <h3
                          onClick={() => navigate(`/business/campaigns/${c.id}`)}
                          className="font-semibold text-sm text-foreground hover:text-primary cursor-pointer line-clamp-1 mt-0.5"
                        >
                          {c.title}
                        </h3>
                        <p className="text-muted-foreground mt-0.5">
                          {c.category} • {getCollaborationTypeLabel(c.campaign_type)}
                        </p>
                      </div>
                      <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/40 p-2.5 text-center">
                        <div>
                          <p className="font-bold text-foreground text-sm">{c.applicant_count}</p>
                          <p className="text-[10px] text-muted-foreground">Applied</p>
                        </div>
                        <div>
                          <p className="font-bold text-foreground text-sm">{c.shortlisted_count}</p>
                          <p className="text-[10px] text-muted-foreground">Shortlisted</p>
                        </div>
                        <div>
                          <p className="font-bold text-foreground text-sm">
                            {c.accepted_count}/{c.required_influencer_count}
                          </p>
                          <p className="text-[10px] text-muted-foreground">Accepted</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-muted-foreground">
                        <span className="font-semibold text-foreground">{formatCampaignBudget(c)}</span>
                        <span>Due {format(new Date(c.application_deadline), 'dd MMM yyyy')}</span>
                      </div>
                      <div className="flex items-center gap-2 mt-auto pt-2 border-t border-border">
                        <Button
                          variant="outline"
                          size="sm"
                          className="flex-1 h-8 text-xs gap-1"
                          onClick={() => navigate(`/business/campaigns/${c.id}`)}
                        >
                          <BarChart3 className="h-3.5 w-3.5" />
                          Performance
                        </Button>
                        <Button
                          size="sm"
                          className="flex-1 h-8 text-xs gap-1"
                          onClick={() => navigate(`/business/campaigns/${c.id}/applications`)}
                        >
                          <Users className="h-3.5 w-3.5" />
                          Applications
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-muted-foreground">
                  Page {page} of {totalPages} ({filtered.length} campaigns)
                </p>
                <div className="flex gap-2">
                  <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>
      <MobileBottomNav />

      <BrandMarketplaceSettingsDialog open={brandDialogOpen} onOpenChange={setBrandDialogOpen} />

      {/* Status Confirmation Dialog */}
      <AlertDialog open={Boolean(confirmAction)} onOpenChange={(o) => !o && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmAction?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmAction?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={async () => {
                if (!confirmAction) return;
                await statusMutation.mutateAsync({
                  id: confirmAction.campaign.id,
                  status: confirmAction.nextStatus,
                });
                setConfirmAction(null);
              }}
            >
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default BusinessCampaignsPage;
