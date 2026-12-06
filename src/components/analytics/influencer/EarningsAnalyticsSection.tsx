import React, { useMemo, useState } from 'react';
import { format, startOfWeek } from 'date-fns';
import {
  Bar,
  BarChart,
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
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Wallet } from 'lucide-react';
import type { InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';
import { formatINR } from '@/types/marketplace';
import KpiStatCard from './KpiStatCard';

interface EarningsAnalyticsSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const COLORS = ['#4f46e5', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];

const EarningsAnalyticsSection: React.FC<EarningsAnalyticsSectionProps> = ({ data }) => {
  const { earnings, orders } = data;
  const [granularity, setGranularity] = useState<'daily' | 'weekly' | 'monthly' | 'yearly'>('monthly');

  const trendSeries = useMemo(() => {
    const groups: Record<
      string,
      { label: string; sortKey: string; gross: number; net: number; pending: number }
    > = {};

    for (const o of orders.records) {
      if (['cancelled', 'rejected', 'refunded'].includes(o.order_status)) continue;
      const dt = new Date(o.order_date);
      let sortKey: string;
      let label: string;
      if (granularity === 'daily') {
        sortKey = format(dt, 'yyyy-MM-dd');
        label = format(dt, 'dd MMM');
      } else if (granularity === 'weekly') {
        const wk = startOfWeek(dt);
        sortKey = format(wk, 'yyyy-MM-dd');
        label = `Wk ${format(wk, 'dd MMM')}`;
      } else if (granularity === 'yearly') {
        sortKey = format(dt, 'yyyy');
        label = sortKey;
      } else {
        sortKey = format(dt, 'yyyy-MM');
        label = format(dt, 'MMM yyyy');
      }

      if (!groups[sortKey]) {
        groups[sortKey] = { label, sortKey, gross: 0, net: 0, pending: 0 };
      }

      if (o.order_status === 'completed') {
        groups[sortKey].gross += o.order_amount;
        groups[sortKey].net += o.net_earnings;
      } else {
        groups[sortKey].pending += o.net_earnings;
      }
    }

    return Object.values(groups).sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [orders.records, granularity]);

  return (
    <div className="space-y-6">
      {/* 10 Earnings Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiStatCard
          title="Gross Order Value"
          formattedValue={formatINR(earnings.grossOrderValue)}
          tooltip="Total value of non-cancelled, non-refunded orders received in the selected period."
          showSparkline={false}
        />
        <KpiStatCard
          title="Completed Earnings (Gross)"
          formattedValue={formatINR(earnings.totalCompletedEarnings)}
          tooltip="Gross value of completed orders only. Cancelled and refunded orders are excluded."
          showSparkline={false}
        />
        <KpiStatCard
          title="Platform Commission"
          formattedValue={formatINR(earnings.platformCommission)}
          tooltip="Platform service commission deducted from completed orders."
          showSparkline={false}
        />
        <KpiStatCard
          title="Payment Processing Fees"
          formattedValue={formatINR(earnings.paymentProcessingFees)}
          tooltip="Payment gateway processing fees deducted where applicable."
          showSparkline={false}
        />
        <KpiStatCard
          title="Refunds & Adjustments"
          formattedValue={formatINR(earnings.refundsAndAdjustments)}
          tooltip="Total value of refunded orders and billing adjustments."
          showSparkline={false}
        />
        <KpiStatCard
          title="Net Earnings"
          formattedValue={formatINR(earnings.netEarnings)}
          tooltip="Actual net amount earned on completed orders after platform commission, fees, and adjustments."
          subtitle={`Previous period: ${formatINR(earnings.previousNetEarnings)}`}
          showSparkline={false}
        />
        <KpiStatCard
          title="Pending Earnings"
          formattedValue={formatINR(earnings.pendingEarnings)}
          tooltip="Estimated net earnings from active/in-progress orders not yet completed."
          showSparkline={false}
        />
        <KpiStatCard
          title="Available Balance"
          formattedValue={formatINR(earnings.availableBalance)}
          tooltip="Current settled balance available for withdrawal in your wallet."
          showSparkline={false}
        />
        <KpiStatCard
          title="Withdrawn Amount"
          formattedValue={formatINR(earnings.withdrawnAmount)}
          tooltip="Total earnings already paid out and settled to your bank/UPI."
          showSparkline={false}
        />
        <KpiStatCard
          title="Upcoming Payouts"
          formattedValue={formatINR(earnings.upcomingPayouts)}
          tooltip="Withdrawal requests currently pending or processing."
          showSparkline={false}
        />
      </div>

      {/* Earnings Trends Chart */}
      <Card className="border border-border">
        <CardHeader className="pb-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <CardTitle className="text-base">Earnings Trends (Gross vs. Net vs. Pending)</CardTitle>
            <CardDescription className="text-xs">
              Track earnings trajectory over time; cancelled and refunded orders are never counted as completed earnings
            </CardDescription>
          </div>
          <div className="inline-flex rounded-md border border-border p-0.5 bg-muted/40 self-start">
            {(['daily', 'weekly', 'monthly', 'yearly'] as const).map((g) => (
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
          {trendSeries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-sm text-muted-foreground gap-2">
              <Wallet className="h-8 w-8 opacity-40" />
              <p>No earnings data recorded for {data.dateRange.label}.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={trendSeries}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="gross" name="Gross Completed" stroke="hsl(var(--primary))" strokeWidth={2} />
                <Line type="monotone" dataKey="net" name="Net Completed" stroke="#10b981" strokeWidth={2} />
                <Line type="monotone" dataKey="pending" name="Pending Net" stroke="#f59e0b" strokeDasharray="4 4" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Revenue by Platform & Revenue by Service Type */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue by Platform</CardTitle>
            <CardDescription className="text-xs">Completed order count, gross revenue, net earnings &amp; share</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {earnings.byPlatform.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">No completed platform revenue in this range.</p>
            ) : (
              <>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={earnings.byPlatform} dataKey="net" nameKey="platform" innerRadius={48} outerRadius={78} paddingAngle={2}>
                        {earnings.byPlatform.map((p, idx) => (
                          <Cell key={p.platform} fill={COLORS[idx % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-2 text-xs">
                  {earnings.byPlatform.map((p, idx) => (
                    <div key={p.platform} className="flex items-center justify-between py-1 border-b border-border/50 last:border-0">
                      <div className="flex items-center gap-2">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: COLORS[idx % COLORS.length] }} />
                        <span className="capitalize font-medium text-foreground">{p.platform}</span>
                        <Badge variant="secondary" className="text-[10px]">{p.orders} orders</Badge>
                      </div>
                      <div className="text-right">
                        <span className="font-bold text-foreground">{formatINR(p.net)}</span>
                        <span className="text-muted-foreground ml-1.5">({p.percentage}%)</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Revenue by Service Type &amp; Top 5 Services</CardTitle>
            <CardDescription className="text-xs">Highest revenue-generating offerings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {earnings.byServiceType.length === 0 ? (
              <p className="py-10 text-center text-xs text-muted-foreground">No completed service revenue in this range.</p>
            ) : (
              <>
                <div className="h-52">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={earnings.topFiveServices} layout="vertical" margin={{ left: 12 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="serviceType" width={120} tick={{ fontSize: 11 }} />
                      <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                      <Bar dataKey="net" name="Net Earnings" fill="hsl(var(--primary))" radius={[0, 4, 4, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-1.5 text-xs">
                  {earnings.topFiveServices.map((svc, idx) => (
                    <div key={svc.serviceType} className="flex items-center justify-between py-1 border-b border-border/50 last:border-0">
                      <span className="font-medium text-foreground">
                        #{idx + 1} {svc.serviceType}
                      </span>
                      <span className="font-semibold text-foreground">
                        {formatINR(svc.net)} <span className="text-muted-foreground font-normal">({svc.orders} orders)</span>
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Earnings by Business Category & Top Performing Businesses */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card className="border border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Earnings by Business Category</CardTitle>
            <CardDescription className="text-xs">Revenue contribution by client industry</CardDescription>
          </CardHeader>
          <CardContent>
            {earnings.byBusinessCategory.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">No category earnings recorded yet.</p>
            ) : (
              <div className="h-60">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={earnings.byBusinessCategory}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                    <XAxis dataKey="category" tick={{ fontSize: 11 }} />
                    <YAxis tick={{ fontSize: 11 }} />
                    <Tooltip formatter={(val: any) => formatINR(Number(val))} />
                    <Bar dataKey="net" name="Net Earnings" fill="#10b981" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="border border-border overflow-hidden">
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Top Performing Businesses</CardTitle>
            <CardDescription className="text-xs">Highest-value brand collaborators by completed earnings</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {earnings.topBusinesses.length === 0 ? (
              <p className="p-8 text-center text-xs text-muted-foreground">No completed brand collaborations yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-muted/40 text-xs">
                      <TableHead>Business Name</TableHead>
                      <TableHead>Orders</TableHead>
                      <TableHead>Total Value</TableHead>
                      <TableHead>Completed Net</TableHead>
                      <TableHead>Last Collab</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody className="text-xs">
                    {earnings.topBusinesses.map((b) => (
                      <TableRow key={b.businessName}>
                        <TableCell className="font-semibold text-foreground">{b.businessName}</TableCell>
                        <TableCell>{b.orders}</TableCell>
                        <TableCell>{formatINR(b.totalValue)}</TableCell>
                        <TableCell className="font-bold text-emerald-600">{formatINR(b.completedEarnings)}</TableCell>
                        <TableCell className="text-muted-foreground whitespace-nowrap">
                          {format(new Date(b.lastDate), 'dd MMM yyyy')}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default EarningsAnalyticsSection;
