import React, { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { ArrowRight, Building2, Search } from 'lucide-react';
import type { InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';
import { BRAND_INDUSTRIES, formatINR } from '@/types/marketplace';

interface BrandOutreachSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const BrandOutreachSection: React.FC<BrandOutreachSectionProps> = ({ data }) => {
  const { brandOutreach } = data;
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const maxFunnel = Math.max(1, ...brandOutreach.funnel.map((f) => f.count));

  const filtered = useMemo(() => {
    return brandOutreach.history.filter((row) => {
      if (categoryFilter !== 'all' && row.brand_industry !== categoryFilter) return false;
      if (statusFilter !== 'all' && row.proposal_status !== statusFilter) return false;
      if (locationFilter.trim() && !row.brand_location.toLowerCase().includes(locationFilter.trim().toLowerCase())) {
        return false;
      }
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        if (
          !row.brand_name.toLowerCase().includes(q) &&
          !row.proposal_service_offered.toLowerCase().includes(q)
        ) {
          return false;
        }
      }
      return true;
    });
  }, [brandOutreach.history, categoryFilter, statusFilter, locationFilter, search]);

  const statusColor = (s: string) => {
    if (s === 'accepted') return 'bg-emerald-50 text-emerald-700 border-emerald-200';
    if (s === 'rejected') return 'bg-rose-50 text-rose-700 border-rose-200';
    if (s === 'viewed') return 'bg-blue-50 text-blue-700 border-blue-200';
    return 'bg-amber-50 text-amber-700 border-amber-200';
  };

  return (
    <div className="space-y-6">
      {/* 11 Brand Marketplace Outreach KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: 'Total Brands Viewed', value: brandOutreach.totalBrandsViewed },
          { label: 'Unique Brands Visited', value: brandOutreach.uniqueBrandsVisited },
          { label: 'Brands Followed', value: brandOutreach.brandsFollowed },
          { label: 'Brands Saved', value: brandOutreach.brandsSaved },
          { label: 'Proposals Sent', value: brandOutreach.proposalsSent },
          { label: 'Proposals Viewed', value: brandOutreach.proposalsViewed },
          { label: 'Proposals Accepted', value: brandOutreach.proposalsAccepted },
          { label: 'Proposals Rejected', value: brandOutreach.proposalsRejected },
          { label: 'Proposals Pending', value: brandOutreach.proposalsPending },
          { label: 'Orders via Outreach', value: brandOutreach.ordersGenerated },
          { label: 'Outreach Revenue', value: formatINR(brandOutreach.revenueGenerated) },
        ].map((m) => (
          <Card key={m.label} className="border border-border">
            <CardContent className="p-3.5">
              <p className="text-[11px] text-muted-foreground leading-tight">{m.label}</p>
              <p className="text-xl font-bold text-foreground mt-1">{m.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Brand Outreach Conversion Funnel */}
      <Card className="border border-border">
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Brand Outreach Conversion Funnel</CardTitle>
          <CardDescription className="text-xs">
            Brands Discovered → Profiles Viewed → Proposals Sent → Accepted → Orders Created → Completed
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {brandOutreach.funnel.every((f) => f.count === 0) ? (
            <p className="py-6 text-center text-xs text-muted-foreground">
              No Brand Marketplace outreach recorded in {data.dateRange.label}.
            </p>
          ) : (
            brandOutreach.funnel.map((stage, idx) => (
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

      {/* Brand Outreach History Table */}
      <Card className="border border-border overflow-hidden">
        <CardHeader className="pb-3 space-y-3">
          <div>
            <CardTitle className="text-base">Brand Outreach History</CardTitle>
            <CardDescription className="text-xs">
              Tracked separately from campaign applications — filter by category, location, and proposal status
            </CardDescription>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search brand or service..."
                className="pl-8 h-9 text-xs"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Industries" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Industries</SelectItem>
                {BRAND_INDUSTRIES.map((i) => (
                  <SelectItem key={i} value={i}>{i}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Input
              value={locationFilter}
              onChange={(e) => setLocationFilter(e.target.value)}
              placeholder="Filter by location..."
              className="h-9 text-xs"
            />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="viewed">Viewed</SelectItem>
                <SelectItem value="accepted">Accepted</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {filtered.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-muted-foreground">
              <Building2 className="h-8 w-8 mx-auto opacity-40" />
              <p className="text-sm font-medium text-foreground">No outreach proposals found</p>
              <p className="text-xs">Proposals sent to brands via Brand Marketplace will be tracked here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 text-xs">
                    <TableHead>Brand Name</TableHead>
                    <TableHead>Industry</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Date Contacted</TableHead>
                    <TableHead>Proposal / Service Offered</TableHead>
                    <TableHead>Proposed Price</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Final Order Value</TableHead>
                    <TableHead>Earnings</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {filtered.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-semibold text-foreground">{row.brand_name}</TableCell>
                      <TableCell>{row.brand_industry}</TableCell>
                      <TableCell>{row.brand_location}</TableCell>
                      <TableCell className="whitespace-nowrap">
                        {format(new Date(row.date_contacted), 'dd MMM yyyy')}
                      </TableCell>
                      <TableCell>{row.proposal_service_offered}</TableCell>
                      <TableCell>{formatINR(row.proposed_price)}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={`capitalize text-[10px] ${statusColor(row.proposal_status)}`}>
                          {row.proposal_status}
                        </Badge>
                      </TableCell>
                      <TableCell>{row.final_order_value > 0 ? formatINR(row.final_order_value) : '—'}</TableCell>
                      <TableCell className="font-bold text-emerald-600">
                        {row.earnings > 0 ? formatINR(row.earnings) : '—'}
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

export default BrandOutreachSection;
