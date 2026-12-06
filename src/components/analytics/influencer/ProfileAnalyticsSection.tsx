import React, { useMemo, useState } from 'react';
import { format, startOfWeek } from 'date-fns';
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Eye, Lock, ShieldCheck } from 'lucide-react';
import type { InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';

interface ProfileAnalyticsSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const PIE_COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#64748b'];

const INTEREST_BADGE: Record<string, { label: string; cls: string }> = {
  viewed_profile: { label: 'Viewed Profile', cls: 'bg-muted text-muted-foreground' },
  saved_profile: { label: 'Saved Profile', cls: 'bg-blue-50 text-blue-700 border-blue-200' },
  contacted: { label: 'Contacted', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  sent_invitation: { label: 'Sent Invitation', cls: 'bg-purple-50 text-purple-700 border-purple-200' },
  submitted_proposal: { label: 'Submitted Proposal', cls: 'bg-amber-50 text-amber-700 border-amber-200' },
  converted_to_order: { label: 'Converted to Order', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
};

const ProfileAnalyticsSection: React.FC<ProfileAnalyticsSectionProps> = ({ data }) => {
  const { profile } = data;
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly'>('daily');

  const trendData = useMemo(() => {
    const groups: Record<
      string,
      { label: string; sortKey: string; views: number; bizSet: Set<string>; seenBizCounts: Record<string, number> }
    > = {};

    for (const ev of profile.events.filter((e) => e.event_type === 'profile_view')) {
      const dt = new Date(ev.created_at);
      let key: string;
      let label: string;
      if (granularity === 'monthly') {
        key = format(dt, 'yyyy-MM');
        label = format(dt, 'MMM yyyy');
      } else if (granularity === 'weekly') {
        const wk = startOfWeek(dt);
        key = format(wk, 'yyyy-MM-dd');
        label = `Wk ${format(wk, 'dd MMM')}`;
      } else {
        key = format(dt, 'yyyy-MM-dd');
        label = format(dt, 'dd MMM');
      }
      if (!groups[key]) {
        groups[key] = { label, sortKey: key, views: 0, bizSet: new Set(), seenBizCounts: {} };
      }
      groups[key].views += 1;
      if (ev.business_id) {
        groups[key].bizSet.add(ev.business_id);
        groups[key].seenBizCounts[ev.business_id] = (groups[key].seenBizCounts[ev.business_id] || 0) + 1;
      }
    }

    return Object.values(groups)
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map((g) => ({
        label: g.label,
        views: g.views,
        uniqueVisitors: g.bizSet.size,
        repeatVisitors: Object.values(g.seenBizCounts).filter((c) => c > 1).length,
      }));
  }, [profile.events, granularity]);

  return (
    <div className="space-y-6">
      {/* Interaction Metrics Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Profile Views', value: profile.totalViews },
          { label: 'Unique Business Visitors', value: profile.uniqueBusinessVisitors },
          { label: 'Repeat Visitors', value: profile.repeatBusinessVisitors },
          { label: 'Saved Profile', value: profile.savedProfileCount },
          { label: 'Shared Profile', value: profile.sharedProfileCount },
          { label: 'Clicked Contact', value: profile.contactClicks },
          { label: 'Viewed Services', value: profile.viewServicesClicks },
          { label: 'Viewed Campaigns', value: profile.viewCampaignsClicks },
          { label: 'Website / Social Clicks', value: profile.websiteSocialClicks },
          { label: 'Direct Enquiries', value: profile.directEnquiries },
          { label: 'Business Invitations', value: profile.businessInvitations },
        ].map((item) => (
          <Card key={item.label} className="border border-border">
            <CardContent className="p-3.5">
              <p className="text-[11px] text-muted-foreground leading-tight">{item.label}</p>
              <p className="text-xl font-bold text-foreground mt-1">{item.value.toLocaleString()}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Profile View Trends Line Chart */}
        <Card className="lg:col-span-2 border border-border">
          <CardHeader className="pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Profile View Trends</CardTitle>
              <CardDescription className="text-xs">
                Total profile views, unique business visitors, and repeat visitors
              </CardDescription>
            </div>
            <div className="inline-flex rounded-md border border-border p-0.5 bg-muted/40 self-start">
              {(['daily', 'weekly', 'monthly'] as const).map((g) => (
                <Button
                  key={g}
                  type="button"
                  size="sm"
                  variant={granularity === g ? 'secondary' : 'ghost'}
                  className="h-7 px-2.5 text-xs capitalize"
                  onClick={() => setGranularity(g)}
                >
                  {g}
                </Button>
              ))}
            </div>
          </CardHeader>
          <CardContent className="h-72">
            {trendData.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-sm text-muted-foreground gap-2">
                <Eye className="h-8 w-8 opacity-40" />
                <p>No profile views recorded in {data.dateRange.label}.</p>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Legend wrapperStyle={{ fontSize: 12 }} />
                  <Line type="monotone" dataKey="views" name="Profile Views" stroke="hsl(var(--primary))" strokeWidth={2} />
                  <Line type="monotone" dataKey="uniqueVisitors" name="Unique Businesses" stroke="#0ea5e9" strokeWidth={2} />
                  <Line type="monotone" dataKey="repeatVisitors" name="Repeat Visitors" stroke="#10b981" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Discovery Sources Donut Chart */}
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Profile Discovery Sources</CardTitle>
            <CardDescription className="text-xs">How businesses found your creator profile</CardDescription>
          </CardHeader>
          <CardContent>
            {profile.discoverySources.length === 0 ? (
              <div className="h-64 flex items-center justify-center text-center text-xs text-muted-foreground">
                No discovery source data yet for this period.
              </div>
            ) : (
              <div className="space-y-4">
                <div className="h-44">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={profile.discoverySources}
                        dataKey="count"
                        nameKey="label"
                        innerRadius={45}
                        outerRadius={70}
                        paddingAngle={2}
                      >
                        {profile.discoverySources.map((entry, idx) => (
                          <Cell key={entry.source} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 text-xs">
                  {profile.discoverySources.map((src, idx) => (
                    <div key={src.source} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}
                        />
                        <span className="truncate text-foreground">{src.label}</span>
                      </div>
                      <span className="font-semibold text-foreground shrink-0">
                        {src.count} ({src.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Privacy-Aware Business Visitor Details Table */}
      <Card className="border border-border overflow-hidden">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Business Visitor Details</CardTitle>
            <CardDescription className="text-xs">
              Identifiable businesses are shown only when authorized by platform privacy &amp; consent settings.
            </CardDescription>
          </div>
          <Badge variant="outline" className="text-[11px] gap-1 self-start">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            Privacy Protected
          </Badge>
        </CardHeader>
        <CardContent className="p-0">
          {profile.visitors.length === 0 && profile.anonymousSummary.visits === 0 ? (
            <div className="p-8 text-center text-sm text-muted-foreground">
              No business visitor activity recorded in {data.dateRange.label}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40">
                    <TableHead>Business</TableHead>
                    <TableHead>Industry / Category</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>First Visit</TableHead>
                    <TableHead>Last Visit</TableHead>
                    <TableHead>Total Visits</TableHead>
                    <TableHead>Actions Taken</TableHead>
                    <TableHead>Interest Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {profile.visitors.map((v) => {
                    const badge = INTEREST_BADGE[v.interest_status] || INTEREST_BADGE.viewed_profile;
                    return (
                      <TableRow key={v.id}>
                        <TableCell>
                          <div className="flex items-center gap-2.5 min-w-[160px]">
                            <Avatar className="h-8 w-8 rounded-lg border border-border">
                              <AvatarImage src={v.business_logo || undefined} alt={v.business_name} />
                              <AvatarFallback className="rounded-lg bg-primary/10 text-primary text-[11px] font-semibold">
                                {v.business_name.slice(0, 2).toUpperCase()}
                              </AvatarFallback>
                            </Avatar>
                            <span className="font-semibold text-foreground">{v.business_name}</span>
                          </div>
                        </TableCell>
                        <TableCell>{v.industry}</TableCell>
                        <TableCell>{v.location}</TableCell>
                        <TableCell className="whitespace-nowrap">{format(new Date(v.first_visit_at), 'dd MMM yyyy')}</TableCell>
                        <TableCell className="whitespace-nowrap">{format(new Date(v.last_visit_at), 'dd MMM yyyy')}</TableCell>
                        <TableCell className="font-semibold">{v.total_visits}</TableCell>
                        <TableCell>
                          <div className="flex flex-wrap gap-1 max-w-[200px]">
                            {v.actions_taken.map((a) => (
                              <Badge key={a} variant="secondary" className="text-[10px] font-normal">
                                {a}
                              </Badge>
                            ))}
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={badge.cls}>
                            {badge.label}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {profile.anonymousSummary.visits > 0 && (
                    <TableRow className="bg-muted/20">
                      <TableCell colSpan={5}>
                        <div className="flex items-center gap-2 text-muted-foreground">
                          <Lock className="h-3.5 w-3.5" />
                          <span className="font-medium text-foreground">
                            Anonymous / Privacy-Restricted Visitors (Aggregated)
                          </span>
                        </div>
                      </TableCell>
                      <TableCell className="font-semibold">{profile.anonymousSummary.visits}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {profile.anonymousSummary.uniqueSessions} sessions
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="text-[10px]">Aggregated</Badge>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default ProfileAnalyticsSection;
