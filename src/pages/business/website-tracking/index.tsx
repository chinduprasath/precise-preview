import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
  Activity,
  ArrowRight,
  BarChart3,
  Globe,
  IndianRupee,
  MousePointerClick,
  Percent,
  Plus,
  Plug,
  ShieldCheck,
  ShoppingBag,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  ConnectionTestResult,
  TRACKING_INTEGRATIONS,
  TrackingIntegrationType,
  WebsiteTrackingEvent,
  WebsiteTrackingSite,
} from '@/types/websiteTracking';
import {
  createTrackingSite,
  disconnectTrackingSite,
  listTrackingEvents,
  listTrackingSites,
  testWebsiteConnection,
  updateTrackingSite,
} from '@/services/websiteTrackingService';
import {
  DownloadPluginDropdown,
  IntegrationIcon,
  getIntegrationIconBg,
} from '@/components/tracking/DownloadPluginDropdown';
import { IntegrationStatusCard } from '@/components/tracking/IntegrationStatusCard';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

// Sample preview analytics data displayed when live site events are not yet flowing
const SAMPLE_DAILY_TRACKING_TREND = [
  { date: 'Nov 30', visits: 980, conversions: 28, revenue: 36400 },
  { date: 'Dec 01', visits: 1120, conversions: 34, revenue: 44200 },
  { date: 'Dec 02', visits: 1050, conversions: 31, revenue: 40300 },
  { date: 'Dec 03', visits: 1290, conversions: 42, revenue: 54600 },
  { date: 'Dec 04', visits: 1410, conversions: 48, revenue: 62400 },
  { date: 'Dec 05', visits: 1350, conversions: 44, revenue: 57200 },
  { date: 'Dec 06', visits: 1580, conversions: 56, revenue: 72800 },
  { date: 'Dec 07', visits: 1490, conversions: 51, revenue: 66300 },
  { date: 'Dec 08', visits: 1640, conversions: 59, revenue: 76700 },
  { date: 'Dec 09', visits: 1720, conversions: 63, revenue: 81900 },
  { date: 'Dec 10', visits: 1690, conversions: 60, revenue: 78000 },
  { date: 'Dec 11', visits: 1850, conversions: 68, revenue: 88400 },
  { date: 'Dec 12', visits: 1940, conversions: 72, revenue: 93600 },
  { date: 'Dec 13', visits: 2110, conversions: 79, revenue: 102700 },
];

const SAMPLE_CREATOR_ATTRIBUTION = [
  { creator: '@priya_fashion', visits: 4820, conversions: 86, revenue: 168400 },
  { creator: '@travelbug_akash', visits: 3940, conversions: 64, revenue: 142800 },
  { creator: '@foodieanjali', visits: 3410, conversions: 52, revenue: 109500 },
  { creator: '@fitwithneha', visits: 2890, conversions: 47, revenue: 94200 },
  { creator: '@techbyrohan', visits: 2180, conversions: 38, revenue: 86900 },
];

const SAMPLE_EVENT_FUNNEL = [
  { event: 'Page View', count: 18420, rate: '100%' },
  { event: 'Product View', count: 9640, rate: '52.3%' },
  { event: 'Add to Cart', count: 2480, rate: '13.5%' },
  { event: 'Initiate Checkout', count: 912, rate: '4.95%' },
  { event: 'Lead Submitted', count: 642, rate: '3.48%' },
  { event: 'Purchase Completed', count: 287, rate: '1.56%' },
];

