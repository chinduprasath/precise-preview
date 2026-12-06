import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ArrowLeft,
  Download,
  Edit,
  FileText,
  Users,
} from 'lucide-react';
import {
  useCampaignCollaborations,
  useCampaignDetail,
  useUpdateCollaboration,
} from '@/hooks/useMarketplace';
import { CampaignStatusBadge } from '@/components/marketplace/MarketplaceStatusBadge';
import {
  formatCampaignBudget,
  formatINR,
  getCollaborationTypeLabel,
  type CampaignCollaboration,
} from '@/types/marketplace';
import {
  exportCampaignPerformanceCSV,
  exportCampaignPerformancePrintablePDF,
} from '@/lib/marketplaceExports';

const BusinessCampaignDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const { data: campaign, isLoading } = useCampaignDetail(id);
  const { data: collaborations = [] } = useCampaignCollaborations(id);
  const updateCollab = useUpdateCollaboration(id);

  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [editCollab, setEditCollab] = useState<CampaignCollaboration | null>(null);
  const [completedDeliv, setCompletedDeliv] = useState('0');
  const [collabStatus, setCollabStatus] = useState<CampaignCollaboration['collaboration_status']>('active');
  const [reach, setReach] = useState('0');
  const [impressions, setImpressions] = useState('0');
  const [engagement, setEngagement] = useState('0');
  const [clicks, setClicks] = useState('0');
  const [conversions, setConversions] = useState('0');
  const [revenue, setRevenue] = useState('0');

  const filteredCollabs = useMemo(() => {
    return collaborations.filter((c) => {
      const ts = new Date(c.created_at).getTime();
      if (dateFrom && ts < new Date(dateFrom).getTime()) return false;
      if (dateTo && ts > new Date(`${dateTo}T23:59:59`).getTime()) return false;
      return true;
    });
  }, [collaborations, dateFrom, dateTo]);

  const metrics = useMemo(() => {
    const deliverablesCompleted = filteredCollabs.reduce((s, c) => s + (c.completed_deliverables_count || 0), 0);
    const totalDeliverables = filteredCollabs.reduce((s, c) => s + (c.total_deliverables_count || 0), 0);
    const pendingDeliverables = Math.max(0, totalDeliverables - deliverablesCompleted);
    const totalReach = filteredCollabs.reduce((s, c) => s + (c.metrics?.reach || 0), 0);
    const totalImpressions = filteredCollabs.reduce((s, c) => s + (c.metrics?.impressions || 0), 0);
    const totalEngagement = filteredCollabs.reduce((s, c) => s + (c.metrics?.engagement || 0), 0);
    const totalClicks = filteredCollabs.reduce((s, c) => s + (c.metrics?.clicks || 0), 0);
    const totalConversions = filteredCollabs.reduce((s, c) => s + (c.metrics?.conversions || 0), 0);
    const totalSpend = filteredCollabs.reduce((s, c) => s + (c.agreed_amount || 0), 0);
    const totalRevenue = filteredCollabs.reduce((s, c) => s + (c.metrics?.revenue || 0), 0);
    const roi =
      totalSpend > 0 && totalRevenue > 0
        ? `${(((totalRevenue - totalSpend) / totalSpend) * 100).toFixed(1)}%`
        : null;

    return {
      deliverablesCompleted,
      pendingDeliverables,
      totalReach,
      totalImpressions,
      totalEngagement,
      totalClicks,
      totalConversions,
      totalSpend,
      roi,
    };
  }, [filteredCollabs]);

  const chartData = useMemo(
    () =>
      filteredCollabs.map((c) => ({
        name: [c.influencer_user?.first_name, c.influencer_user?.last_name].filter(Boolean).join(' ') || 'Creator',
        reach: c.metrics?.reach || 0,
        impressions: c.metrics?.impressions || 0,
        engagement: c.metrics?.engagement || 0,
      })),
    [filteredCollabs]
  );

  const openCollabEditor = (c: CampaignCollaboration) => {
    setEditCollab(c);
    setCompletedDeliv(String(c.completed_deliverables_count || 0));
    setCollabStatus(c.collaboration_status);
    setReach(String(c.metrics?.reach || 0));
    setImpressions(String(c.metrics?.impressions || 0));
    setEngagement(String(c.metrics?.engagement || 0));
    setClicks(String(c.metrics?.clicks || 0));
    setConversions(String(c.metrics?.conversions || 0));
    setRevenue(String(c.metrics?.revenue || 0));
  };

  const handleSaveCollab = async () => {
    if (!editCollab) return;
    await updateCollab.mutateAsync({
      id: editCollab.id,
      updates: {
        completed_deliverables_count: Number(completedDeliv) || 0,
        collaboration_status: collabStatus,
        metrics: {
          reach: Number(reach) || 0,
          impressions: Number(impressions) || 0,
          engagement: Number(engagement) || 0,
          clicks: Number(clicks) || 0,
          conversions: Number(conversions) || 0,
          revenue: Number(revenue) || 0,
        },
      },
    });
    setEditCollab(null);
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
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => navigate('/business/campaigns')}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                      {campaign?.title || 'Campaign Performance'}
                    </h1>
                    {campaign && <CampaignStatusBadge status={campaign.campaign_status} />}
                  </div>
                  {campaign && (
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {campaign.campaign_code} • {campaign.category} • {getCollaborationTypeLabel(campaign.campaign_type)}
                    </p>
                  )}
                </div>
              </div>

              {campaign && (
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => navigate(`/business/campaigns/${campaign.id}/edit`)}
                    className="gap-1.5 h-9 text-xs"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    Edit
                  </Button>
                  <Button
                    size="sm"
                    onClick={() => navigate(`/business/campaigns/${campaign.id}/applications`)}
                    className="gap-1.5 h-9 text-xs"
                  >
                    <Users className="h-3.5 w-3.5" />
                    Applications ({campaign.applicant_count})
                  </Button>
                </div>
              )}
            </div>

            {isLoading ? (
              <Skeleton className="h-64 w-full rounded-xl" />
            ) : !campaign ? (
              <Card className="p-10 text-center text-sm text-muted-foreground">Campaign not found.</Card>
            ) : (
              <Tabs defaultValue="performance" className="space-y-5">
                <TabsList>
                  <TabsTrigger value="performance">Performance & Analytics</TabsTrigger>
                  <TabsTrigger value="collaborations">Collaborations ({collaborations.length})</TabsTrigger>
                  <TabsTrigger value="brief">Campaign Brief</TabsTrigger>
                </TabsList>

                {/* Performance Tab */}
                <TabsContent value="performance" className="space-y-5 mt-0">
                  {/* Date Filter & Downloads */}
                  <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 rounded-xl border border-border bg-card p-4">
                    <div className="flex flex-wrap items-end gap-3">
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">From Date</Label>
                        <Input type="date" className="h-9 text-xs" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[11px] text-muted-foreground">To Date</Label>
                        <Input type="date" className="h-9 text-xs" value={dateTo} onChange={(e) => setDateTo(e.target.value)} />
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 text-xs gap-1.5"
                        onClick={() => exportCampaignPerformanceCSV(campaign, filteredCollabs)}
                      >
                        <Download className="h-3.5 w-3.5" />
                        Export Excel / CSV
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-9 text-xs gap-1.5"
                        onClick={() => exportCampaignPerformancePrintablePDF(campaign, filteredCollabs)}
                      >
                        <FileText className="h-3.5 w-3.5" />
                        Download PDF Report
                      </Button>
                    </div>
                  </div>

                  {/* Performance KPI Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {[
                      { label: 'Total Applications', value: campaign.applicant_count },
                      { label: 'Influencers Selected', value: `${campaign.accepted_count} / ${campaign.required_influencer_count}` },
                      { label: 'Deliverables Completed', value: metrics.deliverablesCompleted },
                      { label: 'Pending Deliverables', value: metrics.pendingDeliverables },
                      { label: 'Campaign Spending', value: formatINR(metrics.totalSpend) },
                      { label: 'Campaign Reach', value: metrics.totalReach > 0 ? metrics.totalReach.toLocaleString() : '—' },
                      { label: 'Impressions', value: metrics.totalImpressions > 0 ? metrics.totalImpressions.toLocaleString() : '—' },
                      { label: 'Engagement', value: metrics.totalEngagement > 0 ? metrics.totalEngagement.toLocaleString() : '—' },
                      { label: 'Clicks', value: metrics.totalClicks > 0 ? metrics.totalClicks.toLocaleString() : '—' },
                      {
                        label: campaign.enable_affiliate_tracking ? 'Conversions / ROI' : 'Campaign ROI',
                        value: metrics.roi || (campaign.enable_affiliate_tracking ? `${metrics.totalConversions} conv.` : 'Insufficient data'),
                      },
                    ].map((kpi) => (
                      <Card key={kpi.label} className="border border-border">
                        <CardContent className="p-4">
                          <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
                          <p className="text-lg sm:text-xl font-bold text-foreground mt-1">{kpi.value}</p>
                        </CardContent>
                      </Card>
                    ))}
                  </div>

                  {/* Chart */}
                  <Card className="border border-border">
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base">Creator Reach & Engagement Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent className="h-72">
                      {chartData.length === 0 ? (
                        <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                          Accept creator applications and record collaboration metrics to visualize campaign performance.
                        </div>
                      ) : (
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                            <YAxis tick={{ fontSize: 12 }} />
                            <Tooltip />
                            <Bar dataKey="reach" name="Reach" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="impressions" name="Impressions" fill="#0ea5e9" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="engagement" name="Engagement" fill="#10b981" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                {/* Collaborations Tab */}
                <TabsContent value="collaborations" className="space-y-3 mt-0">
                  {collaborations.length === 0 ? (
                    <Card className="p-8 text-center text-sm text-muted-foreground">
                      No accepted collaborations yet. Review and accept applicants to create collaboration records.
                    </Card>
                  ) : (
                    collaborations.map((col) => {
                      const creatorName =
                        [col.influencer_user?.first_name, col.influencer_user?.last_name].filter(Boolean).join(' ') ||
                        'Creator';
                      return (
                        <Card key={col.id} className="border border-border">
                          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-semibold text-sm text-foreground">{creatorName}</span>
                                <Badge variant="outline" className="capitalize">
                                  {col.collaboration_status.replace(/_/g, ' ')}
                                </Badge>
                                <Badge variant="secondary" className="capitalize">
                                  Payment: {col.payment_status}
                                </Badge>
                              </div>
                              <p className="text-muted-foreground">
                                Agreed Amount: <strong className="text-foreground">{formatINR(col.agreed_amount)}</strong> •
                                Deliverables: <strong className="text-foreground">{col.completed_deliverables_count}/{col.total_deliverables_count}</strong> •
                                Reach: {(col.metrics?.reach || 0).toLocaleString()} • Engagement: {(col.metrics?.engagement || 0).toLocaleString()}
                              </p>
                            </div>
                            <Button variant="outline" size="sm" onClick={() => openCollabEditor(col)} className="text-xs">
                              Update Progress & Metrics
                            </Button>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </TabsContent>

                {/* Brief Tab */}
                <TabsContent value="brief" className="mt-0">
                  <Card className="border border-border">
                    <CardContent className="p-5 space-y-4 text-sm">
                      <div>
                        <p className="text-xs font-semibold uppercase text-muted-foreground">Description</p>
                        <p className="mt-1 whitespace-pre-wrap">{campaign.description}</p>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-3 border-t border-border">
                        <div>
                          <span className="text-muted-foreground block">Budget</span>
                          <span className="font-semibold text-foreground">{formatCampaignBudget(campaign)}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block">Deadline</span>
                          <span className="font-semibold text-foreground">
                            {format(new Date(campaign.application_deadline), 'dd MMM yyyy')}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block">Platforms</span>
                          <span className="font-semibold text-foreground capitalize">{campaign.platforms.join(', ')}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block">Approval Status</span>
                          <span className="font-semibold text-foreground capitalize">{campaign.approval_status}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            )}
          </div>
        </main>
      </div>
      <MobileBottomNav />

      {/* Collaboration Progress & Metrics Update Modal */}
      <Dialog open={Boolean(editCollab)} onOpenChange={(o) => !o && setEditCollab(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Collaboration Progress</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-2 gap-3 py-2 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">Status</Label>
              <Select value={collabStatus} onValueChange={(v) => setCollabStatus(v as any)}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="submitted">Submitted</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Deliverables Done</Label>
              <Input type="number" min={0} value={completedDeliv} onChange={(e) => setCompletedDeliv(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Reach</Label>
              <Input type="number" min={0} value={reach} onChange={(e) => setReach(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Impressions</Label>
              <Input type="number" min={0} value={impressions} onChange={(e) => setImpressions(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Engagement</Label>
              <Input type="number" min={0} value={engagement} onChange={(e) => setEngagement(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Clicks</Label>
              <Input type="number" min={0} value={clicks} onChange={(e) => setClicks(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Conversions</Label>
              <Input type="number" min={0} value={conversions} onChange={(e) => setConversions(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Attributed Revenue (₹)</Label>
              <Input type="number" min={0} value={revenue} onChange={(e) => setRevenue(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditCollab(null)}>Cancel</Button>
            <Button disabled={updateCollab.isPending} onClick={handleSaveCollab}>Save Updates</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default BusinessCampaignDetailPage;
