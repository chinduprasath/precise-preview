import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Checkbox } from '@/components/ui/checkbox';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ArrowLeft,
  Check,
  ExternalLink,
  Eye,
  GitCompare,
  LayoutGrid,
  List,
  MessageSquare,
  Star,
  Users,
  X,
} from 'lucide-react';
import {
  useCampaignApplications,
  useCampaignDetail,
  useUpdateApplicationStatus,
} from '@/hooks/useMarketplace';
import { ApplicationStatusBadge } from '@/components/marketplace/MarketplaceStatusBadge';
import { formatINR, type ApplicationStatus, type CampaignApplication } from '@/types/marketplace';

const APP_FILTER_TABS: { value: 'all' | ApplicationStatus; label: string }[] = [
  { value: 'all', label: 'All Applications' },
  { value: 'applied', label: 'New' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'withdrawn', label: 'Withdrawn' },
];

const getTotalFollowers = (app: CampaignApplication): number => {
  const fc = app.influencer_profile?.followers_count;
  if (!fc || typeof fc !== 'object') return 0;
  return Object.values(fc).reduce((sum, v) => sum + (Number(v) || 0), 0);
};

const getAvgEngagement = (app: CampaignApplication): string => {
  const er = app.influencer_profile?.engagement_rate;
  if (!er || typeof er !== 'object') return '—';
  const vals = Object.values(er).map(Number).filter((n) => !Number.isNaN(n) && n > 0);
  if (vals.length === 0) return '—';
  return `${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)}%`;
};

const getCreatorName = (app: CampaignApplication) => {
  const u = app.influencer_user;
  const full = [u?.first_name, u?.last_name].filter(Boolean).join(' ');
  return full || app.social_handle || 'Creator';
};

const CampaignApplicationsPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: campaign } = useCampaignDetail(id);
  const { data: applications = [], isLoading } = useCampaignApplications(id);
  const statusMutation = useUpdateApplicationStatus(id);

  const [statusFilter, setStatusFilter] = useState<'all' | ApplicationStatus>('all');
  const [viewMode, setViewMode] = useState<'table' | 'cards'>('table');
  const [inspectApp, setInspectApp] = useState<CampaignApplication | null>(null);
  const [rejectTarget, setRejectTarget] = useState<CampaignApplication | null>(null);
  const [rejectNote, setRejectNote] = useState('');
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const filtered = useMemo(
    () =>
      statusFilter === 'all'
        ? applications
        : applications.filter((a) => a.application_status === statusFilter),
    [applications, statusFilter]
  );

  const slotsRemaining = campaign
    ? Math.max(0, campaign.required_influencer_count - campaign.accepted_count)
    : 0;

  const toggleCompare = (appId: string) => {
    setCompareIds((prev) =>
      prev.includes(appId) ? prev.filter((x) => x !== appId) : prev.length < 4 ? [...prev, appId] : prev
    );
  };

  const comparedApps = useMemo(
    () => applications.filter((a) => compareIds.includes(a.id)),
    [applications, compareIds]
  );

  const handleDecision = async (app: CampaignApplication, nextStatus: ApplicationStatus, note?: string) => {
    await statusMutation.mutateAsync({
      applicationId: app.id,
      status: nextStatus,
      decisionNote: note,
    });
  };

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => navigate('/business/campaigns')}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <h1 className="text-xl sm:text-2xl font-bold text-foreground">Campaign Applications</h1>
                  <p className="text-xs sm:text-sm text-muted-foreground">
                    {campaign?.title || 'Campaign'} • Slots Filled:{' '}
                    <strong className="text-foreground">
                      {campaign?.accepted_count || 0} / {campaign?.required_influencer_count || 0}
                    </strong>{' '}
                    ({slotsRemaining} available)
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {compareIds.length >= 2 && (
                  <Button size="sm" variant="secondary" onClick={() => setCompareOpen(true)} className="gap-1.5 h-9">
                    <GitCompare className="h-4 w-4" />
                    Compare ({compareIds.length})
                  </Button>
                )}
                <div className="inline-flex rounded-md border border-border p-0.5 bg-muted/40">
                  <Button
                    variant={viewMode === 'table' ? 'secondary' : 'ghost'}
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setViewMode('table')}
                  >
                    <List className="h-4 w-4" />
                  </Button>
                  <Button
                    variant={viewMode === 'cards' ? 'secondary' : 'ghost'}
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => setViewMode('cards')}
                  >
                    <LayoutGrid className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>

            {/* Filter Tabs */}
            <Tabs value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
              <TabsList className="flex flex-wrap h-auto gap-1 bg-muted/60 p-1">
                {APP_FILTER_TABS.map((t) => {
                  const count =
                    t.value === 'all'
                      ? applications.length
                      : applications.filter((a) => a.application_status === t.value).length;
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

            {/* List / Cards */}
            {isLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-20 w-full rounded-xl" />
                <Skeleton className="h-20 w-full rounded-xl" />
              </div>
            ) : filtered.length === 0 ? (
              <Card className="p-10 text-center space-y-2">
                <Users className="h-10 w-10 text-muted-foreground/50 mx-auto" />
                <p className="font-semibold text-foreground">No applications in this status</p>
                <p className="text-sm text-muted-foreground">
                  Creator applications submitted to this campaign will appear here in real time.
                </p>
              </Card>
            ) : viewMode === 'table' ? (
              <Card className="border border-border overflow-hidden">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow className="bg-muted/40">
                        <TableHead className="w-10">Cmp</TableHead>
                        <TableHead>Influencer</TableHead>
                        <TableHead>Platform</TableHead>
                        <TableHead>Followers</TableHead>
                        <TableHead>Engagement</TableHead>
                        <TableHead>Category / Niche</TableHead>
                        <TableHead>Proposed Fee</TableHead>
                        <TableHead>Applied Date</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filtered.map((app) => {
                        const name = getCreatorName(app);
                        const followers = getTotalFollowers(app);
                        const isWithdrawn = app.application_status === 'withdrawn';
                        const isAccepted = app.application_status === 'accepted';

                        return (
                          <TableRow key={app.id}>
                            <TableCell>
                              <Checkbox
                                checked={compareIds.includes(app.id)}
                                onCheckedChange={() => toggleCompare(app.id)}
                                aria-label={`Compare ${name}`}
                              />
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2.5 min-w-[170px]">
                                <Avatar className="h-9 w-9 border border-border">
                                  <AvatarImage src={app.influencer_user?.profile_image_url || undefined} alt={name} />
                                  <AvatarFallback className="bg-primary/10 text-primary text-xs font-semibold">
                                    {name.slice(0, 2).toUpperCase()}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="min-w-0">
                                  <p className="font-semibold text-xs sm:text-sm text-foreground truncate">{name}</p>
                                  {app.social_handle && (
                                    <p className="text-[11px] text-muted-foreground truncate">
                                      @{app.social_handle.replace(/^@/, '')}
                                    </p>
                                  )}
                                </div>
                              </div>
                            </TableCell>
                            <TableCell className="capitalize text-xs">{app.selected_platform || '—'}</TableCell>
                            <TableCell className="text-xs font-medium">
                              {followers > 0 ? followers.toLocaleString() : '—'}
                            </TableCell>
                            <TableCell className="text-xs">{getAvgEngagement(app)}</TableCell>
                            <TableCell className="text-xs max-w-[140px] truncate">
                              {app.influencer_profile?.specialization?.join(', ') || '—'}
                            </TableCell>
                            <TableCell className="text-xs font-bold text-foreground">
                              {app.proposed_fee != null ? formatINR(app.proposed_fee) : 'Fixed'}
                            </TableCell>
                            <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                              {format(new Date(app.applied_at), 'dd MMM yyyy')}
                            </TableCell>
                            <TableCell>
                              <ApplicationStatusBadge status={app.application_status} />
                            </TableCell>
                            <TableCell className="text-right">
                              <div className="flex items-center justify-end gap-1">
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  title="View Profile & Pitch"
                                  onClick={() => setInspectApp(app)}
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="icon"
                                  className="h-8 w-8"
                                  title="Send Message"
                                  onClick={() => navigate('/chats')}
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                </Button>
                                {!isWithdrawn && !isAccepted && (
                                  <>
                                    {app.application_status !== 'shortlisted' && (
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={statusMutation.isPending}
                                        className="h-8 text-xs gap-1"
                                        onClick={() => handleDecision(app, 'shortlisted')}
                                      >
                                        <Star className="h-3.5 w-3.5 text-purple-600" />
                                        Shortlist
                                      </Button>
                                    )}
                                    <Button
                                      size="sm"
                                      disabled={statusMutation.isPending || slotsRemaining <= 0}
                                      className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                                      onClick={() => handleDecision(app, 'accepted')}
                                    >
                                      <Check className="h-3.5 w-3.5" />
                                      Accept
                                    </Button>
                                    {app.application_status !== 'rejected' && (
                                      <Button
                                        variant="outline"
                                        size="icon"
                                        disabled={statusMutation.isPending}
                                        className="h-8 w-8 text-destructive hover:text-destructive"
                                        title="Reject"
                                        onClick={() => { setRejectTarget(app); setRejectNote(''); }}
                                      >
                                        <X className="h-3.5 w-3.5" />
                                      </Button>
                                    )}
                                  </>
                                )}
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </Card>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filtered.map((app) => {
                  const name = getCreatorName(app);
                  const isWithdrawn = app.application_status === 'withdrawn';
                  const isAccepted = app.application_status === 'accepted';
                  return (
                    <Card key={app.id} className="border border-border">
                      <CardContent className="p-4 space-y-3 text-xs">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2.5">
                            <Checkbox
                              checked={compareIds.includes(app.id)}
                              onCheckedChange={() => toggleCompare(app.id)}
                            />
                            <Avatar className="h-10 w-10 border border-border">
                              <AvatarImage src={app.influencer_user?.profile_image_url || undefined} alt={name} />
                              <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                                {name.slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <div>
                              <p className="font-semibold text-sm text-foreground">{name}</p>
                              <p className="text-muted-foreground capitalize">
                                {app.selected_platform || 'Creator'} • {getTotalFollowers(app).toLocaleString()} followers
                              </p>
                            </div>
                          </div>
                          <ApplicationStatusBadge status={app.application_status} />
                        </div>

                        <p className="text-muted-foreground line-clamp-2">{app.introduction}</p>

                        <div className="flex items-center justify-between py-2 border-y border-border/60">
                          <span>Proposed: <strong className="text-foreground">{app.proposed_fee != null ? formatINR(app.proposed_fee) : 'Fixed'}</strong></span>
                          <span>ER: <strong className="text-foreground">{getAvgEngagement(app)}</strong></span>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          <Button variant="outline" size="sm" className="h-8 text-xs flex-1" onClick={() => setInspectApp(app)}>
                            View Profile
                          </Button>
                          {!isWithdrawn && !isAccepted && (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                className="h-8 text-xs"
                                onClick={() => handleDecision(app, 'shortlisted')}
                              >
                                Shortlist
                              </Button>
                              <Button
                                size="sm"
                                disabled={slotsRemaining <= 0}
                                className="h-8 text-xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                onClick={() => handleDecision(app, 'accepted')}
                              >
                                Accept
                              </Button>
                            </>
                          )}
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>
      <MobileBottomNav />

      {/* Profile & Portfolio Inspection Modal */}
      <Dialog open={Boolean(inspectApp)} onOpenChange={(o) => !o && setInspectApp(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          {inspectApp && (
            <>
              <DialogHeader>
                <DialogTitle>{getCreatorName(inspectApp)}</DialogTitle>
                <DialogDescription>
                  Applied on {format(new Date(inspectApp.applied_at), 'dd MMM yyyy')} •{' '}
                  {inspectApp.influencer_profile?.location || 'Location not specified'}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 text-xs py-2">
                <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/40 p-3 text-center">
                  <div>
                    <p className="text-muted-foreground">Followers</p>
                    <p className="font-bold text-sm text-foreground">{getTotalFollowers(inspectApp).toLocaleString()}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Engagement</p>
                    <p className="font-bold text-sm text-foreground">{getAvgEngagement(inspectApp)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Proposed Fee</p>
                    <p className="font-bold text-sm text-foreground">
                      {inspectApp.proposed_fee != null ? formatINR(inspectApp.proposed_fee) : 'Fixed'}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-semibold text-foreground mb-1">Introduction</h4>
                  <p className="text-muted-foreground whitespace-pre-wrap">{inspectApp.introduction}</p>
                </div>

                {inspectApp.suitability_note && (
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Why Suitable</h4>
                    <p className="text-muted-foreground whitespace-pre-wrap">{inspectApp.suitability_note}</p>
                  </div>
                )}

                {inspectApp.additional_message && (
                  <div>
                    <h4 className="font-semibold text-foreground mb-1">Additional Message</h4>
                    <p className="text-muted-foreground whitespace-pre-wrap">{inspectApp.additional_message}</p>
                  </div>
                )}

                <div>
                  <h4 className="font-semibold text-foreground mb-1">Portfolio & Content Samples</h4>
                  {inspectApp.portfolio_urls.length > 0 ? (
                    <div className="space-y-1.5">
                      {inspectApp.portfolio_urls.map((url) => (
                        <a
                          key={url}
                          href={url.startsWith('http') ? url : `https://${url}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1.5 text-primary hover:underline truncate"
                        >
                          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{url}</span>
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No portfolio links attached.</p>
                  )}
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button variant="outline" size="sm" onClick={() => navigate('/chats')} className="gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Send Message
                </Button>
                {inspectApp.application_status === 'applied' && (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={async () => {
                      await handleDecision(inspectApp, 'under_review');
                      setInspectApp(null);
                    }}
                  >
                    Mark Under Review
                  </Button>
                )}
                {!['accepted', 'withdrawn'].includes(inspectApp.application_status) && (
                  <Button
                    size="sm"
                    disabled={slotsRemaining <= 0}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white"
                    onClick={async () => {
                      await handleDecision(inspectApp, 'accepted');
                      setInspectApp(null);
                    }}
                  >
                    Accept Creator
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Reject Reason Dialog */}
      <Dialog open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject Application</DialogTitle>
            <DialogDescription>
              Optionally include feedback for {rejectTarget ? getCreatorName(rejectTarget) : 'the creator'}.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={3}
            placeholder="Optional note..."
            value={rejectNote}
            onChange={(e) => setRejectNote(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button
              variant="destructive"
              onClick={async () => {
                if (!rejectTarget) return;
                await handleDecision(rejectTarget, 'rejected', rejectNote.trim() || undefined);
                setRejectTarget(null);
              }}
            >
              Confirm Reject
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Side-by-side Influencer Comparison Dialog */}
      <Dialog open={compareOpen} onOpenChange={setCompareOpen}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Compare Applicants ({comparedApps.length})</DialogTitle>
            <DialogDescription>Side-by-side comparison of selected creator profiles and proposals.</DialogDescription>
          </DialogHeader>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Metric</TableHead>
                  {comparedApps.map((a) => (
                    <TableHead key={a.id}>{getCreatorName(a)}</TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody className="text-xs">
                <TableRow>
                  <TableCell className="font-medium">Platform</TableCell>
                  {comparedApps.map((a) => <TableCell key={a.id} className="capitalize">{a.selected_platform || '—'}</TableCell>)}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Followers</TableCell>
                  {comparedApps.map((a) => <TableCell key={a.id}>{getTotalFollowers(a).toLocaleString()}</TableCell>)}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Engagement Rate</TableCell>
                  {comparedApps.map((a) => <TableCell key={a.id}>{getAvgEngagement(a)}</TableCell>)}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Niches</TableCell>
                  {comparedApps.map((a) => (
                    <TableCell key={a.id}>{a.influencer_profile?.specialization?.join(', ') || '—'}</TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Proposed Fee</TableCell>
                  {comparedApps.map((a) => (
                    <TableCell key={a.id} className="font-bold">
                      {a.proposed_fee != null ? formatINR(a.proposed_fee) : 'Fixed'}
                    </TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Status</TableCell>
                  {comparedApps.map((a) => (
                    <TableCell key={a.id}><ApplicationStatusBadge status={a.application_status} /></TableCell>
                  ))}
                </TableRow>
                <TableRow>
                  <TableCell className="font-medium">Suitability Pitch</TableCell>
                  {comparedApps.map((a) => (
                    <TableCell key={a.id} className="max-w-[220px] whitespace-normal text-muted-foreground">
                      {a.suitability_note || a.introduction}
                    </TableCell>
                  ))}
                </TableRow>
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CampaignApplicationsPage;