const SAMPLE_RECENT_EVENTS: Array<{
  id: string;
  eventName: string;
  integrationType: TrackingIntegrationType;
  sourceUrl: string;
  influencerRef: string;
  eventValue: number | null;
  currency: string;
  receivedAt: string;
}> = [
  {
    id: 'sample-1',
    eventName: 'purchase',
    integrationType: 'shopify',
    sourceUrl: '/checkouts/thank-you?ik_ref=priya_fashion',
    influencerRef: '@priya_fashion',
    eventValue: 3499,
    currency: 'INR',
    receivedAt: new Date(Date.now() - 8 * 60_000).toISOString(),
  },
  {
    id: 'sample-2',
    eventName: 'add_to_cart',
    integrationType: 'wordpress',
    sourceUrl: '/product/summer-glow-serum?ik_ref=kavyaglow',
    influencerRef: '@kavyaglow',
    eventValue: 1299,
    currency: 'INR',
    receivedAt: new Date(Date.now() - 22 * 60_000).toISOString(),
  },
  {
    id: 'sample-3',
    eventName: 'lead_submitted',
    integrationType: 'api',
    sourceUrl: '/book-demo?ik_ref=techbyrohan',
    influencerRef: '@techbyrohan',
    eventValue: null,
    currency: 'INR',
    receivedAt: new Date(Date.now() - 41 * 60_000).toISOString(),
  },
  {
    id: 'sample-4',
    eventName: 'purchase',
    integrationType: 'javascript_sdk',
    sourceUrl: '/order-confirmed?ik_ref=travelbug_akash',
    influencerRef: '@travelbug_akash',
    eventValue: 5999,
    currency: 'INR',
    receivedAt: new Date(Date.now() - 65 * 60_000).toISOString(),
  },
  {
    id: 'sample-5',
    eventName: 'initiate_checkout',
    integrationType: 'shopify',
    sourceUrl: '/checkout?ik_ref=foodieanjali',
    influencerRef: '@foodieanjali',
    eventValue: 2150,
    currency: 'INR',
    receivedAt: new Date(Date.now() - 102 * 60_000).toISOString(),
  },
];

