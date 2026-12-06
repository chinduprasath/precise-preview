import { useQuery } from '@tanstack/react-query';
import { fetchInfluencerAnalyticsDashboard } from '@/services/influencerAnalyticsService';
import type { AnalyticsDateRange } from '@/types/influencerAnalytics';

export const useInfluencerAnalyticsDashboard = (dateRange: AnalyticsDateRange) => {
  return useQuery({
    queryKey: [
      'influencer-analytics-dashboard',
      dateRange.preset,
      dateRange.from.toISOString(),
      dateRange.to.toISOString(),
    ],
    queryFn: () => fetchInfluencerAnalyticsDashboard(dateRange),
    staleTime: 30_000,
  });
};
