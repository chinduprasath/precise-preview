import React, { useState } from 'react';
import { format } from 'date-fns';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { ArrowRight, Megaphone } from 'lucide-react';
import type { CampaignPerformanceRow, InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';
import { formatINR } from '@/types/marketplace';
import { CampaignStatusBadge } from '@/components/marketplace/MarketplaceStatusBadge';

interface CampaignPerformanceSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const CampaignPerformanceSection: React.FC<CampaignPerformanceSectionProps> = ({ data }) => {
  const { campaigns } = data;
  const [selectedCampaign, setSelectedCampaign] = useState<CampaignPerformanceRow | null>(null);
  const maxFunnel = Math.max(1, ...campaigns.funnel.map((f) => f.count));

  return (
    <div className="space-y-6">
      {/* 12 Campaign Metrics */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Published', value: campaigns.totalPublished },
          { label: 'Active Campaigns', value: campaigns.active },
          { label: 'Paused Campaigns', value: campaigns.paused },
          { label: 'Expired Campaigns', value: campaigns.expired },
          { label: 'Total Campaign Views', value: campaigns.totalViews },
          { label: 'Unique Business Visitors', value: campaigns.uniqueVisitors },
          { label: 'Businesses Interested', value: campaigns.businessesInterested },
          { label: 'Applications Received', value: campaigns.applicationsReceived },
          { label: 'Applications Accepted', value: campaigns.applicationsAccepted },
          { label: 'Applications Rejected', value: campaigns.applicationsRejected },
          { label: 'Orders Generated', value: campaigns.ordersGenerated },
          { label: 'Revenue Generated', value: formatINR(campaigns.revenueGenerated) },
        ].map((m) => (
          <Card key={m.label} className="border border-border">
            <CardContent className="p-3.5">
              <p className="text-[11px] text-muted-foreground leading-tight">{m.label}</p>
              <p className="text-xl font-bold text-foreground mt-1">{m.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Campaign Conversion Funnel */}
      <Card className="border border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Campaign Conversion Funnel</CardTitle>
          <CardDescription className="text-xs">
            Impressions → Detail Views → Business Applications → Accepted → Orders → Completed Collaborations
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {campaigns.funnel.every((f) => f.count === 0) ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No campaign funnel events recorded in {data.dateRange.label}.
            </p>
          ) : (
            campaigns.funnel.map((stage, idx) => (
              <div key={stage.stage} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">
                    {idx + 1}. {stage.stage}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-foreground">{stage.count.toLocaleString()}</span>
                    {stage.rateFromPrev !== null && (
                      <Badge variant="secondary" className="text-[10px]">
                        <ArrowRight className="h-2.5 w-2.5 mr-0.5" />
                        {stage.rateFromPrev}%
                      </Badge>
                    )}
                  </div>
                </div>
                <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${Math.max(5, Math.round((stage.count / maxFunnel) * 100))}%` }}
                  />
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      {/* Campaign Performance Table */}
      <Card className="border border-border overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Campaign Performance Comparison</CardTitle>
          <CardDescription className="text-xs">
            Click any campaign row to inspect daily views, conversion breakdown, and popular services
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {campaigns.rows.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-muted-foreground">
              <Megaphone className="h-8 w-8 mx-auto opacity-40" />
              <p className="text-sm font-medium text-foreground">No published campaigns yet</p>
              <p className="text-xs">Published creator campaigns and their conversion metrics will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 text-xs">
                    <TableHead>Campaign</TableHead>
                    <TableHead>Published</TableHead>
                    <TableHead>Views</TableHead>
                    <TableHead>Unique Visitors</TableHead>
                    <TableHead>Applications</TableHead>
                    <TableHead>Accepted</TableHead>
                    <TableHead>Completed Orders</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Conversion</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {campaigns.rows.map((c) => (
                    <TableRow
                      key={c.id}
                      onClick={() => setSelectedCampaign(c)}
                      className="cursor-pointer hover:bg-muted/40"
                    >
                      <TableCell>
                        <p className="font-semibold text-foreground">{c.title}</p>
                        <p className="text-[11px] font-mono text-muted-foreground">{c.campaign_code}</p>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {format(new Date(c.publication_date), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell>{c.views}</TableCell>
                      <TableCell>{c.unique_visitors}</TableCell>
                      <TableCell>{c.applications_received}</TableCell>
                      <TableCell>{c.applications_accepted}</TableCell>
                      <TableCell>{c.completed_orders}</TableCell>
                      <TableCell className="font-bold text-foreground">{formatINR(c.revenue_generated)}</TableCell>
                      <TableCell>{c.conversion_rate}%</TableCell>
                      <TableCell>
                        <CampaignStatusBadge status={c.status} />
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Individual Campaign Analytics Drawer */}
      <Sheet open={Boolean(selectedCampaign)} onOpenChange={(o) => !o && setSelectedCampaign(null)}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          {selectedCampaign && (
            <>
              <SheetHeader>
                <SheetTitle>{selectedCampaign.title}</SheetTitle>
                <SheetDescription>
                  {selectedCampaign.campaign_code} • Published{' '}
                  {format(new Date(selectedCampaign.publication_date), 'dd MMM yyyy')}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 py-5 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-lg border border-border p-3">
                    <span className="text-muted-foreground block">Campaign Views</span>
                    <span className="text-lg font-bold text-foreground">{selectedCampaign.views}</span>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <span className="text-muted-foreground block">Applications Received</span>
                    <span className="text-lg font-bold text-foreground">{selectedCampaign.applications_received}</span>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <span className="text-muted-foreground block">Conversion Rate</span>
                    <span className="text-lg font-bold text-foreground">{selectedCampaign.conversion_rate}%</span>
                  </div>
                  <div className="rounded-lg border border-border p-3">
                    <span className="text-muted-foreground block">Revenue Generated</span>
                    <span className="text-lg font-bold text-emerald-600">
                      {formatINR(selectedCampaign.revenue_generated)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2">
                  <p className="font-semibold text-foreground text-sm">Daily Campaign Views</p>
                  {selectedCampaign.daily_views.length === 0 ? (
                    <p className="text-muted-foreground">No daily view history recorded in this range.</p>
                  ) : (
                    <div className="h-44 border border-border rounded-lg p-2">
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={selectedCampaign.daily_views}>
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                          <XAxis dataKey="date" tick={{ fontSize: 10 }} />
                          <YAxis allowDecimals={false} tick={{ fontSize: 10 }} />
                          <Tooltip />
                          <Area type="monotone" dataKey="views" stroke="hsl(var(--primary))" fill="hsl(var(--primary))" fillOpacity={0.15} />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                <div className="space-y-2">
                  <p className="font-semibold text-foreground text-sm">Most Popular Services</p>
                  {selectedCampaign.popular_services.length === 0 ? (
                    <p className="text-muted-foreground">No linked service orders yet.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {selectedCampaign.popular_services.map((s) => (
                        <Badge key={s} variant="secondary">{s}</Badge>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default CampaignPerformanceSection;
