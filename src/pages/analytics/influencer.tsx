import React, { useMemo, useState } from 'react';
import { format, subDays } from 'date-fns';
import { Navigate } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Activity,
  AlertCircle,
  BarChart3,
  Building2,
  Eye,
  Info,
  IndianRupee,
  Megaphone,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
} from 'lucide-react';
import type { AnalyticsDatePreset, AnalyticsSectionId } from '@/types/influencerAnalytics';
import { resolveAnalyticsDateRange } from '@/services/influencerAnalyticsService';
import { useInfluencerAnalyticsDashboard } from '@/hooks/useInfluencerAnalytics';
import AnalyticsDateFilterBar from '@/components/analytics/influencer/AnalyticsDateFilterBar';
import OverviewSection from '@/components/analytics/influencer/OverviewSection';
import ProfileAnalyticsSection from '@/components/analytics/influencer/ProfileAnalyticsSection';
import OrderAnalyticsSection from '@/components/analytics/influencer/OrderAnalyticsSection';
import EarningsAnalyticsSection from '@/components/analytics/influencer/EarningsAnalyticsSection';
import CampaignPerformanceSection from '@/components/analytics/influencer/CampaignPerformanceSection';
import BrandOutreachSection from '@/components/analytics/influencer/BrandOutreachSection';
import AudienceAnalyticsSection from '@/components/analytics/influencer/AudienceAnalyticsSection';
import PayoutHistorySection from '@/components/analytics/influencer/PayoutHistorySection';
import InsightsSection from '@/components/analytics/influencer/InsightsSection';

interface SectionDef {
  id: AnalyticsSectionId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ANALYTICS_SECTIONS: SectionDef[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'profile', label: 'Profile Analytics', icon: Eye },
  { id: 'orders', label: 'Orders', icon: ShoppingBag },
  { id: 'earnings', label: 'Earnings', icon: IndianRupee },
  { id: 'campaigns', label: 'Campaign Performance', icon: Megaphone },
  { id: 'brand_outreach', label: 'Brand Outreach', icon: Building2 },
  { id: 'audience', label: 'Audience Analytics', icon: Users },
  { id: 'payouts', label: 'Payout History', icon: Wallet },
  { id: 'insights', label: 'Insights', icon: Sparkles },
];

const InfluencerAnalyticsPage: React.FC = () => {
  // Enforce privacy: business accounts must not view private influencer analytics
  const userType = typeof window !== 'undefined' ? localStorage.getItem('userType') : null;
  const [activeSection, setActiveSection] = useState<AnalyticsSectionId>('overview');
  const [preset, setPreset] = useState<AnalyticsDatePreset>('last_30_days');
  const [customFrom, setCustomFrom] = useState(() => format(subDays(new Date(), 29), 'yyyy-MM-dd'));
  const [customTo, setCustomTo] = useState(() => format(new Date(), 'yyyy-MM-dd'));

  const dateRange = useMemo(
    () =>
      resolveAnalyticsDateRange(
        preset,
        customFrom ? new Date(`${customFrom}T00:00:00`) : undefined,
        customTo ? new Date(`${customTo}T23:59:59`) : undefined
      ),
    [preset, customFrom, customTo]
  );

  const { data, isLoading, isFetching, isError, error, refetch } =
    useInfluencerAnalyticsDashboard(dateRange);

  if (userType === 'business') {
    return <Navigate to="/dashboard/business" replace />;
  }

  const renderSection = () => {
    if (!data) return null;
    switch (activeSection) {
      case 'overview':
        return <OverviewSection data={data} />;
      case 'profile':
        return <ProfileAnalyticsSection data={data} />;
      case 'orders':
        return <OrderAnalyticsSection data={data} />;
      case 'earnings':
        return <EarningsAnalyticsSection data={data} />;
      case 'campaigns':
        return <CampaignPerformanceSection data={data} />;
      case 'brand_outreach':
        return <BrandOutreachSection data={data} />;
      case 'audience':
        return <AudienceAnalyticsSection data={data} />;
      case 'payouts':
        return <PayoutHistorySection data={data} />;
      case 'insights':
        return <InsightsSection data={data} />;
      default:
        return <OverviewSection data={data} />;
    }
  };

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto px-4 py-5 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-[1440px] mx-auto space-y-5">
            {/* Page Header & Date Filter Bar */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
                  <Activity className="h-6 w-6 text-primary" />
                  <span>Influencer Analytics</span>
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  Real-time visibility into profile discovery, business interest, service orders, campaigns, and net earnings.
                </p>
              </div>

              <AnalyticsDateFilterBar
                dateRange={dateRange}
                customFrom={customFrom}
                customTo={customTo}
                onPresetChange={setPreset}
                onCustomFromChange={setCustomFrom}
                onCustomToChange={setCustomTo}
                onRefresh={() => refetch()}
                isFetching={isFetching}
              />
            </div>

            {/* Horizontal Analytics Section Tabs (Desktop & Mobile) */}
            <div className="border-b border-border">
              <nav
                aria-label="Analytics sections"
                className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-2.5"
              >
                {ANALYTICS_SECTIONS.map((section) => {
                  const Icon = section.icon;
                  const active = activeSection === section.id;
                  return (
                    <button
                      key={section.id}
                      type="button"
                      onClick={() => setActiveSection(section.id)}
                      className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-colors shrink-0 ${
                        active
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5 shrink-0" />
                      <span>{section.label}</span>
                    </button>
                  );
                })}
              </nav>
            </div>

            {/* Schema Migration Notice (only shown if dedicated analytics tables are not yet applied in Supabase) */}
            {data?.schemaPendingMigration && (
              <div className="rounded-lg border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/25 px-4 py-3 flex items-start gap-2.5 text-xs text-blue-900 dark:text-blue-200">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
                <div>
                  <span className="font-semibold">Live Base Data Active:</span> Apply{' '}
                  <code className="px-1 py-0.5 rounded bg-blue-100 dark:bg-blue-900/50 font-mono text-[11px]">
                    supabase/migrations/20261206144500_influencer_analytics_dashboard.sql
                  </code>{' '}
                  in Supabase SQL Editor to enable full profile event tracking, immutable ledger triggers, and
                  analytics charts.
                </div>
              </div>
            )}

            {/* Main Analytics Content */}
            <div className="w-full space-y-4">
              {isLoading ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Skeleton key={i} className="h-28 rounded-xl" />
                    ))}
                  </div>
                  <Skeleton className="h-64 rounded-xl" />
                  <Skeleton className="h-72 rounded-xl" />
                </div>
              ) : isError ? (
                <Card className="border border-destructive/40 p-8 text-center space-y-3">
                  <AlertCircle className="h-9 w-9 text-destructive mx-auto" />
                  <div className="space-y-1">
                    <h3 className="text-sm font-semibold text-foreground">
                      Unable to Load Analytics Data
                    </h3>
                    <p className="text-xs text-muted-foreground max-w-md mx-auto">
                      {(error as Error)?.message || 'An unexpected error occurred while fetching your analytics.'}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => refetch()} className="gap-1.5">
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </Button>
                </Card>
              ) : (
                renderSection()
              )}
            </div>
          </div>
        </main>
      </div>

      <MobileBottomNav />
    </div>
  );
};

export default InfluencerAnalyticsPage;
