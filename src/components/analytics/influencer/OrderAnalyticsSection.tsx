import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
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
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet';
import { Download, ExternalLink, FileSpreadsheet, FileText, Search, ShoppingBag } from 'lucide-react';
import {
  ORDER_STATUS_LABELS,
  type GranularOrderStatus,
  type InfluencerAnalyticsDashboardData,
  type InfluencerOrderRecord,
} from '@/types/influencerAnalytics';
import { formatINR } from '@/types/marketplace';
import { exportOrdersCSV, exportOrdersExcel, exportOrdersPDF } from '@/lib/influencerAnalyticsExports';

interface OrderAnalyticsSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const STATUS_KEYS: GranularOrderStatus[] = [
  'new',
  'awaiting_acceptance',
  'awaiting_payment',
  'in_progress',
  'awaiting_content_submission',
  'awaiting_business_approval',
  'completed',
  'cancelled',
  'rejected',
  'refunded',
  'disputed',
];

const OrderAnalyticsSection: React.FC<OrderAnalyticsSectionProps> = ({ data }) => {
  const { orders, dateRange } = data;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'date_desc' | 'amount_desc' | 'net_desc'>('date_desc');
  const [page, setPage] = useState(1);
  const pageSize = 10;
  const [selectedOrder, setSelectedOrder] = useState<InfluencerOrderRecord | null>(null);

  const filtered = useMemo(() => {
    let list = [...orders.records];
    if (statusFilter !== 'all') {
      list = list.filter((o) => o.order_status === statusFilter);
    }
    if (platformFilter !== 'all') {
      list = list.filter((o) => o.platform.toLowerCase() === platformFilter);
    }
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      list = list.filter(
        (o) =>
          o.order_code.toLowerCase().includes(q) ||
          o.business_name.toLowerCase().includes(q) ||
          o.service_name.toLowerCase().includes(q) ||
          o.business_category.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => {
      if (sortBy === 'amount_desc') return b.order_amount - a.order_amount;
      if (sortBy === 'net_desc') return b.net_earnings - a.net_earnings;
      return new Date(b.order_date).getTime() - new Date(a.order_date).getTime();
    });
    return list;
  }, [orders.records, statusFilter, platformFilter, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const fmtDate = (d?: string | null) => {
    if (!d) return '—';
    try {
      return format(new Date(d), 'dd MMM yyyy');
    } catch {
      return d;
    }
  };

  const statusBadgeClass = (st: string) => {
    if (st === 'completed') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (['cancelled', 'rejected', 'refunded', 'disputed'].includes(st)) return 'bg-rose-50 text-rose-700 border-rose-200';
    if (['in_progress', 'awaiting_business_approval'].includes(st)) return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="space-y-6">
      {/* Order Summary Breakdown (Total + 11 Granular Statuses) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        <Card
          onClick={() => { setStatusFilter('all'); setPage(1); }}
          className={`border cursor-pointer transition-colors ${statusFilter === 'all' ? 'border-primary bg-primary/5' : 'border-border'}`}
        >
          <CardContent className="p-3">
            <p className="text-[11px] text-muted-foreground">Total Orders Received</p>
            <p className="text-xl font-bold text-foreground mt-0.5">{orders.totalReceived}</p>
          </CardContent>
        </Card>
        {STATUS_KEYS.map((st) => (
          <Card
            key={st}
            onClick={() => { setStatusFilter(st); setPage(1); }}
            className={`border cursor-pointer transition-colors ${statusFilter === st ? 'border-primary bg-primary/5' : 'border-border'}`}
          >
            <CardContent className="p-3">
              <p className="text-[11px] text-muted-foreground truncate">{ORDER_STATUS_LABELS[st]}</p>
              <p className="text-xl font-bold text-foreground mt-0.5">{orders.countsByStatus[st] || 0}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Monthly Order Trend Chart */}
      <Card className="border border-border">
        <CardHeader className="pb-2">
          <CardTitle className="text-base">Order Performance Trend</CardTitle>
          <CardDescription className="text-xs">
            Monthly comparison of orders received, accepted, completed, and cancelled
          </CardDescription>
        </CardHeader>
        <CardContent className="h-72">
          {orders.monthlyTrends.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-sm text-muted-foreground gap-2">
              <ShoppingBag className="h-8 w-8 opacity-40" />
              <p>No orders recorded in {dateRange.label}.</p>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={orders.monthlyTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="month" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="received" name="Received" fill="hsl(var(--primary))" radius={[3, 3, 0, 0]} />
                <Bar dataKey="accepted" name="Accepted" fill="#0ea5e9" radius={[3, 3, 0, 0]} />
                <Bar dataKey="completed" name="Completed" fill="#10b981" radius={[3, 3, 0, 0]} />
                <Bar dataKey="cancelled" name="Cancelled" fill="#f43f5e" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>

      {/* Complete Order Details Table + Exports */}
      <Card className="border border-border overflow-hidden">
        <CardHeader className="pb-3 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <CardTitle className="text-base">Complete Order Details</CardTitle>
              <CardDescription className="text-xs">
                Click any order row to inspect full deliverables, timeline, and financial breakdown
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1"
                onClick={() => exportOrdersCSV(filtered, dateRange)}
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1"
                onClick={() => exportOrdersExcel(filtered, dateRange)}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" />
                Excel
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="h-8 text-xs gap-1"
                onClick={() => exportOrdersPDF(filtered, dateRange)}
              >
                <FileText className="h-3.5 w-3.5" />
                PDF
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="relative sm:col-span-2">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                placeholder="Search by Order ID, business, service, or category..."
                className="pl-8 h-9 text-xs"
              />
            </div>
            <Select value={platformFilter} onValueChange={(v) => { setPlatformFilter(v); setPage(1); }}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Platforms" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Platforms</SelectItem>
                <SelectItem value="instagram">Instagram</SelectItem>
                <SelectItem value="youtube">YouTube</SelectItem>
                <SelectItem value="facebook">Facebook</SelectItem>
                <SelectItem value="twitter">Twitter / X</SelectItem>
                <SelectItem value="tiktok">TikTok</SelectItem>
              </SelectContent>
            </Select>
            <Select value={sortBy} onValueChange={(v: any) => setSortBy(v)}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date_desc">Latest First</SelectItem>
                <SelectItem value="amount_desc">Highest Amount</SelectItem>
                <SelectItem value="net_desc">Highest Net Earnings</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {paginated.length === 0 ? (
            <div className="p-10 text-center text-sm text-muted-foreground">
              No orders match your current filters in {dateRange.label}.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 text-xs">
                    <TableHead>Order ID</TableHead>
                    <TableHead>Business</TableHead>
                    <TableHead>Service / Package</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Order Date</TableHead>
                    <TableHead>Delivery</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Commission</TableHead>
                    <TableHead>Fees / Adj</TableHead>
                    <TableHead>Net Earnings</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {paginated.map((o) => (
                    <TableRow
                      key={o.id}
                      onClick={() => setSelectedOrder(o)}
                      className="cursor-pointer hover:bg-muted/40"
                    >
                      <TableCell className="font-mono font-medium whitespace-nowrap">{o.order_code}</TableCell>
                      <TableCell>
                        <p className="font-semibold text-foreground whitespace-nowrap">{o.business_name}</p>
                        <p className="text-[11px] text-muted-foreground">{o.business_category}</p>
                      </TableCell>
                      <TableCell className="max-w-[180px] truncate">{o.service_name}</TableCell>
                      <TableCell className="capitalize">{o.platform}</TableCell>
                      <TableCell className="whitespace-nowrap">{fmtDate(o.order_date)}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {o.actual_completion_date ? fmtDate(o.actual_completion_date) : fmtDate(o.expected_delivery_date)}
                      </TableCell>
                      <TableCell className="font-medium whitespace-nowrap">{formatINR(o.order_amount)}</TableCell>
                      <TableCell className="text-muted-foreground whitespace-nowrap">-{formatINR(o.platform_commission)}</TableCell>
                      <TableCell className="text-muted-foreground whitespace-nowrap">
                        -{formatINR(o.payment_processing_fee + o.refund_adjustment)}
                      </TableCell>
                      <TableCell className="font-bold text-foreground whitespace-nowrap">{formatINR(o.net_earnings)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize text-[10px] ${statusBadgeClass(o.order_status)}`}>
                          {o.order_status.replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="capitalize text-[10px]">
                          {o.payment_status.replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-between p-4 border-t border-border text-xs">
              <span className="text-muted-foreground">
                Page {page} of {totalPages} ({filtered.length} orders)
              </span>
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
        </CardContent>
      </Card>

      {/* Complete Order Detail Drawer */}
      <Sheet open={Boolean(selectedOrder)} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <SheetContent side="right" className="w-full sm:max-w-lg overflow-y-auto">
          {selectedOrder && (
            <>
              <SheetHeader>
                <SheetTitle className="flex items-center gap-2">
                  <span>Order {selectedOrder.order_code}</span>
                  <Badge variant="outline" className={`capitalize text-xs ${statusBadgeClass(selectedOrder.order_status)}`}>
                    {selectedOrder.order_status.replace(/_/g, ' ')}
                  </Badge>
                </SheetTitle>
                <SheetDescription>
                  {selectedOrder.business_name} • {selectedOrder.business_category}
                </SheetDescription>
              </SheetHeader>

              <div className="space-y-5 py-5 text-xs">
                <div className="rounded-lg border border-border p-3.5 space-y-2">
                  <p className="font-semibold text-foreground text-sm">Purchased Service &amp; Deliverables</p>
                  <p className="text-foreground font-medium">
                    {selectedOrder.service_name} <span className="text-muted-foreground capitalize">({selectedOrder.platform})</span>
                  </p>
                  {selectedOrder.custom_requirements && (
                    <p className="text-muted-foreground whitespace-pre-wrap">{selectedOrder.custom_requirements}</p>
                  )}
                  {selectedOrder.deliverables.length > 0 && (
                    <ul className="list-disc pl-4 space-y-0.5 text-muted-foreground">
                      {selectedOrder.deliverables.map((d, i) => (
                        <li key={i}>
                          {d.count}× {d.type} {d.description ? `— ${d.description}` : ''}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {/* Payment Breakdown */}
                <div className="rounded-lg border border-border p-3.5 space-y-1.5">
                  <p className="font-semibold text-foreground text-sm mb-2">Payment &amp; Earnings Breakdown</p>
                  <div className="flex justify-between"><span className="text-muted-foreground">Gross Order Amount</span><span className="font-medium">{formatINR(selectedOrder.order_amount)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Platform Commission</span><span className="text-rose-600">-{formatINR(selectedOrder.platform_commission)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Payment Processing Fee</span><span className="text-rose-600">-{formatINR(selectedOrder.payment_processing_fee)}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Refund / Adjustments</span><span className="text-rose-600">-{formatINR(selectedOrder.refund_adjustment)}</span></div>
                  <div className="flex justify-between pt-2 border-t border-border font-bold text-sm">
                    <span>Final Net Earnings</span>
                    <span className="text-emerald-600">{formatINR(selectedOrder.net_earnings)}</span>
                  </div>
                </div>

                {/* Timeline */}
                <div className="rounded-lg border border-border p-3.5 space-y-2">
                  <p className="font-semibold text-foreground text-sm">Order Timeline</p>
                  <div className="space-y-1.5 text-muted-foreground">
                    <div className="flex justify-between"><span>Order Date</span><span className="text-foreground">{fmtDate(selectedOrder.order_date)}</span></div>
                    <div className="flex justify-between"><span>Accepted Date</span><span className="text-foreground">{fmtDate(selectedOrder.accepted_date)}</span></div>
                    <div className="flex justify-between"><span>Expected Delivery</span><span className="text-foreground">{fmtDate(selectedOrder.expected_delivery_date)}</span></div>
                    <div className="flex justify-between"><span>Actual Completion</span><span className="text-foreground">{fmtDate(selectedOrder.actual_completion_date)}</span></div>
                  </div>
                </div>

                {/* Delivery Links */}
                {selectedOrder.delivery_links.length > 0 && (
                  <div className="rounded-lg border border-border p-3.5 space-y-2">
                    <p className="font-semibold text-foreground text-sm">Uploaded Content &amp; Delivery Links</p>
                    {selectedOrder.delivery_links.map((lnk, idx) => (
                      <a
                        key={idx}
                        href={lnk.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-primary hover:underline truncate"
                      >
                        <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                        <span className="capitalize">{lnk.platform}:</span> {lnk.url}
                      </a>
                    ))}
                  </div>
                )}

                {/* Revisions */}
                {selectedOrder.revision_requests.length > 0 && (
                  <div className="rounded-lg border border-border p-3.5 space-y-2">
                    <p className="font-semibold text-foreground text-sm">Revision Requests</p>
                    {selectedOrder.revision_requests.map((rev, i) => (
                      <div key={i} className="p-2 rounded bg-muted/40">
                        <p className="text-foreground">{rev.note}</p>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{fmtDate(rev.date)}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
};

export default OrderAnalyticsSection;
