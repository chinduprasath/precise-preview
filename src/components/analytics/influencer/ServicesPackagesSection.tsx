import React, { useMemo, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { LayoutGrid } from 'lucide-react';
import type { InfluencerAnalyticsDashboardData } from '@/types/influencerAnalytics';
import { formatINR } from '@/types/marketplace';

interface ServicesPackagesSectionProps {
  data: InfluencerAnalyticsDashboardData;
}

const ServicesPackagesSection: React.FC<ServicesPackagesSectionProps> = ({ data }) => {
  const { services } = data;
  const [onlyHighViewsLowOrders, setOnlyHighViewsLowOrders] = useState(false);

  const visibleRows = useMemo(() => {
    if (!onlyHighViewsLowOrders) return services.rows;
    return services.rows.filter((r) => r.views >= 10 && r.conversion_rate < 5);
  }, [services.rows, onlyHighViewsLowOrders]);

  return (
    <div className="space-y-6">
      {/* 9 Service & Package KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {[
          { label: 'Total Services & Packages', value: services.totalListed },
          { label: 'Most Viewed Service', value: services.mostViewed?.service_name || '—' },
          { label: 'Most Purchased Service', value: services.mostPurchased?.service_name || '—' },
          { label: 'Highest Revenue Service', value: services.highestRevenue?.service_name || '—' },
          { label: 'Best Converting Package', value: services.bestConvertingPackage?.service_name || '—' },
          { label: 'Avg. Service Price', value: formatINR(services.avgServicePrice) },
          { label: 'Avg. Package Value', value: formatINR(services.avgPackageValue) },
          { label: 'Custom Package Requests', value: services.customPackageRequests },
          { label: 'Custom Package Acceptance', value: `${services.customPackageAcceptanceRate}%` },
        ].map((item) => (
          <Card key={item.label} className="border border-border">
            <CardContent className="p-3.5">
              <p className="text-[11px] text-muted-foreground">{item.label}</p>
              <p className="text-base sm:text-lg font-bold text-foreground mt-1 truncate">{item.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table with High Views / Low Orders filter */}
      <Card className="border border-border overflow-hidden">
        <CardHeader className="pb-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base">Services &amp; Packages Performance</CardTitle>
            <CardDescription className="text-xs">
              Compare views, enquiries, completed orders, revenue, and conversion rate per offering
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id="high-views-low-orders"
              checked={onlyHighViewsLowOrders}
              onCheckedChange={setOnlyHighViewsLowOrders}
            />
            <Label htmlFor="high-views-low-orders" className="text-xs cursor-pointer">
              Highlight high views, low orders (&lt;5% conv.)
            </Label>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {visibleRows.length === 0 ? (
            <div className="p-10 text-center space-y-2 text-muted-foreground">
              <LayoutGrid className="h-8 w-8 mx-auto opacity-40" />
              <p className="text-sm font-medium text-foreground">
                {onlyHighViewsLowOrders
                  ? 'No under-converting services detected'
                  : 'No services or packages tracked yet'}
              </p>
              <p className="text-xs">
                {onlyHighViewsLowOrders
                  ? 'None of your offerings currently have 10+ views with under 5% conversion.'
                  : 'Add services or packages in Services to track their conversion performance here.'}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/40 text-xs">
                    <TableHead>Service / Package Name</TableHead>
                    <TableHead>Platform</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Views</TableHead>
                    <TableHead>Enquiries</TableHead>
                    <TableHead>Orders</TableHead>
                    <TableHead>Completed</TableHead>
                    <TableHead>Revenue</TableHead>
                    <TableHead>Conversion Rate</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody className="text-xs">
                  {visibleRows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-foreground">{row.service_name}</span>
                          {row.is_package && <Badge variant="secondary" className="text-[10px]">Package</Badge>}
                        </div>
                      </TableCell>
                      <TableCell className="capitalize">{row.platform}</TableCell>
                      <TableCell>{formatINR(row.price)}</TableCell>
                      <TableCell>{row.views}</TableCell>
                      <TableCell>{row.enquiries}</TableCell>
                      <TableCell>{row.orders}</TableCell>
                      <TableCell>{row.completed_orders}</TableCell>
                      <TableCell className="font-bold text-foreground">{formatINR(row.revenue)}</TableCell>
                      <TableCell>
                        <Badge
                          variant="outline"
                          className={
                            row.views >= 10 && row.conversion_rate < 5
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }
                        >
                          {row.conversion_rate}%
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

export default ServicesPackagesSection;
