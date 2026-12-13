import React, { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format } from 'date-fns';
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
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  ExternalLink,
  Megaphone,
  MessageSquare,
  Plus,
  Rocket,
  Send,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  useAddSmmAdCampaign,
  useAddSmmContentItem,
  useSmmWorkspaceBundle,
  useToggleWorkspaceChecklist,
  useUpdateSmmContentStatus,
  useUpdateWorkspaceAccountAccess,
} from '@/hooks/useSmm';
import type { SmmContentApprovalStatus, SmmContentItem, SmmContentType } from '@/types/smm';
import { formatINR } from '@/types/marketplace';

type WorkspaceTab = 'accounts' | 'approvals' | 'calendar' | 'publishing' | 'advertising' | 'analytics';

const CONTENT_STATUS_STYLE: Record<SmmContentApprovalStatus, string> = {
  planned: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
  pending_approval: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300',
  changes_requested: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300',
  approved: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300',
  published: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
};

const SmmClientWorkspacePage: React.FC = () => {
  const { workspaceId } = useParams<{ workspaceId: string }>();
  const navigate = useNavigate();

  const { data: bundle, isLoading } = useSmmWorkspaceBundle(workspaceId);
  const addContentMutation = useAddSmmContentItem();
  const updateContentMutation = useUpdateSmmContentStatus();
  const addAdMutation = useAddSmmAdCampaign();
  const toggleChecklistMutation = useToggleWorkspaceChecklist();
  const updateAccessMutation = useUpdateWorkspaceAccountAccess();

  const [activeTab, setActiveTab] = useState<WorkspaceTab>('accounts');
  const [calendarPlatformFilter, setCalendarPlatformFilter] = useState<string>('all');

  // Revision / Publish dialogs
  const [revisionTarget, setRevisionTarget] = useState<SmmContentItem | null>(null);
  const [revisionNote, setRevisionNote] = useState('');
  const [publishTarget, setPublishTarget] = useState<SmmContentItem | null>(null);
  const [publishedUrlInput, setPublishedUrlInput] = useState('');

  // Add Content Modal
  const [addContentOpen, setAddContentOpen] = useState(false);
  const [newContentTitle, setNewContentTitle] = useState('');
  const [newContentPlatform, setNewContentPlatform] = useState('instagram');
  const [newContentType, setNewContentType] = useState<SmmContentType>('reel');
  const [newContentCaption, setNewContentCaption] = useState('');
  const [newContentHashtags, setNewContentHashtags] = useState('');
  const [newContentMediaUrl, setNewContentMediaUrl] = useState('');
  const [newContentDate, setNewContentDate] = useState(
    new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10)
  );

  // Add Ad Campaign Modal
  const [addAdOpen, setAddAdOpen] = useState(false);
  const [newAdName, setNewAdName] = useState('');
  const [newAdPlatform, setNewAdPlatform] = useState('Meta Ads (Instagram & Facebook)');
  const [newAdObjective, setNewAdObjective] = useState('Conversions / Lead Generation');
  const [newAdBudget, setNewAdBudget] = useState(50000);

  const contentItems = bundle?.contentItems || [];
  const adCampaigns = bundle?.adCampaigns || [];
  const analytics = bundle?.analytics || [];

  const pendingApprovals = useMemo(
    () => contentItems.filter((c) => ['pending_approval', 'changes_requested'].includes(c.approval_status)),
    [contentItems]
  );

  const approvedQueue = useMemo(
    () => contentItems.filter((c) => c.approval_status === 'approved'),
    [contentItems]
  );

  const publishedLog = useMemo(
    () => contentItems.filter((c) => c.approval_status === 'published'),
    [contentItems]
  );

  const filteredCalendar = useMemo(
    () =>
      calendarPlatformFilter === 'all'
        ? contentItems
        : contentItems.filter((c) => c.platform.toLowerCase() === calendarPlatformFilter.toLowerCase()),
    [contentItems, calendarPlatformFilter]
  );

  const adTotals = useMemo(() => {
    const budget = adCampaigns.reduce((s, a) => s + Number(a.budget || 0), 0);
    const spend = adCampaigns.reduce((s, a) => s + Number(a.spend || 0), 0);
    const impressions = adCampaigns.reduce((s, a) => s + Number(a.impressions || 0), 0);
    const clicks = adCampaigns.reduce((s, a) => s + Number(a.clicks || 0), 0);
    const conversions = adCampaigns.reduce((s, a) => s + Number(a.conversions || 0), 0);
    const avgRoas =
      adCampaigns.length > 0
        ? Number((adCampaigns.reduce((s, a) => s + Number(a.roas || 0), 0) / adCampaigns.length).toFixed(2))
        : 0;
    return {
      budget,
      spend,
      impressions,
      clicks,
      ctr: impressions > 0 ? Number(((clicks / impressions) * 100).toFixed(2)) : 0,
      conversions,
      avgRoas,
    };
  }, [adCampaigns]);

  const analyticsSummary = useMemo(() => {
    const totalReach = analytics.reduce((s, a) => s + Number(a.reach || 0), 0);
    const totalImpressions = analytics.reduce((s, a) => s + Number(a.impressions || 0), 0);
    const totalClicks = analytics.reduce((s, a) => s + Number(a.website_clicks || 0), 0);
    const totalLeads = analytics.reduce((s, a) => s + Number(a.leads_generated || 0), 0);
    const avgEng =
      analytics.length > 0
        ? Number((analytics.reduce((s, a) => s + Number(a.engagement_rate || 0), 0) / analytics.length).toFixed(2))
        : 0;
    const byPlatform: Record<string, { platform: string; reach: number; leads: number }> = {};
    analytics.forEach((a) => {
      const k = a.platform;
      byPlatform[k] = byPlatform[k] || { platform: k, reach: 0, leads: 0 };
      byPlatform[k].reach += Number(a.reach || 0);
      byPlatform[k].leads += Number(a.leads_generated || 0);
    });
    return {
      totalReach,
      totalImpressions,
      totalClicks,
      totalLeads,
      avgEng,
      platformBreakdown: Object.values(byPlatform),
    };
  }, [analytics]);

  const handleCreateContent = async () => {
    if (!bundle?.workspace.id || !newContentTitle.trim()) return;
    await addContentMutation.mutateAsync({
      workspace_id: bundle.workspace.id,
      title: newContentTitle.trim(),
      platform: newContentPlatform,
      content_type: newContentType,
      caption: newContentCaption.trim(),
      hashtags: newContentHashtags.trim() || null,
      media_url: newContentMediaUrl.trim() || null,
      scheduled_for: new Date(`${newContentDate}T11:00:00`).toISOString(),
      approval_status: 'pending_approval',
      created_by_role: localStorage.getItem('userType') || 'admin',
    });
    setNewContentTitle('');
    setNewContentCaption('');
    setNewContentHashtags('');
    setNewContentMediaUrl('');
    setAddContentOpen(false);
  };

  const handleCreateAd = async () => {
    if (!bundle?.workspace.id || !newAdName.trim()) return;
    await addAdMutation.mutateAsync({
      workspace_id: bundle.workspace.id,
      campaign_name: newAdName.trim(),
      platform: newAdPlatform,
      objective: newAdObjective,
      status: 'active',
      budget: Number(newAdBudget) || 0,
      spend: 0,
      impressions: 0,
      clicks: 0,
      leads: 0,
      conversions: 0,
      roas: 0,
      start_date: new Date().toISOString().slice(0, 10),
      end_date: null,
    });
    setNewAdName('');
    setAddAdOpen(false);
  };

  const TABS: Array<{ id: WorkspaceTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }> = [
    { id: 'accounts', label: 'Account Management', icon: Users },
    { id: 'approvals', label: 'Content Approvals', icon: ShieldCheck, badge: pendingApprovals.length },
    { id: 'calendar', label: 'Content Calendar', icon: Calendar },
    { id: 'publishing', label: 'Publishing', icon: Send, badge: approvedQueue.length },
    { id: 'advertising', label: 'Advertising', icon: Megaphone },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  ];

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-7xl mx-auto space-y-5">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => navigate('/services/social-media-management')}
              className="gap-1.5 -ml-2 h-8 text-xs text-muted-foreground"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to SMM Requests
            </Button>

            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-24 rounded-xl" />
                <Skeleton className="h-72 rounded-xl" />
              </div>
            ) : !bundle ? (
              <Card className="p-10 text-center space-y-3">
                <p className="font-semibold text-foreground">Workspace Not Found</p>
                <Button variant="outline" size="sm" onClick={() => navigate('/services/social-media-management')}>
                  Return to Requests
                </Button>
              </Card>
            ) : (
              <>
                {/* Workspace Header */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-2">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="outline" className="font-mono text-xs text-primary border-primary/30 bg-primary/5">
                        {bundle.workspace.workspace_code}
                      </Badge>
                      <Badge className="bg-emerald-600 text-white text-[10px]">
                        Service Active • Direct Agency Team
                      </Badge>
                    </div>
                    <h1 className="text-xl sm:text-2xl font-bold text-foreground mt-1.5">
                      {bundle.workspace.brand_name} — Social Media Workspace
                    </h1>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Account Lead: <strong className="text-foreground">{bundle.workspace.account_manager}</strong> • Strategist:{' '}
                      <strong className="text-foreground">{bundle.workspace.strategist}</strong>
                    </p>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap">
                    <Button size="sm" variant="outline" className="gap-1.5 text-xs" onClick={() => setAddAdOpen(true)}>
                      <Megaphone className="h-3.5 w-3.5" />
                      Add Paid Campaign
                    </Button>
                    <Button size="sm" className="gap-1.5 text-xs" onClick={() => setAddContentOpen(true)}>
                      <Plus className="h-3.5 w-3.5" />
                      Add Content Piece
                    </Button>
                  </div>
                </div>

                {/* Horizontal 6-Tab Workspace Bar */}
                <div className="border-b border-border">
                  <nav className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5">
                    {TABS.map((t) => {
                      const Icon = t.icon;
                      const active = activeTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => setActiveTab(t.id)}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${
                            active
                              ? 'bg-primary text-primary-foreground shadow-sm'
                              : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5 shrink-0" />
                          <span>{t.label}</span>
                          {t.badge !== undefined && t.badge > 0 && (
                            <span
                              className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${
                                active ? 'bg-white/20 text-white' : 'bg-primary/15 text-primary'
                              }`}
                            >
                              {t.badge}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </nav>
                </div>

                {/* TAB 1: ACCOUNT MANAGEMENT */}
                {activeTab === 'accounts' && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <div className="lg:col-span-2 space-y-5">
                      {/* Connected Social Accounts */}
                      <Card className="border border-border">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base">Managed Social Media Accounts</CardTitle>
                          <CardDescription className="text-xs">
                            Accounts authorized for content scheduling, community management, and paid advertising.
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {bundle.workspace.connected_accounts.length === 0 ? (
                            <p className="text-xs text-muted-foreground">No accounts connected yet.</p>
                          ) : (
                            bundle.workspace.connected_accounts.map((acc) => (
                              <div
                                key={acc.id}
                                className="p-3.5 rounded-xl border border-border flex flex-wrap items-center justify-between gap-3"
                              >
                                <div className="space-y-0.5">
                                  <div className="flex items-center gap-2">
                                    <Badge variant="secondary" className="capitalize text-xs">
                                      {acc.platform}
                                    </Badge>
                                    <span className="font-semibold text-sm text-foreground">{acc.handle || acc.platform}</span>
                                    <Badge
                                      variant="outline"
                                      className={`text-[10px] capitalize ${
                                        acc.access_status === 'connected'
                                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                          : 'bg-amber-50 text-amber-700 border-amber-200'
                                      }`}
                                    >
                                      {acc.access_status.replace(/_/g, ' ')}
                                    </Badge>
                                  </div>
                                  <p className="text-xs text-muted-foreground">
                                    {acc.followers} followers • {acc.ad_account_linked ? 'Ad Account Linked' : 'Organic Only'}
                                  </p>
                                </div>

                                <div className="flex items-center gap-2">
                                  {acc.profile_url && (
                                    <Button size="sm" variant="ghost" className="h-8 text-xs gap-1" asChild>
                                      <a href={acc.profile_url} target="_blank" rel="noreferrer">
                                        Profile <ExternalLink className="h-3 w-3" />
                                      </a>
                                    </Button>
                                  )}
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    className="h-8 text-xs"
                                    onClick={() =>
                                      updateAccessMutation.mutate({
                                        workspaceId: bundle.workspace.id,
                                        accountId: acc.id,
                                        status: acc.access_status === 'connected' ? 'pending_access' : 'connected',
                                        currentAccounts: bundle.workspace.connected_accounts,
                                      })
                                    }
                                  >
                                    {acc.access_status === 'connected' ? 'Mark Pending' : 'Verify Connected'}
                                  </Button>
                                </div>
                              </div>
                            ))
                          )}
                        </CardContent>
                      </Card>

                      {/* Monthly Deliverables Progress */}
                      <Card className="border border-border">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base">Monthly Deliverables Progress</CardTitle>
                          <CardDescription className="text-xs">
                            Tracked directly against your accepted agency proposal.
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {bundle.workspace.monthly_deliverables_summary.map((del, idx) => {
                            const pct = Math.min(100, Math.round((del.completed / Math.max(1, del.target)) * 100));
                            return (
                              <div key={idx} className="space-y-1.5">
                                <div className="flex items-center justify-between text-xs">
                                  <span className="font-medium text-foreground">
                                    {del.label}{' '}
                                    <span className="text-muted-foreground font-normal">({del.platform})</span>
                                  </span>
                                  <span className="font-bold text-foreground">
                                    {del.completed} / {del.target} ({pct}%)
                                  </span>
                                </div>
                                <Progress value={pct} className="h-2" />
                              </div>
                            );
                          })}
                        </CardContent>
                      </Card>
                    </div>

                    {/* Right: Onboarding Checklist & Retainer Summary */}
                    <div className="space-y-5">
                      <Card className="border border-border">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-base">Onboarding &amp; Access Checklist</CardTitle>
                          <CardDescription className="text-xs">Click items to update progress.</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-2.5">
                          {bundle.workspace.onboarding_checklist.map((task) => (
                            <button
                              key={task.id}
                              type="button"
                              onClick={() =>
                                toggleChecklistMutation.mutate({
                                  workspaceId: bundle.workspace.id,
                                  taskId: task.id,
                                  currentChecklist: bundle.workspace.onboarding_checklist,
                                })
                              }
                              className="w-full p-3 rounded-lg border border-border hover:bg-muted/40 transition-colors flex items-start gap-2.5 text-left"
                            >
                              <div
                                className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                  task.completed
                                    ? 'bg-emerald-600 border-emerald-600 text-white'
                                    : 'border-muted-foreground/40'
                                }`}
                              >
                                {task.completed && <Check className="w-3 h-3" />}
                              </div>
                              <div className="text-xs">
                                <p className={`font-medium ${task.completed ? 'line-through text-muted-foreground' : 'text-foreground'}`}>
                                  {task.title}
                                </p>
                                <span className="text-[10px] text-muted-foreground capitalize">
                                  Owner: {task.owner.replace(/_/g, ' ')}
                                </span>
                              </div>
                            </button>
                          ))}
                        </CardContent>
                      </Card>

                      {bundle.proposal && (
                        <Card className="border border-border">
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm">Active Retainer Plan</CardTitle>
                          </CardHeader>
                          <CardContent className="text-xs space-y-1.5">
                            <p className="font-semibold text-foreground">{bundle.proposal.title}</p>
                            <p className="text-lg font-bold text-primary">
                              {formatINR(bundle.proposal.pricing.total_monthly)} / month
                            </p>
                            <p className="text-muted-foreground capitalize">
                              Billing: {bundle.proposal.pricing.billing_cycle.replace(/_/g, ' ')}
                            </p>
                          </CardContent>
                        </Card>
                      )}
                    </div>
                  </div>
                )}

                {/* TAB 2: CONTENT APPROVALS */}
                {activeTab === 'approvals' && (
                  <div className="space-y-4">
                    {pendingApprovals.length === 0 ? (
                      <Card className="p-10 text-center space-y-2">
                        <CheckCircle2 className="h-9 w-9 text-emerald-500 mx-auto" />
                        <p className="text-sm font-semibold text-foreground">All Content Approved!</p>
                        <p className="text-xs text-muted-foreground">
                          No pending content items awaiting review. New drafts submitted by our team appear here.
                        </p>
                      </Card>
                    ) : (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                        {pendingApprovals.map((item) => (
                          <Card key={item.id} className="border border-border overflow-hidden flex flex-col">
                            {item.media_url && (
                              <div className="h-48 w-full bg-slate-900 overflow-hidden">
                                <img src={item.media_url} alt={item.title} className="w-full h-full object-cover" />
                              </div>
                            )}
                            <CardContent className="p-4 flex-1 flex flex-col justify-between space-y-3">
                              <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <div className="flex items-center gap-1.5">
                                    <Badge variant="secondary" className="capitalize text-[10px]">
                                      {item.platform}
                                    </Badge>
                                    <Badge variant="outline" className="capitalize text-[10px]">
                                      {item.content_type.replace(/_/g, ' ')}
                                    </Badge>
                                  </div>
                                  <Badge variant="outline" className={`text-[10px] capitalize ${CONTENT_STATUS_STYLE[item.approval_status]}`}>
                                    {item.approval_status.replace(/_/g, ' ')}
                                  </Badge>
                                </div>
                                <h3 className="font-bold text-sm text-foreground">{item.title}</h3>
                                <p className="text-xs text-muted-foreground leading-relaxed">{item.caption}</p>
                                {item.hashtags && <p className="text-[11px] text-primary">{item.hashtags}</p>}
                                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                                  <Clock className="h-3 w-3" />
                                  Scheduled for {format(new Date(item.scheduled_for), 'dd MMM yyyy, hh:mm a')}
                                </p>
                                {item.client_feedback && (
                                  <div className="p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 text-[11px] text-rose-700 dark:text-rose-300">
                                    <strong>Revision Note:</strong> {item.client_feedback}
                                  </div>
                                )}
                              </div>

                              <div className="flex items-center gap-2 pt-3 border-t border-border">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  className="flex-1 text-xs gap-1"
                                  onClick={() => {
                                    setRevisionTarget(item);
                                    setRevisionNote(item.client_feedback || '');
                                  }}
                                >
                                  <MessageSquare className="h-3.5 w-3.5" />
                                  Request Revision
                                </Button>
                                <Button
                                  size="sm"
                                  className="flex-1 text-xs gap-1 bg-emerald-600 hover:bg-emerald-700 text-white"
                                  disabled={updateContentMutation.isPending}
                                  onClick={() =>
                                    updateContentMutation.mutate({
                                      contentId: item.id,
                                      workspaceId: bundle.workspace.id,
                                      status: 'approved',
                                      feedback: 'Approved by client',
                                    })
                                  }
                                >
                                  <CheckCircle2 className="h-3.5 w-3.5" />
                                  Approve Post
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* TAB 3: CONTENT CALENDAR */}
                {activeTab === 'calendar' && (
                  <Card className="border border-border">
                    <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <CardTitle className="text-base">Monthly Content Calendar</CardTitle>
                        <CardDescription className="text-xs">
                          Full schedule across planned, pending approval, approved, and published content.
                        </CardDescription>
                      </div>
                      <Select value={calendarPlatformFilter} onValueChange={setCalendarPlatformFilter}>
                        <SelectTrigger className="w-[160px] h-8 text-xs">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="all" className="text-xs">All Platforms</SelectItem>
                          <SelectItem value="instagram" className="text-xs">Instagram</SelectItem>
                          <SelectItem value="youtube" className="text-xs">YouTube</SelectItem>
                          <SelectItem value="facebook" className="text-xs">Facebook</SelectItem>
                          <SelectItem value="linkedin" className="text-xs">LinkedIn</SelectItem>
                        </SelectContent>
                      </Select>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {filteredCalendar.length === 0 ? (
                        <p className="text-xs text-muted-foreground text-center py-8">No scheduled items yet.</p>
                      ) : (
                        filteredCalendar.map((item) => (
                          <div
                            key={item.id}
                            className="p-3.5 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-muted/20"
                          >
                            <div className="flex items-start gap-3 min-w-0">
                              <div className="w-14 shrink-0 rounded-lg bg-primary/10 text-primary p-2 text-center">
                                <p className="text-[10px] font-semibold uppercase">
                                  {format(new Date(item.scheduled_for), 'MMM')}
                                </p>
                                <p className="text-lg font-bold leading-none mt-0.5">
                                  {format(new Date(item.scheduled_for), 'dd')}
                                </p>
                              </div>
                              <div className="min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-semibold text-sm text-foreground">{item.title}</h4>
                                  <Badge variant="secondary" className="capitalize text-[10px]">
                                    {item.platform} • {item.content_type.replace(/_/g, ' ')}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground line-clamp-1 mt-1">{item.caption}</p>
                              </div>
                            </div>
                            <Badge variant="outline" className={`w-fit text-[10px] capitalize shrink-0 ${CONTENT_STATUS_STYLE[item.approval_status]}`}>
                              {item.approval_status.replace(/_/g, ' ')}
                            </Badge>
                          </div>
                        ))
                      )}
                    </CardContent>
                  </Card>
                )}

                {/* TAB 4: PUBLISHING */}
                {activeTab === 'publishing' && (
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Card className="border border-border">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">Approved &amp; Ready to Publish ({approvedQueue.length})</CardTitle>
                        <CardDescription className="text-xs">
                          Approved creatives queued for scheduled publishing.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {approvedQueue.length === 0 ? (
                          <p className="text-xs text-muted-foreground py-6 text-center">No posts waiting in publish queue.</p>
                        ) : (
                          approvedQueue.map((item) => (
                            <div key={item.id} className="p-3.5 rounded-xl border border-border space-y-2">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-semibold text-sm text-foreground">{item.title}</span>
                                <Badge variant="secondary" className="capitalize text-[10px]">
                                  {item.platform}
                                </Badge>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                Scheduled: {format(new Date(item.scheduled_for), 'dd MMM yyyy, hh:mm a')}
                              </p>
                              <Button
                                size="sm"
                                className="h-8 text-xs gap-1.5"
                                onClick={() => {
                                  setPublishTarget(item);
                                  setPublishedUrlInput('');
                                }}
                              >
                                <Rocket className="h-3.5 w-3.5" />
                                Mark as Published
                              </Button>
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>

                    <Card className="border border-border">
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">Published Content Log ({publishedLog.length})</CardTitle>
                        <CardDescription className="text-xs">
                          Live published posts with verification links.
                        </CardDescription>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {publishedLog.length === 0 ? (
                          <p className="text-xs text-muted-foreground py-6 text-center">No posts published yet.</p>
                        ) : (
                          publishedLog.map((item) => (
                            <div key={item.id} className="p-3.5 rounded-xl border border-border flex items-start justify-between gap-3">
                              <div>
                                <p className="font-semibold text-sm text-foreground">{item.title}</p>
                                <p className="text-xs text-muted-foreground capitalize mt-0.5">
                                  {item.platform} • Published{' '}
                                  {item.published_at ? format(new Date(item.published_at), 'dd MMM yyyy') : 'Live'}
                                </p>
                              </div>
                              {item.published_url && (
                                <Button size="sm" variant="outline" className="h-8 text-xs gap-1 shrink-0" asChild>
                                  <a href={item.published_url} target="_blank" rel="noreferrer">
                                    Live Post <ExternalLink className="h-3 w-3" />
                                  </a>
                                </Button>
                              )}
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* TAB 5: ADVERTISING */}
                {activeTab === 'advertising' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
                      {[
                        { label: 'Total Ad Budget', value: formatINR(adTotals.budget) },
                        { label: 'Total Ad Spend', value: formatINR(adTotals.spend) },
                        { label: 'Impressions', value: adTotals.impressions.toLocaleString() },
                        { label: 'Clicks (CTR)', value: `${adTotals.clicks.toLocaleString()} (${adTotals.ctr}%)` },
                        { label: 'Conversions', value: adTotals.conversions.toLocaleString() },
                        { label: 'Avg. ROAS', value: `${adTotals.avgRoas}x` },
                      ].map((k) => (
                        <Card key={k.label} className="border border-border">
                          <CardContent className="p-3.5">
                            <p className="text-[11px] text-muted-foreground">{k.label}</p>
                            <p className="text-base font-bold text-foreground mt-1">{k.value}</p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>

                    <Card className="border border-border">
                      <CardHeader className="pb-3 flex flex-row items-center justify-between">
                        <div>
                          <CardTitle className="text-base">Managed Paid Social Ad Campaigns</CardTitle>
                          <CardDescription className="text-xs">
                            Direct media buying executed by our internal performance marketing team.
                          </CardDescription>
                        </div>
                        <Button size="sm" className="h-8 text-xs gap-1" onClick={() => setAddAdOpen(true)}>
                          <Plus className="h-3.5 w-3.5" />
                          New Ad Campaign
                        </Button>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        {adCampaigns.length === 0 ? (
                          <p className="text-xs text-muted-foreground text-center py-8">
                            No paid social ad campaigns running yet.
                          </p>
                        ) : (
                          adCampaigns.map((ad) => (
                            <div
                              key={ad.id}
                              className="p-4 rounded-xl border border-border flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                            >
                              <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h4 className="font-bold text-sm text-foreground">{ad.campaign_name}</h4>
                                  <Badge variant="outline" className="text-[10px] capitalize bg-emerald-50 text-emerald-700 border-emerald-200">
                                    {ad.status}
                                  </Badge>
                                </div>
                                <p className="text-xs text-muted-foreground mt-0.5">
                                  {ad.platform} • {ad.objective}
                                </p>
                              </div>
                              <div className="flex flex-wrap items-center gap-4 text-xs">
                                <div>
                                  <span className="text-muted-foreground block text-[10px]">Spend / Budget</span>
                                  <span className="font-semibold text-foreground">
                                    {formatINR(ad.spend)} / {formatINR(ad.budget)}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground block text-[10px]">Clicks</span>
                                  <span className="font-semibold text-foreground">{ad.clicks.toLocaleString()}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground block text-[10px]">Conversions</span>
                                  <span className="font-semibold text-foreground">{ad.conversions}</span>
                                </div>
                                <div>
                                  <span className="text-muted-foreground block text-[10px]">ROAS</span>
                                  <span className="font-bold text-emerald-600">{ad.roas}x</span>
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                      </CardContent>
                    </Card>
                  </div>
                )}

                {/* TAB 6: ANALYTICS */}
                {activeTab === 'analytics' && (
                  <div className="space-y-5">
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
                      {[
                        { label: 'Total Reach', value: analyticsSummary.totalReach.toLocaleString() },
                        { label: 'Total Impressions', value: analyticsSummary.totalImpressions.toLocaleString() },
                        { label: 'Avg. Engagement Rate', value: `${analyticsSummary.avgEng}%` },
                        { label: 'Website Clicks', value: analyticsSummary.totalClicks.toLocaleString() },
                        { label: 'Leads Generated', value: analyticsSummary.totalLeads.toLocaleString() },
                      ].map((k) => (
                        <Card key={k.label} className="border border-border">
                          <CardContent className="p-3.5">
                            <p className="text-[11px] text-muted-foreground">{k.label}</p>
                            <p className="text-lg font-bold text-foreground mt-1">{k.value}</p>
                          </CardContent>
                        </Card>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                      <Card className="border border-border">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">Reach &amp; Impressions Trend</CardTitle>
                        </CardHeader>
                        <CardContent>
                          {analytics.length === 0 ? (
                            <p className="text-xs text-muted-foreground py-12 text-center">No analytics recorded yet.</p>
                          ) : (
                            <div className="h-[240px]">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={analytics}>
                                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                                  <XAxis dataKey="period_label" tick={{ fontSize: 11 }} />
                                  <YAxis tick={{ fontSize: 11 }} />
                                  <Tooltip />
                                  <Area type="monotone" dataKey="reach" name="Reach" stroke="#4f46e5" fill="#4f46e5" fillOpacity={0.18} strokeWidth={2} />
                                  <Area type="monotone" dataKey="impressions" name="Impressions" stroke="#10b981" fill="#10b981" fillOpacity={0.12} strokeWidth={2} />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      <Card className="border border-border">
                        <CardHeader className="pb-2">
                          <CardTitle className="text-base">Reach by Managed Platform</CardTitle>
                        </CardHeader>
                        <CardContent>
                          {analyticsSummary.platformBreakdown.length === 0 ? (
                            <p className="text-xs text-muted-foreground py-12 text-center">No platform data yet.</p>
                          ) : (
                            <div className="h-[240px]">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={analyticsSummary.platformBreakdown}>
                                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                                  <XAxis dataKey="platform" tick={{ fontSize: 11 }} />
                                  <YAxis tick={{ fontSize: 11 }} />
                                  <Tooltip />
                                  <Bar dataKey="reach" name="Reach" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                                  <Bar dataKey="leads" name="Leads" fill="#10b981" radius={[4, 4, 0, 0]} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>

      {/* Request Content Revision Dialog */}
      <Dialog open={Boolean(revisionTarget)} onOpenChange={(o) => !o && setRevisionTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request Content Revision</DialogTitle>
            <DialogDescription className="text-xs">
              Share feedback for &ldquo;{revisionTarget?.title}&rdquo; so our creative team can update it.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={4}
            value={revisionNote}
            onChange={(e) => setRevisionNote(e.target.value)}
            placeholder="e.g., Please soften the opening hook and add our website link in the caption."
            className="text-xs"
          />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setRevisionTarget(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!revisionNote.trim() || !bundle?.workspace.id}
              onClick={async () => {
                if (!revisionTarget || !bundle?.workspace.id) return;
                await updateContentMutation.mutateAsync({
                  contentId: revisionTarget.id,
                  workspaceId: bundle.workspace.id,
                  status: 'changes_requested',
                  feedback: revisionNote.trim(),
                });
                setRevisionTarget(null);
              }}
            >
              Submit Revision Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Mark Published Dialog */}
      <Dialog open={Boolean(publishTarget)} onOpenChange={(o) => !o && setPublishTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Mark Post as Published</DialogTitle>
            <DialogDescription className="text-xs">
              Optionally attach the live post URL for &ldquo;{publishTarget?.title}&rdquo;.
            </DialogDescription>
          </DialogHeader>
          <Input
            value={publishedUrlInput}
            onChange={(e) => setPublishedUrlInput(e.target.value)}
            placeholder="https://instagram.com/reel/..."
            className="text-xs"
          />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setPublishTarget(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              onClick={async () => {
                if (!publishTarget || !bundle?.workspace.id) return;
                await updateContentMutation.mutateAsync({
                  contentId: publishTarget.id,
                  workspaceId: bundle.workspace.id,
                  status: 'published',
                  publishedUrl: publishedUrlInput.trim() || undefined,
                });
                setPublishTarget(null);
              }}
            >
              Confirm Published
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Content Modal */}
      <Dialog open={addContentOpen} onOpenChange={setAddContentOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Add Content Item for Approval</DialogTitle>
            <DialogDescription className="text-xs">
              Adds a new post/reel to the Content Calendar and Client Approval Queue.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-1 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">Title *</Label>
              <Input value={newContentTitle} onChange={(e) => setNewContentTitle(e.target.value)} placeholder="e.g., Festive Skincare Launch Reel" />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Platform</Label>
                <Select value={newContentPlatform} onValueChange={setNewContentPlatform}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="instagram">Instagram</SelectItem>
                    <SelectItem value="youtube">YouTube</SelectItem>
                    <SelectItem value="facebook">Facebook</SelectItem>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Format</Label>
                <Select value={newContentType} onValueChange={(v) => setNewContentType(v as SmmContentType)}>
                  <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="reel">Reel</SelectItem>
                    <SelectItem value="carousel">Carousel</SelectItem>
                    <SelectItem value="static_post">Static Post</SelectItem>
                    <SelectItem value="story">Story</SelectItem>
                    <SelectItem value="video">Video</SelectItem>
                    <SelectItem value="ad_creative">Ad Creative</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Schedule Date</Label>
                <Input type="date" value={newContentDate} onChange={(e) => setNewContentDate(e.target.value)} className="h-9 text-xs" />
              </div>
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Caption</Label>
              <Textarea rows={3} value={newContentCaption} onChange={(e) => setNewContentCaption(e.target.value)} />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Hashtags</Label>
                <Input value={newContentHashtags} onChange={(e) => setNewContentHashtags(e.target.value)} placeholder="#Brand #Launch" />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Preview Image URL (Optional)</Label>
                <Input value={newContentMediaUrl} onChange={(e) => setNewContentMediaUrl(e.target.value)} placeholder="https://..." />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setAddContentOpen(false)}>Cancel</Button>
            <Button size="sm" disabled={!newContentTitle.trim() || addContentMutation.isPending} onClick={handleCreateContent}>
              Submit for Approval
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Add Paid Ad Campaign Modal */}
      <Dialog open={addAdOpen} onOpenChange={setAddAdOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Add Paid Social Ad Campaign</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-1 text-xs">
            <div className="space-y-1">
              <Label className="text-xs">Campaign Name *</Label>
              <Input value={newAdName} onChange={(e) => setNewAdName(e.target.value)} placeholder="e.g., Q1 Retargeting Conversion Campaign" />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Ad Platform</Label>
              <Input value={newAdPlatform} onChange={(e) => setNewAdPlatform(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Objective</Label>
              <Input value={newAdObjective} onChange={(e) => setNewAdObjective(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">Budget (INR)</Label>
              <Input type="number" min={0} value={newAdBudget} onChange={(e) => setNewAdBudget(Number(e.target.value) || 0)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setAddAdOpen(false)}>Cancel</Button>
            <Button size="sm" disabled={!newAdName.trim() || addAdMutation.isPending} onClick={handleCreateAd}>
              Save Ad Campaign
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MobileBottomNav />
    </div>
  );
};

export default SmmClientWorkspacePage;
