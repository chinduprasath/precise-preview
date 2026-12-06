import React, { useMemo } from 'react';
import { format } from 'date-fns';
import {
  Area,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, ArrowRight, BarChart3, PieChart as PieChartIcon, TrendingUp } from 'lucide-react';
import type { InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';
import { formatINR } from '@/types/marketplace';
import KpiStatCard from './KpiStatCard';

interface OverviewSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const PLATFORM_COLORS = ['#4f46e5', '#ec4899', '#0ea5e9', '#10b981', '#f59e0b'];

const OverviewSection: React.FC<OverviewSectionProps> = ({ data }) => {
  const { overview, conversion, profile, orders, earnings } = data;
  const maxFunnelCount = Math.max(1, ...conversion.funnel.map((s) => s.count));

  // Combine Profile Views & Net Earnings into a chronological chart series
  const activityTrendData = useMemo(() => {
    const bucketMap = new Map<string, { label: string; sortKey: string; profileViews: number; netEarnings: number }>();

    for (const ev of profile.events) {
      if (ev.event_type !== 'profile_view' && ev.event_type !== 'unique_business_profile_view') continue;
      const d = new Date(ev.created_at);
      const sortKey = format(d, 'yyyy-MM-dd');
      const label = format(d, 'dd MMM');
      const cur = bucketMap.get(sortKey) || { label, sortKey, profileViews: 0, netEarnings: 0 };
      cur.profileViews += 1;
      bucketMap.set(sortKey, cur);
    }

    for (const ord of orders.records) {
      if (ord.order_status !== 'completed') continue;
      const d = new Date(ord.actual_completion_date || ord.order_date);
      const sortKey = format(d, 'yyyy-MM-dd');
      const label = format(d, 'dd MMM');
      const cur = bucketMap.get(sortKey) || { label, sortKey, profileViews: 0, netEarnings: 0 };
      cur.netEarnings += ord.net_earnings;
      bucketMap.set(sortKey, cur);
    }

    return Array.from(bucketMap.values())
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .slice(-16);
  }, [profile.events, orders.records]);

  // Summarize Order Pipeline by high-level bucket for the bar chart
  const orderPipelineData = useMemo(() => {
    const c = orders.countsByStatus;
    const rows = [
      { stage: 'Completed', count: c.completed, fill: '#10b981' },
      { stage: 'In Progress', count: c.in_progress + c.awaiting_content_submission, fill: '#4f46e5' },
      {
        stage: 'Awaiting Action',
        count: c.new + c.awaiting_acceptance + c.awaiting_payment + c.awaiting_business_approval,
        fill: '#f59e0b',
      },
      { stage: 'Cancelled / Ref.', count: c.cancelled + c.rejected + c.refunded + c.disputed, fill: '#ef4444' },
    ];
    return rows;
  }, [orders.countsByStatus]);

  const hasOrderPipelineData = orderPipelineData.some((r) => r.count > 0);

  return (
    <div className="space-y-6">
      {/* 10 Core Performance Summary KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiStatCard
          title="Total Profile Views"
          formattedValue={overview.totalProfileViews.value.toLocaleString()}
          delta={overview.totalProfileViews}
          tooltip="Total deduplicated profile view events recorded in the selected date range."
        />
        <KpiStatCard
          title="Unique Business Visitors"
          formattedValue={overview.uniqueBusinessVisitors.value.toLocaleString()}
          delta={overview.uniqueBusinessVisitors}
          tooltip="Count of distinct business accounts that visited your profile during this period."
        />
        <KpiStatCard
          title="Interested Businesses"
          formattedValue={overview.interestedBusinesses.value.toLocaleString()}
          delta={overview.interestedBusinesses}
          tooltip="Distinct businesses that saved your profile, clicked contact, sent invitations, or submitted proposals."
        />
        <KpiStatCard
          title="Campaign Applications"
          formattedValue={overview.campaignApplicationsReceived.value.toLocaleString()}
          delta={overview.campaignApplicationsReceived}
          tooltip="Number of business applications received on your published campaigns."
        />
        <KpiStatCard
          title="Total Orders"
          formattedValue={overview.totalOrders.value.toLocaleString()}
          delta={overview.totalOrders}
          tooltip="Total number of service and campaign orders received in this period."
        />
        <KpiStatCard
          title="Completed Orders"
          formattedValue={overview.completedOrders.value.toLocaleString()}
          delta={overview.completedOrders}
          tooltip="Orders successfully delivered, approved, and marked completed."
        />
        <KpiStatCard
          title="Pending Orders"
          formattedValue={overview.pendingOrders.value.toLocaleString()}
          delta={overview.pendingOrders}
          tooltip="Orders currently awaiting acceptance, payment, delivery, or business approval."
        />
        <KpiStatCard
          title="Total Earnings (Gross)"
          formattedValue={formatINR(overview.totalEarnings.value)}
          delta={overview.totalEarnings}
          tooltip="Gross value of completed orders only. Cancelled and refunded orders are excluded."
        />
        <KpiStatCard
          title="Net Earnings"
          formattedValue={formatINR(overview.netEarnings.value)}
          delta={overview.netEarnings}
          tooltip="Completed earnings after deducting platform commission, payment processing fees, and adjustments."
        />
        <KpiStatCard
          title="Average Order Value"
          formattedValue={formatINR(overview.averageOrderValue.value)}
          delta={overview.averageOrderValue}
          tooltip="Total gross value of completed orders divided by the number of completed orders."
        />
      </div>

      {/* Detailed Visual Charts Row: Activity & Revenue Trend + Platform Share + Order Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-6 border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Profile Views &amp; Net Earnings Trend
            </CardTitle>
            <CardDescription className="text-xs">
              Daily profile discovery compared against completed net earnings in {data.dateRange.label}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {activityTrendData.length === 0 ? (
              <div className="h-[240px] flex items-center justify-center text-xs text-muted-foreground">
                No trend data recorded yet in {data.dateRange.label}.
              </div>
            ) : (
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={activityTrendData} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                    <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 11 }} />
                    <YAxis
                      yAxisId="right"
                      orientation="right"
                      tick={{ fontSize: 11 }}
                      tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`}
                    />
                    <Tooltip
                      formatter={(val: number, name: string) =>
                        name === 'Net Earnings' ? [formatINR(val), name] : [val, name]
                      }
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Area
                      yAxisId="left"
                      type="monotone"
                      dataKey="profileViews"
                      name="Profile Views"
                      stroke="#4f46e5"
                      fill="#4f46e5"
                      fillOpacity={0.14}
                      strokeWidth={2}
                    />
                    <Bar
                      yAxisId="right"
                      dataKey="netEarnings"
                      name="Net Earnings"
                      fill="#10b981"
                      radius={[4, 4, 0, 0]}
                      barSize={16}
                    />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <PieChartIcon className="h-4 w-4 text-primary" />
              Revenue by Platform
            </CardTitle>
            <CardDescription className="text-xs">Share of net completed earnings</CardDescription>
          </CardHeader>
          <CardContent>
            {earnings.byPlatform.length === 0 ? (
              <div className="h-[240px] flex items-center justify-center text-xs text-muted-foreground text-center px-3">
                No completed platform earnings recorded yet.
              </div>
            ) : (
              <div className="space-y-2">
                <div className="h-[160px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={earnings.byPlatform}
                        dataKey="net"
                        nameKey="platform"
                        innerRadius={42}
                        outerRadius={68}
                        paddingAngle={2}
                      >
                        {earnings.byPlatform.map((entry, idx) => (
                          <Cell key={entry.platform} fill={PLATFORM_COLORS[idx % PLATFORM_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: number) => formatINR(val)} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 text-xs">
                  {earnings.byPlatform.slice(0, 4).map((p, idx) => (
                    <div key={p.platform} className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 capitalize text-muted-foreground">
                        <span
                          className="h-2.5 w-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: PLATFORM_COLORS[idx % PLATFORM_COLORS.length] }}
                        />
                        {p.platform}
                      </span>
                      <span className="font-semibold text-foreground tabular-nums">
                        {formatINR(p.net)} ({p.percentage}%)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-3 border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base flex items-center gap-2">
              <BarChart3 className="h-4 w-4 text-primary" />
              Order Pipeline
            </CardTitle>
            <CardDescription className="text-xs">Orders grouped by status</CardDescription>
          </CardHeader>
          <CardContent>
            {!hasOrderPipelineData ? (
              <div className="h-[240px] flex items-center justify-center text-xs text-muted-foreground text-center px-3">
                No orders recorded in this date range.
              </div>
            ) : (
              <div className="h-[240px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={orderPipelineData}
                    layout="vertical"
                    margin={{ top: 6, right: 16, left: 6, bottom: 0 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                    <YAxis type="category" dataKey="stage" width={92} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="count" name="Orders" radius={[0, 4, 4, 0]} barSize={18}>
                      {orderPipelineData.map((entry) => (
                        <Cell key={entry.stage} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Section 8: Conversion & Business Acquisition Funnel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card className="lg:col-span-2 border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              Business Acquisition &amp; Conversion Funnel
            </CardTitle>
            <CardDescription className="text-xs">
              Real conversion progression from profile discovery to completed collaborations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {conversion.funnel.every((f) => f.count === 0) ? (
              <div className="py-10 text-center text-sm text-muted-foreground">
                No conversion funnel activity recorded in {data.dateRange.label}. Activity updates automatically as
                businesses discover your profile and place orders.
              </div>
            ) : (
              conversion.funnel.map((stage, idx) => {
                const widthPct = Math.max(6, Math.round((stage.count / maxFunnelCount) * 100));
                return (
                  <div key={stage.stage} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-foreground flex items-center gap-1.5">
                        <span className="text-muted-foreground font-mono">{idx + 1}.</span>
                        {stage.stage}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-foreground">{stage.count.toLocaleString()}</span>
                        {stage.rateFromPrev !== null && (
                          <Badge variant="secondary" className="text-[10px] font-medium">
                            <ArrowRight className="h-2.5 w-2.5 mr-0.5" />
                            {stage.rateFromPrev}%
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                      <div
                        className="h-full rounded-full bg-primary transition-all duration-300"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}

            {conversion.improvementAreas.length > 0 && (
              <div className="mt-4 pt-3 border-t border-border space-y-2">
                <p className="text-xs font-semibold text-foreground flex items-center gap-1.5">
                  <AlertCircle className="h-3.5 w-3.5 text-amber-600" />
                  Areas to Improve
                </p>
                {conversion.improvementAreas.map((note, idx) => (
                  <p key={idx} className="text-xs text-muted-foreground">
                    • {note}
                  </p>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Conversion Rate Metrics */}
        <Card className="border border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Conversion &amp; Reliability Rates</CardTitle>
            <CardDescription className="text-xs">Calculated from live profile, campaign &amp; order events</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-xs">
            {[
              { label: 'Profile Views → Contact Rate', value: `${conversion.profileViewsToContactRate}%` },
              { label: 'Profile Views → Order Rate', value: `${conversion.profileViewsToOrderRate}%` },
              { label: 'Campaign Views → Application Rate', value: `${conversion.campaignViewsToApplicationRate}%` },
              { label: 'Application Acceptance Rate', value: `${conversion.applicationAcceptanceRate}%` },
              { label: 'Brand Proposal Acceptance Rate', value: `${conversion.proposalAcceptanceRate}%` },
              { label: 'Order Completion Rate', value: `${conversion.orderCompletionRate}%` },
              { label: 'Repeat Business Rate', value: `${conversion.repeatBusinessRate}%` },
              { label: 'Business Retention Rate', value: `${conversion.businessRetentionRate}%` },
              {
                label: 'Avg. Time to Accept Order',
                value: conversion.avgHoursToAcceptOrder !== null ? `${conversion.avgHoursToAcceptOrder} hrs` : '—',
              },
              {
                label: 'Avg. Delivery Time',
                value: conversion.avgDaysToDeliverOrder !== null ? `${conversion.avgDaysToDeliverOrder} days` : '—',
              },
              { label: 'Cancellation Rate', value: `${conversion.cancellationRate}%` },
              { label: 'Dispute Rate', value: `${conversion.disputeRate}%` },
            ].map((row) => (
              <div key={row.label} className="flex items-center justify-between py-1 border-b border-border/50 last:border-0">
                <span className="text-muted-foreground">{row.label}</span>
                <span className="font-semibold text-foreground">{row.value}</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default OverviewSection;
