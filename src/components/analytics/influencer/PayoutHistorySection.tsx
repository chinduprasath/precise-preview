import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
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
  ArrowUpRight,
  CreditCard,
  Download,
  Landmark,
  Receipt,
  Search,
  Wallet,
} from 'lucide-react';
import type { InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';
import { formatINR } from '@/types/marketplace';
import { exportFinancialStatementCSV } from '@/lib/influencerAnalyticsExports';

interface PayoutHistorySectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const STATUS_STYLE: Record<string, string> = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-300',
  processing: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/30 dark:text-blue-300',
  pending: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/30 dark:text-amber-300',
  on_hold: 'bg-orange-50 text-orange-700 border-orange-200 dark:bg-orange-950/30 dark:text-orange-300',
  failed: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/30 dark:text-rose-300',
  refunded: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
};

const PayoutHistorySection: React.FC<PayoutHistorySectionProps> = ({ data }) => {
  const navigate = useNavigate();
  const { payouts } = data;
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const canWithdraw = payouts.availableBalance >= payouts.minimumWithdrawal && payouts.availableBalance > 0;

  const filteredLedger = useMemo(() => {
    return payouts.ledger.filter((row) => {
      if (statusFilter !== 'all' && row.transaction_status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const matchCode = row.transaction_code.toLowerCase().includes(q);
        const matchBiz = (row.business_name || '').toLowerCase().includes(q);
        const matchOrder = (row.order_code || '').toLowerCase().includes(q);
        if (!matchCode && !matchBiz && !matchOrder) return false;
      }
      return true;
    });
  }, [payouts.ledger, search, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Top Wallet & Payout Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border border-border">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Available Balance</p>
                <Wallet className="h-4 w-4 text-emerald-600" />
              </div>
              <p className="text-2xl font-bold text-foreground mt-1.5">
                {formatINR(payouts.availableBalance)}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {canWithdraw
                  ? 'Eligible for withdrawal to your payout account.'
                  : `Minimum withdrawal threshold: ${formatINR(payouts.minimumWithdrawal)}`}
              </p>
            </div>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 w-fit text-xs gap-1.5"
              onClick={() => navigate('/wallet/influencer')}
            >
              <span>Manage Wallet &amp; Withdraw</span>
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Button>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <p className="text-xs text-muted-foreground">Minimum Withdrawal Requirement</p>
              <Landmark className="h-4 w-4 text-primary" />
            </div>
            <p className="text-2xl font-bold text-foreground mt-1.5">
              {formatINR(payouts.minimumWithdrawal)}
            </p>
            <p className="text-[11px] text-muted-foreground mt-1">
              Configured via platform wallet settings. Cancelled and refunded orders are excluded from payout eligibility.
            </p>
          </CardContent>
        </Card>

        <Card className="border border-border">
          <CardContent className="p-4 flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between">
                <p className="text-xs text-muted-foreground">Payment Methods Summary</p>
                <CreditCard className="h-4 w-4 text-indigo-600" />
              </div>
              {payouts.paymentMethodsSummary.length === 0 ? (
                <p className="text-xs text-muted-foreground mt-2">
                  No payout methods recorded yet. Add your bank or UPI method in Wallet Settings.
                </p>
              ) : (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {payouts.paymentMethodsSummary.map((method) => (
                    <Badge key={method} variant="secondary" className="text-xs">
                      {method}
                    </Badge>
                  ))}
                </div>
              )}
            </div>
            <Button
              size="sm"
              variant="outline"
              className="mt-3 w-fit text-xs gap-1.5"
              disabled={payouts.ledger.length === 0}
              onClick={() => exportFinancialStatementCSV(payouts.ledger, data.dateRange)}
            >
              <Download className="h-3.5 w-3.5" />
              <span>Download Financial Statement (CSV)</span>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Immutable Financial Ledger Table */}
      <Card className="border border-border overflow-hidden">
        <CardHeader className="pb-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Financial Transaction Ledger</CardTitle>
            <CardDescription className="text-xs">
              Immutable ledger entries recording gross amount, commission, fees, tax adjustments, and net payout.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-2.5 top-2.5" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search ID or business..."
                className="pl-8 h-8 text-xs w-[190px]"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-8 text-xs w-[140px]">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all" className="text-xs">All Statuses</SelectItem>
                <SelectItem value="pending" className="text-xs">Pending</SelectItem>
                <SelectItem value="processing" className="text-xs">Processing</SelectItem>
                <SelectItem value="paid" className="text-xs">Paid</SelectItem>
                <SelectItem value="on_hold" className="text-xs">On Hold</SelectItem>
                <SelectItem value="failed" className="text-xs">Failed</SelectItem>
                <SelectItem value="refunded" className="text-xs">Refunded</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {filteredLedger.length === 0 ? (
            <div className="py-10 text-center space-y-2 px-4">
              <Receipt className="h-9 w-9 text-muted-foreground/40 mx-auto" />
              <p className="text-sm font-medium text-foreground">No Financial Transactions Found</p>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Ledger entries are created automatically when orders are earned, adjusted, refunded, or paid out.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Transaction ID</TableHead>
                    <TableHead className="text-xs">Business</TableHead>
                    <TableHead className="text-xs">Type</TableHead>
                    <TableHead className="text-xs text-right">Gross</TableHead>
                    <TableHead className="text-xs text-right">Commission</TableHead>
                    <TableHead className="text-xs text-right">Proc. Fee</TableHead>
                    <TableHead className="text-xs text-right">Tax/Adj</TableHead>
                    <TableHead className="text-xs text-right">Net</TableHead>
                    <TableHead className="text-xs">Txn Date</TableHead>
                    <TableHead className="text-xs">Payout Date</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredLedger.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="text-xs font-mono font-medium">{row.transaction_code}</TableCell>
                      <TableCell className="text-xs">{row.business_name || '—'}</TableCell>
                      <TableCell className="text-xs capitalize">{row.entry_type.replace(/_/g, ' ')}</TableCell>
                      <TableCell className="text-xs text-right tabular-nums">{formatINR(row.gross_amount)}</TableCell>
                      <TableCell className="text-xs text-right tabular-nums text-muted-foreground">
                        {formatINR(row.platform_commission)}
                      </TableCell>
                      <TableCell className="text-xs text-right tabular-nums text-muted-foreground">
                        {formatINR(row.processing_fee)}
                      </TableCell>
                      <TableCell className="text-xs text-right tabular-nums text-muted-foreground">
                        {formatINR(row.tax_adjustment)}
                      </TableCell>
                      <TableCell className="text-xs text-right font-semibold tabular-nums">
                        {formatINR(row.net_amount)}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {format(new Date(row.transaction_date), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        {row.payout_date ? format(new Date(row.payout_date), 'dd MMM yyyy') : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-[10px] capitalize ${STATUS_STYLE[row.transaction_status] || ''}`}
                        >
                          {row.transaction_status.replace(/_/g, ' ')}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Withdrawal Request History */}
      <Card className="border border-border overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Withdrawal &amp; Payout History</CardTitle>
          <CardDescription className="text-xs">
            Tracks all withdrawal requests from Pending through Processing to Paid.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          {payouts.payoutHistory.length === 0 ? (
            <div className="py-8 text-center text-xs text-muted-foreground">
              No withdrawal requests recorded in the selected date range.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="text-xs">Reference</TableHead>
                    <TableHead className="text-xs">Payment Method</TableHead>
                    <TableHead className="text-xs text-right">Gross</TableHead>
                    <TableHead className="text-xs text-right">Fee</TableHead>
                    <TableHead className="text-xs text-right">Tax</TableHead>
                    <TableHead className="text-xs text-right">Net Payout</TableHead>
                    <TableHead className="text-xs">Requested</TableHead>
                    <TableHead className="text-xs">Paid At</TableHead>
                    <TableHead className="text-xs">Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {payouts.payoutHistory.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="text-xs font-mono font-medium">{p.payout_reference}</TableCell>
                      <TableCell className="text-xs">
                        <span className="capitalize">{p.payment_method.replace(/_/g, ' ')}</span>
                        {p.payment_method_summary && (
                          <span className="text-muted-foreground ml-1">({p.payment_method_summary})</span>
                        )}
                      </TableCell>
                      <TableCell className="text-xs text-right tabular-nums">{formatINR(p.gross_amount)}</TableCell>
                      <TableCell className="text-xs text-right tabular-nums text-muted-foreground">
                        {formatINR(p.platform_fee)}
                      </TableCell>
                      <TableCell className="text-xs text-right tabular-nums text-muted-foreground">
                        {formatINR(p.tax_withheld)}
                      </TableCell>
                      <TableCell className="text-xs text-right font-semibold tabular-nums">
                        {formatINR(p.net_payout)}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap">
                        {format(new Date(p.requested_at), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-muted-foreground">
                        {p.paid_at ? format(new Date(p.paid_at), 'dd MMM yyyy') : '—'}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={`text-[10px] capitalize ${STATUS_STYLE[p.payout_status] || ''}`}
                        >
                          {p.payout_status.replace(/_/g, ' ')}
                        </Badge>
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
  );
};

export default PayoutHistorySection;