export default function WebsiteTrackingPage() {
  const navigate = useNavigate();
  const { toast } = useToast();

  const [sites, setSites] = useState<WebsiteTrackingSite[]>([]);
  const [activeSiteId, setActiveSiteId] = useState<string>('');
  const [events, setEvents] = useState<WebsiteTrackingEvent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isTesting, setIsTesting] = useState(false);
  const [lastTestResult, setLastTestResult] = useState<ConnectionTestResult | null>(null);
  const [analyticsRange, setAnalyticsRange] = useState<'7d' | '14d' | '30d'>('14d');

  // Add Website Modal state
  const [addOpen, setAddOpen] = useState(false);
  const [newSiteName, setNewSiteName] = useState('');
  const [newSiteUrl, setNewSiteUrl] = useState('');
  const [newSiteIntegration, setNewSiteIntegration] = useState<TrackingIntegrationType>('javascript_sdk');
  const [creatingSite, setCreatingSite] = useState(false);

  const activeSite = sites.find((s) => s.id === activeSiteId) || sites[0] || null;

  const loadSites = async (preferredId?: string) => {
    setIsLoading(true);
    try {
      const data = await listTrackingSites();
      setSites(data);
      const chosen =
        (preferredId && data.find((s) => s.id === preferredId)?.id) ||
        (activeSiteId && data.find((s) => s.id === activeSiteId)?.id) ||
        data[0]?.id ||
        '';
      setActiveSiteId(chosen);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSites();
  }, []);

  useEffect(() => {
    if (!activeSite?.id) return;
    setLastTestResult(null);
    listTrackingEvents(activeSite.id).then(setEvents);
  }, [activeSite?.id]);

  const handleSelectIntegration = async (integration: TrackingIntegrationType) => {
    if (!activeSite) {
      setNewSiteIntegration(integration);
      setAddOpen(true);
      return;
    }

    if (activeSite.selectedIntegration !== integration) {
      const updated = await updateTrackingSite(activeSite.id, {
        selectedIntegration: integration,
        installationStatus:
          activeSite.installationStatus === 'not_installed' ? 'in_progress' : activeSite.installationStatus,
      });
      if (updated) {
        setSites((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      }
    }

    navigate(`/business/website-tracking/install/${integration}?siteId=${activeSite.id}`);
  };

  const handleAddWebsite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSiteName.trim() || !newSiteUrl.trim()) {
      toast({
        title: 'Website Details Required',
        description: 'Enter both Website Name and Website URL.',
        variant: 'destructive',
      });
      return;
    }
    setCreatingSite(true);
    try {
      const created = await createTrackingSite({
        websiteName: newSiteName,
        websiteUrl: newSiteUrl,
        selectedIntegration: newSiteIntegration,
      });
      setSites((prev) => [created, ...prev]);
      setActiveSiteId(created.id);
      setNewSiteName('');
      setNewSiteUrl('');
      setAddOpen(false);
      toast({
        title: 'Website Added',
        description: `Assigned Tracking ID ${created.trackingId}. Ready to install ${created.selectedIntegration}.`,
      });
    } finally {
      setCreatingSite(false);
    }
  };

  const handleReconnect = async (): Promise<ConnectionTestResult> => {
    if (!activeSite) {
      return {
        verified: false,
        status: 'awaiting_event',
        checkedAt: new Date().toISOString(),
        message: 'No website selected.',
        diagnostics: [],
      };
    }
    setIsTesting(true);
    try {
      const result = await testWebsiteConnection(activeSite);
      setLastTestResult(result);
      await loadSites(activeSite.id);
      const refreshedEvents = await listTrackingEvents(activeSite.id);
      setEvents(refreshedEvents);
      toast({
        title: result.verified ? 'Connection Verified' : 'Verification Pending',
        description: result.message,
        variant: result.verified ? 'default' : 'destructive',
      });
      return result;
    } finally {
      setIsTesting(false);
    }
  };

  const handleDisconnect = async () => {
    if (!activeSite) return;
    const updated = await disconnectTrackingSite(activeSite.id);
    if (updated) {
      setSites((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
      setLastTestResult(null);
      toast({
        title: 'Integration Disconnected',
        description: `${activeSite.websiteName} has been disconnected.`,
      });
    }
  };

  const trendSeries =
    analyticsRange === '7d'
      ? SAMPLE_DAILY_TRACKING_TREND.slice(-7)
      : SAMPLE_DAILY_TRACKING_TREND;

  const isShowingSampleEvents = events.length === 0;

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Page Header — Single Clean Aligned Toolbar Row on Desktop */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                    <Plug className="w-5 h-5" />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
                    Website Tracking &amp; Integrations
                  </h1>
                </div>
                <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                  Install the InfluencerKonnect tracking plugin, SDK, Shopify Web Pixel, or Server-Side API to measure verified creator conversions.
                </p>
              </div>

              <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 shrink-0">
                {sites.length > 0 && (
                  <Select value={activeSiteId} onValueChange={setActiveSiteId}>
                    <SelectTrigger className="w-[185px] h-9 text-xs bg-background">
                      <Globe className="w-3.5 h-3.5 text-muted-foreground mr-1.5 shrink-0" />
                      <SelectValue placeholder="Select website" />
                    </SelectTrigger>
                    <SelectContent>
                      {sites.map((site) => (
                        <SelectItem key={site.id} value={site.id} className="text-xs">
                          {site.websiteName}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                <Button
                  variant="outline"
                  onClick={() => setAddOpen(true)}
                  className="gap-1.5 h-9 text-xs px-3 whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Website
                </Button>

                <DownloadPluginDropdown
                  onSelectIntegration={handleSelectIntegration}
                  selectedIntegration={activeSite?.selectedIntegration}
                  className="h-9 text-xs px-3.5 whitespace-nowrap"
                />
              </div>
            </div>

            {/* Active Website Integration Status */}
            {!isLoading && activeSite && (
              <IntegrationStatusCard
                site={activeSite}
                onOpenWizard={() =>
                  navigate(
                    `/business/website-tracking/install/${activeSite.selectedIntegration}?siteId=${activeSite.id}`
                  )
                }
                onReconnect={handleReconnect}
                onDisconnect={handleDisconnect}
                isTesting={isTesting}
                lastTestResult={lastTestResult}
              />
            )}

            {/* Website Tracking Analytics Section (Preview Data until live events arrive) */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-primary" />
                      Website Tracking Analytics
                    </h2>
                    {isShowingSampleEvents && (
                      <Badge
                        variant="outline"
                        className="text-[10px] font-medium bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300"
                      >
                        Sample Preview Data
                      </Badge>
                    )}
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Creator-attributed website traffic, lead submissions, conversions, and revenue overview.
                  </p>
                </div>

                <Select
                  value={analyticsRange}
                  onValueChange={(v) => setAnalyticsRange(v as '7d' | '14d' | '30d')}
                >
                  <SelectTrigger className="w-[140px] h-8 text-xs bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="7d" className="text-xs">Last 7 Days</SelectItem>
                    <SelectItem value="14d" className="text-xs">Last 14 Days</SelectItem>
                    <SelectItem value="30d" className="text-xs">Last 30 Days</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* 5 Analytics KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
                <Card className="border-border/80 shadow-xs">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-medium">Tracked Visits</span>
                      <MousePointerClick className="w-4 h-4 text-primary" />
                    </div>
                    <div className="text-xl font-bold text-foreground mt-1.5">
                      {analyticsRange === '7d' ? '12,340' : analyticsRange === '30d' ? '39,840' : '18,420'}
                    </div>
                    <span className="text-[11px] font-medium text-emerald-600 inline-flex items-center gap-0.5 mt-1">
                      <TrendingUp className="w-3 h-3" /> +24.6% vs prev
                    </span>
                  </CardContent>
                </Card>

                <Card className="border-border/80 shadow-xs">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-medium">Attributed Leads</span>
                      <UserCheck className="w-4 h-4 text-blue-600" />
                    </div>
                    <div className="text-xl font-bold text-foreground mt-1.5">
                      {analyticsRange === '7d' ? '384' : analyticsRange === '30d' ? '1,390' : '642'}
                    </div>
                    <span className="text-[11px] font-medium text-emerald-600 inline-flex items-center gap-0.5 mt-1">
                      <TrendingUp className="w-3 h-3" /> +18.2% vs prev
                    </span>
                  </CardContent>
                </Card>

                <Card className="border-border/80 shadow-xs">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-medium">Conversions</span>
                      <ShoppingBag className="w-4 h-4 text-emerald-600" />
                    </div>
                    <div className="text-xl font-bold text-foreground mt-1.5">
                      {analyticsRange === '7d' ? '176' : analyticsRange === '30d' ? '612' : '287'}
                    </div>
                    <span className="text-[11px] font-medium text-emerald-600 inline-flex items-center gap-0.5 mt-1">
                      <TrendingUp className="w-3 h-3" /> +31.4% vs prev
                    </span>
                  </CardContent>
                </Card>

                <Card className="border-border/80 shadow-xs">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-medium">Attributed Revenue</span>
                      <IndianRupee className="w-4 h-4 text-indigo-600" />
                    </div>
                    <div className="text-xl font-bold text-foreground mt-1.5">
                      {analyticsRange === '7d' ? '₹3,91,800' : analyticsRange === '30d' ? '₹12,48,500' : '₹6,01,800'}
                    </div>
                    <span className="text-[11px] font-medium text-emerald-600 inline-flex items-center gap-0.5 mt-1">
                      <TrendingUp className="w-3 h-3" /> +28.9% vs prev
                    </span>
                  </CardContent>
                </Card>

                <Card className="border-border/80 shadow-xs col-span-2 lg:col-span-1">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground font-medium">Conversion Rate</span>
                      <Percent className="w-4 h-4 text-amber-600" />
                    </div>
                    <div className="text-xl font-bold text-foreground mt-1.5">
                      {analyticsRange === '7d' ? '1.43%' : analyticsRange === '30d' ? '1.54%' : '1.56%'}
                    </div>
                    <span className="text-[11px] font-medium text-emerald-600 inline-flex items-center gap-0.5 mt-1">
                      <TrendingUp className="w-3 h-3" /> +0.34% lift
                    </span>
                  </CardContent>
                </Card>
              </div>

              {/* Charts Row: Traffic & Conversions Trend + Top Referring Creators */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                <Card className="lg:col-span-7 border-border/80 shadow-xs">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold">
                      Tracked Visits &amp; Conversions Trend
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Daily influencer-referred website visits and verified purchase conversions
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-2">
                    <div className="h-[240px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={trendSeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                          <defs>
                            <linearGradient id="ikVisitsGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.28} />
                              <stop offset="95%" stopColor="#4F46E5" stopOpacity={0.02} />
                            </linearGradient>
                            <linearGradient id="ikConvGrad" x1="0" y1="0" x2="0" y2="1">
                              <stop offset="5%" stopColor="#10B981" stopOpacity={0.32} />
                              <stop offset="95%" stopColor="#10B981" stopOpacity={0.02} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                          <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                          <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'hsl(var(--background))',
                              borderColor: 'hsl(var(--border))',
                              borderRadius: '8px',
                              fontSize: '12px',
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="visits"
                            name="Tracked Visits"
                            stroke="#4F46E5"
                            strokeWidth={2}
                            fill="url(#ikVisitsGrad)"
                          />
                          <Area
                            type="monotone"
                            dataKey="conversions"
                            name="Conversions"
                            stroke="#10B981"
                            strokeWidth={2}
                            fill="url(#ikConvGrad)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>

                <Card className="lg:col-span-5 border-border/80 shadow-xs">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-bold">
                      Top Referring Influencers (Revenue ₹)
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Attributed revenue by creator referral tag (<code className="font-mono">ik_ref</code>)
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="pt-2">
                    <div className="h-[240px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={SAMPLE_CREATOR_ATTRIBUTION}
                          layout="vertical"
                          margin={{ top: 4, right: 16, left: 10, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                          <XAxis
                            type="number"
                            tick={{ fontSize: 10 }}
                            tickFormatter={(val) => `₹${Math.round(val / 1000)}k`}
                            stroke="hsl(var(--muted-foreground))"
                          />
                          <YAxis
                            type="category"
                            dataKey="creator"
                            width={108}
                            tick={{ fontSize: 11 }}
                            stroke="hsl(var(--muted-foreground))"
                          />
                          <Tooltip
                            formatter={(value: number) => [`₹${value.toLocaleString('en-IN')}`, 'Attributed Revenue']}
                            contentStyle={{
                              backgroundColor: 'hsl(var(--background))',
                              borderColor: 'hsl(var(--border))',
                              borderRadius: '8px',
                              fontSize: '12px',
                            }}
                          />
                          <Bar dataKey="revenue" fill="#4F46E5" radius={[0, 6, 6, 0]} barSize={20} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Event Conversion Funnel Strip */}
              <Card className="border-border/80 shadow-xs">
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-bold">Conversion Event Funnel</CardTitle>
                  <CardDescription className="text-xs">
                    Breakdown of tracked events from initial creator landing page visit to completed purchase
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                  {SAMPLE_EVENT_FUNNEL.map((stage) => (
                    <div
                      key={stage.event}
                      className="p-3 rounded-xl border border-border/70 bg-muted/20 space-y-1"
                    >
                      <span className="text-[11px] font-medium text-muted-foreground block truncate">
                        {stage.event}
                      </span>
                      <div className="text-base font-bold text-foreground">
                        {stage.count.toLocaleString('en-IN')}
                      </div>
                      <Badge variant="secondary" className="text-[10px] font-medium">
                        {stage.rate} of visits
                      </Badge>
                    </div>
                  ))}
                </CardContent>
              </Card>
            </div>

            {/* Available Integrations Directory */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-foreground">
                    Supported Tracking Integrations
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    All integrations stream into a single common InfluencerKonnect conversion schema.
                  </p>
                </div>
                <Badge variant="outline" className="hidden sm:inline-flex items-center gap-1 text-xs">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Unified Event Schema
                </Badge>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                {TRACKING_INTEGRATIONS.map((item) => {
                  const isActive = activeSite?.selectedIntegration === item.id;
                  return (
                    <Card
                      key={item.id}
                      className={cn(
                        'transition-all hover:shadow-sm flex flex-col justify-between',
                        isActive ? 'border-primary/50 ring-1 ring-primary/15' : 'border-border/80'
                      )}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex items-start justify-between gap-2">
                          <div
                            className={cn(
                              'w-10 h-10 rounded-lg border flex items-center justify-center',
                              getIntegrationIconBg(item.id)
                            )}
                          >
                            <IntegrationIcon type={item.id} className="w-5 h-5" />
                          </div>
                          <Badge variant="secondary" className="text-[10px] font-medium">
                            {item.installMethod}
                          </Badge>
                        </div>
                        <CardTitle className="text-sm font-bold pt-2 flex items-center gap-2">
                          {item.name}
                          {isActive && (
                            <Badge className="text-[10px] py-0 h-4 bg-primary/10 text-primary hover:bg-primary/10 border-0">
                              Selected
                            </Badge>
                          )}
                        </CardTitle>
                        <CardDescription className="text-xs leading-relaxed">
                          {item.shortDescription}
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="pt-0 space-y-3">
                        <div className="text-[11px] text-muted-foreground flex items-center justify-between pt-2 border-t border-border/60">
                          <span>{item.version}</span>
                          <span>Setup: {item.estimatedSetupTime}</span>
                        </div>
                        <Button
                          variant={isActive ? 'default' : 'outline'}
                          size="sm"
                          className="w-full gap-1.5 text-xs"
                          onClick={() => handleSelectIntegration(item.id)}
                        >
                          <span>{isActive ? 'Open Setup Wizard' : 'Install & Configure'}</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </Button>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            </div>

            {/* Recent Tracking Events Table (Live events when available, clearly labeled Sample Preview otherwise) */}
            <Card className="border-border/80 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/60">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2">
                      <CardTitle className="text-base font-bold flex items-center gap-2">
                        <Activity className="w-4 h-4 text-primary" />
                        Recent Tracking Events
                      </CardTitle>
                      {isShowingSampleEvents && (
                        <Badge
                          variant="outline"
                          className="text-[10px] bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300"
                        >
                          Sample Preview
                        </Badge>
                      )}
                    </div>
                    <CardDescription className="text-xs mt-0.5">
                      {isShowingSampleEvents
                        ? `Preview of tracked conversion events. Complete installation and run Test Connection to stream live events for ${activeSite?.websiteName || 'your website'}.`
                        : `Real-time verified events received for ${activeSite?.websiteName || 'your website'}.`}
                    </CardDescription>
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {isShowingSampleEvents ? `${SAMPLE_RECENT_EVENTS.length} sample` : `${events.length} live`}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="text-xs">Event</TableHead>
                        <TableHead className="text-xs">Integration</TableHead>
                        <TableHead className="text-xs">Creator Ref</TableHead>
                        <TableHead className="text-xs">Source URL</TableHead>
                        <TableHead className="text-xs">Value</TableHead>
                        <TableHead className="text-xs">Received</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(isShowingSampleEvents ? SAMPLE_RECENT_EVENTS : events).map((ev) => (
                        <TableRow key={ev.id}>
                          <TableCell className="text-xs font-medium">
                            <div className="flex items-center gap-1.5">
                              <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-[11px]">
                                {ev.eventName}
                              </code>
                              {'isTest' in ev && ev.isTest && (
                                <Badge variant="secondary" className="text-[10px]">
                                  Test
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-xs capitalize text-muted-foreground">
                            {ev.integrationType.replace('_', ' ')}
                          </TableCell>
                          <TableCell className="text-xs font-medium text-primary">
                            {ev.influencerRef || '—'}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground max-w-[240px] truncate">
                            {ev.sourceUrl || '—'}
                          </TableCell>
                          <TableCell className="text-xs font-semibold">
                            {ev.eventValue !== null && ev.eventValue !== undefined
                              ? `₹${ev.eventValue.toLocaleString('en-IN')}`
                              : '—'}
                          </TableCell>
                          <TableCell className="text-xs text-muted-foreground">
                            {format(new Date(ev.receivedAt), 'MMM dd, hh:mm a')}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </main>
        <MobileBottomNav />
      </div>

      {/* Add Website Dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add Website for Tracking</DialogTitle>
            <DialogDescription>
              Register a website property to generate a dedicated Website Tracking ID and credentials.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleAddWebsite} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="site-name" className="text-xs">
                Website Name *
              </Label>
              <Input
                id="site-name"
                placeholder="e.g., NovaGlow Online Store"
                value={newSiteName}
                onChange={(e) => setNewSiteName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="site-url" className="text-xs">
                Website URL *
              </Label>
              <Input
                id="site-url"
                placeholder="https://novaglow.in"
                value={newSiteUrl}
                onChange={(e) => setNewSiteUrl(e.target.value)}
                required
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Preferred Integration</Label>
              <Select
                value={newSiteIntegration}
                onValueChange={(v) => setNewSiteIntegration(v as TrackingIntegrationType)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {TRACKING_INTEGRATIONS.map((item) => (
                    <SelectItem key={item.id} value={item.id}>
                      {item.name} — {item.installMethod}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={creatingSite}>
                {creatingSite ? 'Creating...' : 'Add Website'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
