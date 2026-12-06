import {
  endOfDay,
  format,
  startOfDay,
  startOfYear,
  subDays,
  subMonths,
} from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { isMissingSchemaError } from '@/data/marketplaceStore';
import {
  DISCOVERY_SOURCE_LABELS,
  type AnalyticsDatePreset,
  type AnalyticsDateRange,
  type AnalyticsInsightItem,
  type BrandOutreachRow,
  type BusinessVisitorRow,
  type CampaignPerformanceRow,
  type EarningsLedgerRow,
  type GranularOrderStatus,
  type InfluencerAnalyticsDashboardData,
  type InfluencerOrderRecord,
  type KpiDelta,
  type PayoutRecord,
  type ProfileEventRow,
  type ServicePerformanceRow,
  type SocialSnapshotRecord,
  type VerifiedReviewRow,
} from '@/types/influencerAnalytics';

export const resolveAnalyticsDateRange = (
  preset: AnalyticsDatePreset,
  customFrom?: Date,
  customTo?: Date
): AnalyticsDateRange => {
  const now = new Date();
  const to = endOfDay(preset === 'custom' && customTo ? customTo : now);
  let from: Date;
  let label: string;

  switch (preset) {
    case 'today':
      from = startOfDay(now);
      label = 'Today';
      break;
    case 'last_7_days':
      from = startOfDay(subDays(now, 6));
      label = 'Last 7 Days';
      break;
    case 'last_30_days':
      from = startOfDay(subDays(now, 29));
      label = 'Last 30 Days';
      break;
    case 'last_3_months':
      from = startOfDay(subMonths(now, 3));
      label = 'Last 3 Months';
      break;
    case 'last_6_months':
      from = startOfDay(subMonths(now, 6));
      label = 'Last 6 Months';
      break;
    case 'this_year':
      from = startOfYear(now);
      label = 'This Year';
      break;
    case 'custom':
      from = startOfDay(customFrom || subDays(now, 29));
      label = `${format(from, 'dd MMM yyyy')} – ${format(to, 'dd MMM yyyy')}`;
      break;
    default:
      from = startOfDay(subDays(now, 29));
      label = 'Last 30 Days';
  }

  return { preset, from, to, label };
};

const getSessionKey = (): string => {
  if (typeof window === 'undefined') return 'server';
  const KEY = 'ic_analytics_session_key';
  let key = sessionStorage.getItem(KEY);
  if (!key) {
    key = crypto.randomUUID();
    sessionStorage.setItem(KEY, key);
  }
  return key;
};

export const trackInfluencerAnalyticsEvent = async (params: {
  domain: 'profile' | 'campaign' | 'brand_outreach';
  influencerId: string;
  eventType: string;
  eventSource?: string;
  relatedEntityId?: string | null;
  businessId?: string | null;
  allowBusinessIdentity?: boolean;
  metadata?: Record<string, any>;
}): Promise<void> => {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (!sessionData.session?.user) return;
    await (supabase as any).rpc('record_influencer_analytics_event', {
      p_domain: params.domain,
      p_influencer_id: params.influencerId,
      p_event_type: params.eventType,
      p_event_source: params.eventSource || 'direct_profile_link',
      p_related_entity_id: params.relatedEntityId || null,
      p_business_id: params.businessId || null,
      p_session_key: getSessionKey(),
      p_allow_business_identity: Boolean(params.allowBusinessIdentity),
      p_metadata: params.metadata || {},
    });
  } catch {
    // Non-blocking event tracker
  }
};

const safeSelect = async <T = any>(
  table: string,
  builder: (q: any) => any
): Promise<{ data: T[]; missing: boolean }> => {
  try {
    const query = builder((supabase as any).from(table));
    const { data, error } = await query;
    if (error) {
      if (isMissingSchemaError(error)) {
        return { data: [], missing: true };
      }
      return { data: [], missing: false };
    }
    return { data: (data || []) as T[], missing: false };
  } catch {
    return { data: [], missing: true };
  }
};

const buildKpiDelta = (
  value: number,
  previousValue: number,
  sparkline: { label: string; value: number }[]
): KpiDelta => {
  let changePercent: number | null = null;
  let trend: 'up' | 'down' | 'neutral' = 'neutral';

  if (previousValue > 0) {
    changePercent = Number((((value - previousValue) / previousValue) * 100).toFixed(1));
    trend = changePercent > 0 ? 'up' : changePercent < 0 ? 'down' : 'neutral';
  } else if (value > 0) {
    changePercent = 100;
    trend = 'up';
  }

  return { value, previousValue, changePercent, trend, sparkline };
};

const buildSparklineBuckets = <T>(
  items: T[],
  getDate: (item: T) => string,
  getValue: (item: T) => number,
  from: Date,
  to: Date,
  bucketsCount = 7
): { label: string; value: number }[] => {
  const startMs = from.getTime();
  const endMs = Math.max(startMs + 1, to.getTime());
  const step = (endMs - startMs) / bucketsCount;
  const buckets = Array.from({ length: bucketsCount }, (_, i) => ({
    label: format(new Date(startMs + i * step), 'dd MMM'),
    value: 0,
  }));

  for (const item of items) {
    const t = new Date(getDate(item)).getTime();
    if (t >= startMs && t <= endMs) {
      const idx = Math.min(bucketsCount - 1, Math.max(0, Math.floor((t - startMs) / step)));
      buckets[idx].value += getValue(item);
    }
  }
  return buckets;
};

const inWindow = (dateStr: string | null | undefined, from: Date, to: Date): boolean => {
  if (!dateStr) return false;
  const ms = new Date(dateStr).getTime();
  return ms >= from.getTime() && ms <= to.getTime();
};

const PENDING_ORDER_STATUSES: GranularOrderStatus[] = [
  'new',
  'awaiting_acceptance',
  'awaiting_payment',
  'in_progress',
  'awaiting_content_submission',
  'awaiting_business_approval',
];

const mapOrderRequestFallback = (row: any): InfluencerOrderRecord => {
  const amount = Number(row.price) || 0;
  const commission = Number((amount * 0.1).toFixed(2));
  const statusMap: Record<string, GranularOrderStatus> = {
    pending: 'awaiting_acceptance',
    approved: 'in_progress',
    completed: 'completed',
    paid: 'completed',
    rejected: 'rejected',
  };
  const status = statusMap[row.status || 'pending'] || 'new';
  return {
    id: row.id,
    order_code: `REQ-${String(row.id).slice(0, 8).toUpperCase()}`,
    influencer_id: row.influencer_id,
    business_id: row.business_id || null,
    business_name: row.business_profiles?.company_name || 'Business Client',
    business_category: row.business_profiles?.industry?.[0] || 'Other',
    campaign_id: null,
    service_id: row.service_id || null,
    service_name: row.service_type ? `${row.platform || ''} ${row.service_type}`.trim() : 'Service Order',
    service_type: row.service_type || 'other',
    platform: row.platform || 'instagram',
    deliverables: [],
    order_date: row.created_at || new Date().toISOString(),
    accepted_date: status !== 'awaiting_acceptance' && status !== 'rejected' ? row.updated_at : null,
    expected_delivery_date: row.delivery_date || null,
    actual_completion_date: status === 'completed' ? row.updated_at : null,
    order_amount: amount,
    platform_commission: commission,
    payment_processing_fee: 0,
    refund_adjustment: 0,
    net_earnings: Math.max(0, amount - commission),
    order_status: status,
    payment_status: row.status === 'paid' ? 'paid' : status === 'completed' ? 'paid' : 'pending',
    acquisition_channel: 'direct',
    custom_requirements: row.requirements || row.description || null,
    timeline: [],
    delivery_links: [],
    revision_requests: [],
    approval_info: {},
    cancellation_refund_details: {},
  };
};

export const fetchInfluencerAnalyticsDashboard = async (
  dateRange: AnalyticsDateRange
): Promise<InfluencerAnalyticsDashboardData> => {
  const { data: sessionData } = await supabase.auth.getSession();
  const userId = sessionData.session?.user?.id || null;

  const durationMs = Math.max(86_400_000, dateRange.to.getTime() - dateRange.from.getTime());
  const prevTo = new Date(dateRange.from.getTime() - 1);
  const prevFrom = new Date(prevTo.getTime() - durationMs);

  let schemaPendingMigration = false;

  // Query all real backend tables in parallel for the signed-in influencer only
  const [
    profileEventsRes,
    interactionsRes,
    campaignEventsRes,
    orderAnalyticsRes,
    orderRequestsRes,
    ledgerRes,
    payoutsRes,
    walletRes,
    walletSettingsRes,
    walletWithdrawalsRes,
    socialSnapshotsRes,
    socialAccountsRes,
    serviceAnalyticsRes,
    servicesRes,
    packagesRes,
    brandOutreachRes,
    savedBrandsRes,
    reviewsRes,
    campaignsRes,
    applicationsRes,
  ] = userId
    ? await Promise.all([
        safeSelect<ProfileEventRow>('influencer_profile_events', (q) =>
          q.select('*').eq('influencer_id', userId).gte('created_at', prevFrom.toISOString()).order('created_at', { ascending: false })
        ),
        safeSelect<any>('influencer_business_interactions', (q) =>
          q.select('*, business_profiles(id, company_name, logo_url, industry, location)').eq('influencer_id', userId).order('last_visit_at', { ascending: false })
        ),
        safeSelect<any>('influencer_campaign_events', (q) =>
          q.select('*').eq('influencer_id', userId).gte('created_at', prevFrom.toISOString()).order('created_at', { ascending: false })
        ),
        safeSelect<InfluencerOrderRecord>('influencer_order_analytics', (q) =>
          q.select('*').eq('influencer_id', userId).order('order_date', { ascending: false })
        ),
        safeSelect<any>('order_requests', (q) =>
          q.select('*, business_profiles(company_name, industry)').eq('influencer_id', userId).order('created_at', { ascending: false })
        ),
        safeSelect<EarningsLedgerRow>('influencer_earnings_ledger', (q) =>
          q.select('*').eq('influencer_id', userId).order('transaction_date', { ascending: false })
        ),
        safeSelect<PayoutRecord>('influencer_payouts', (q) =>
          q.select('*').eq('influencer_id', userId).order('requested_at', { ascending: false })
        ),
        safeSelect<any>('wallets', (q) => q.select('*').eq('user_id', userId).limit(1)),
        safeSelect<any>('wallet_settings', (q) => q.select('*').limit(1)),
        safeSelect<any>('wallet_withdrawals', (q) =>
          q.select('*').eq('user_id', userId).order('created_at', { ascending: false })
        ),
        safeSelect<SocialSnapshotRecord>('influencer_social_metrics_snapshots', (q) =>
          q.select('*').eq('influencer_id', userId).order('synced_at', { ascending: false })
        ),
        safeSelect<any>('social_accounts', (q) => q.select('*').eq('user_id', userId)),
        safeSelect<any>('influencer_service_analytics', (q) =>
          q.select('*').eq('influencer_id', userId).order('period_date', { ascending: false })
        ),
        safeSelect<any>('services', (q) => q.select('*').eq('influencer_id', userId)),
        safeSelect<any>('influencer_packages', (q) => q.select('*').eq('influencer_id', userId)),
        safeSelect<any>('influencer_brand_outreach_events', (q) =>
          q.select('*').eq('influencer_id', userId).order('created_at', { ascending: false })
        ),
        safeSelect<any>('saved_brands', (q) => q.select('*').eq('influencer_user_id', userId)),
        safeSelect<VerifiedReviewRow>('influencer_reviews', (q) =>
          q.select('*').eq('influencer_id', userId).eq('is_verified_completed', true).order('created_at', { ascending: false })
        ),
        safeSelect<any>('campaigns', (q) => q.select('*').eq('business_user_id', userId).order('created_at', { ascending: false })),
        safeSelect<any>('campaign_applications', (q) =>
          q.select('*').eq('influencer_user_id', userId).order('applied_at', { ascending: false })
        ),
      ])
    : Array.from({ length: 20 }, () => ({ data: [], missing: false }));

  if (
    profileEventsRes.missing ||
    orderAnalyticsRes.missing ||
    ledgerRes.missing ||
    payoutsRes.missing
  ) {
    schemaPendingMigration = true;
  }

  // Normalize orders (use dedicated influencer_order_analytics, falling back to real order_requests if empty)
  const allOrders: InfluencerOrderRecord[] =
    orderAnalyticsRes.data.length > 0
      ? orderAnalyticsRes.data.map((r: any) => ({
          ...r,
          order_amount: Number(r.order_amount) || 0,
          platform_commission: Number(r.platform_commission) || 0,
          payment_processing_fee: Number(r.payment_processing_fee) || 0,
          refund_adjustment: Number(r.refund_adjustment) || 0,
          net_earnings: Number(r.net_earnings) || 0,
          deliverables: Array.isArray(r.deliverables) ? r.deliverables : [],
          timeline: Array.isArray(r.timeline) ? r.timeline : [],
          delivery_links: Array.isArray(r.delivery_links) ? r.delivery_links : [],
          revision_requests: Array.isArray(r.revision_requests) ? r.revision_requests : [],
          approval_info: r.approval_info || {},
          cancellation_refund_details: r.cancellation_refund_details || {},
        }))
      : orderRequestsRes.data.map(mapOrderRequestFallback);

  // Split by current vs previous date range
  const curProfileEvents = profileEventsRes.data.filter((e) => inWindow(e.created_at, dateRange.from, dateRange.to));
  const prevProfileEvents = profileEventsRes.data.filter((e) => inWindow(e.created_at, prevFrom, prevTo));

  const curOrders = allOrders.filter((o) => inWindow(o.order_date, dateRange.from, dateRange.to));
  const prevOrders = allOrders.filter((o) => inWindow(o.order_date, prevFrom, prevTo));

  const curCompletedOrders = curOrders.filter((o) => o.order_status === 'completed');
  const prevCompletedOrders = prevOrders.filter((o) => o.order_status === 'completed');
  const curPendingOrders = curOrders.filter((o) => PENDING_ORDER_STATUSES.includes(o.order_status));
  const prevPendingOrders = prevOrders.filter((o) => PENDING_ORDER_STATUSES.includes(o.order_status));

  const curCampaignEvents = campaignEventsRes.data.filter((e) => inWindow(e.created_at, dateRange.from, dateRange.to));
  const prevCampaignEvents = campaignEventsRes.data.filter((e) => inWindow(e.created_at, prevFrom, prevTo));

  // ============================================================================
  // SECTION 1: OVERVIEW KPIs
  // ============================================================================
  const curViews = curProfileEvents.filter((e) => e.event_type === 'profile_view');
  const prevViews = prevProfileEvents.filter((e) => e.event_type === 'profile_view');

  const curUniqueBiz = new Set(curProfileEvents.filter((e) => e.business_id).map((e) => e.business_id)).size;
  const prevUniqueBiz = new Set(prevProfileEvents.filter((e) => e.business_id).map((e) => e.business_id)).size;

  const interestTypes = new Set(['profile_saved', 'contact_clicked', 'enquiry_sent', 'invitation_sent']);
  const curInterestedBiz = new Set(
    curProfileEvents.filter((e) => e.business_id && interestTypes.has(e.event_type)).map((e) => e.business_id)
  ).size;
  const prevInterestedBiz = new Set(
    prevProfileEvents.filter((e) => e.business_id && interestTypes.has(e.event_type)).map((e) => e.business_id)
  ).size;

  const curCampApps = curCampaignEvents.filter((e) => e.event_type === 'campaign_application_received');
  const prevCampApps = prevCampaignEvents.filter((e) => e.event_type === 'campaign_application_received');

  const curGrossCompleted = curCompletedOrders.reduce((s, o) => s + o.order_amount, 0);
  const prevGrossCompleted = prevCompletedOrders.reduce((s, o) => s + o.order_amount, 0);

  const curNetCompleted = curCompletedOrders.reduce((s, o) => s + o.net_earnings, 0);
  const prevNetCompleted = prevCompletedOrders.reduce((s, o) => s + o.net_earnings, 0);

  const curAov = curCompletedOrders.length > 0 ? curGrossCompleted / curCompletedOrders.length : 0;
  const prevAov = prevCompletedOrders.length > 0 ? prevGrossCompleted / prevCompletedOrders.length : 0;

  const overview = {
    totalProfileViews: buildKpiDelta(
      curViews.length,
      prevViews.length,
      buildSparklineBuckets(curViews, (e) => e.created_at, () => 1, dateRange.from, dateRange.to)
    ),
    uniqueBusinessVisitors: buildKpiDelta(
      curUniqueBiz,
      prevUniqueBiz,
      buildSparklineBuckets(
        curProfileEvents.filter((e) => e.business_id),
        (e) => e.created_at,
        () => 1,
        dateRange.from,
        dateRange.to
      )
    ),
    interestedBusinesses: buildKpiDelta(
      curInterestedBiz,
      prevInterestedBiz,
      buildSparklineBuckets(
        curProfileEvents.filter((e) => interestTypes.has(e.event_type)),
        (e) => e.created_at,
        () => 1,
        dateRange.from,
        dateRange.to
      )
    ),
    campaignApplicationsReceived: buildKpiDelta(
      curCampApps.length,
      prevCampApps.length,
      buildSparklineBuckets(curCampApps, (e) => e.created_at, () => 1, dateRange.from, dateRange.to)
    ),
    totalOrders: buildKpiDelta(
      curOrders.length,
      prevOrders.length,
      buildSparklineBuckets(curOrders, (o) => o.order_date, () => 1, dateRange.from, dateRange.to)
    ),
    completedOrders: buildKpiDelta(
      curCompletedOrders.length,
      prevCompletedOrders.length,
      buildSparklineBuckets(curCompletedOrders, (o) => o.order_date, () => 1, dateRange.from, dateRange.to)
    ),
    pendingOrders: buildKpiDelta(
      curPendingOrders.length,
      prevPendingOrders.length,
      buildSparklineBuckets(curPendingOrders, (o) => o.order_date, () => 1, dateRange.from, dateRange.to)
    ),
    totalEarnings: buildKpiDelta(
      curGrossCompleted,
      prevGrossCompleted,
      buildSparklineBuckets(curCompletedOrders, (o) => o.order_date, (o) => o.order_amount, dateRange.from, dateRange.to)
    ),
    netEarnings: buildKpiDelta(
      curNetCompleted,
      prevNetCompleted,
      buildSparklineBuckets(curCompletedOrders, (o) => o.order_date, (o) => o.net_earnings, dateRange.from, dateRange.to)
    ),
    averageOrderValue: buildKpiDelta(
      curAov,
      prevAov,
      buildSparklineBuckets(curCompletedOrders, (o) => o.order_date, (o) => o.order_amount, dateRange.from, dateRange.to)
    ),
  };

  // ============================================================================
  // SECTION 2: PROFILE VISIBILITY & BUSINESS INTEREST
  // ============================================================================
  const sourceCounts: Record<string, number> = {};
  for (const ev of curViews) {
    const src = ev.event_source || 'other';
    sourceCounts[src] = (sourceCounts[src] || 0) + 1;
  }
  const totalViewsForPct = Math.max(1, curViews.length);
  const discoverySources = Object.entries(sourceCounts)
    .map(([source, count]) => ({
      source,
      label: DISCOVERY_SOURCE_LABELS[source] || source,
      count,
      percentage: Number(((count / totalViewsForPct) * 100).toFixed(1)),
    }))
    .sort((a, b) => b.count - a.count);

  const rangeInteractions = interactionsRes.data.filter((row: any) =>
    inWindow(row.last_visit_at, dateRange.from, dateRange.to)
  );

  // Privacy enforcement: only show identifiable business details when privacy_consent_granted === true
  const visitors: BusinessVisitorRow[] = [];
  let anonVisits = 0;
  let anonUnique = 0;
  for (const row of rangeInteractions) {
    if (row.privacy_consent_granted && row.business_profiles) {
      visitors.push({
        id: row.id,
        business_id: row.business_id,
        business_name: row.business_profiles.company_name || 'Verified Business',
        business_logo: row.business_profiles.logo_url || null,
        industry: row.business_profiles.industry?.[0] || 'Other',
        location: row.business_profiles.location || 'Not specified',
        first_visit_at: row.first_visit_at,
        last_visit_at: row.last_visit_at,
        total_visits: Number(row.total_visits) || 1,
        actions_taken: Array.isArray(row.actions_taken) ? row.actions_taken : ['Viewed Profile'],
        interest_status: row.interest_status || 'viewed_profile',
        is_anonymized: false,
      });
    } else {
      anonVisits += Number(row.total_visits) || 1;
      anonUnique += 1;
    }
  }
  // Include unattributed anonymous profile views
  const unattributedViews = curViews.filter((e) => !e.business_id).length;
  anonVisits += unattributedViews;

  const repeatVisitors = rangeInteractions.filter((r: any) => (Number(r.total_visits) || 0) > 1).length;

  const profile = {
    totalViews: curViews.length,
    uniqueBusinessVisitors: curUniqueBiz,
    repeatBusinessVisitors: repeatVisitors,
    savedProfileCount: curProfileEvents.filter((e) => e.event_type === 'profile_saved').length,
    sharedProfileCount: curProfileEvents.filter((e) => e.event_type === 'profile_shared').length,
    contactClicks: curProfileEvents.filter((e) => e.event_type === 'contact_clicked').length,
    viewServicesClicks: curProfileEvents.filter((e) => e.event_type === 'service_viewed').length,
    viewCampaignsClicks: curProfileEvents.filter((e) => e.event_type === 'campaign_viewed').length,
    websiteSocialClicks: curProfileEvents.filter((e) =>
      ['social_link_clicked', 'website_clicked'].includes(e.event_type)
    ).length,
    directEnquiries: curProfileEvents.filter((e) => e.event_type === 'enquiry_sent').length,
    businessInvitations: curProfileEvents.filter((e) => e.event_type === 'invitation_sent').length,
    events: curProfileEvents,
    discoverySources,
    visitors,
    anonymousSummary: { visits: anonVisits, uniqueSessions: anonUnique + unattributedViews },
  };

  // ============================================================================
  // SECTION 3: ORDER ANALYTICS
  // ============================================================================
  const countsByStatus: Record<GranularOrderStatus, number> = {
    new: 0,
    awaiting_acceptance: 0,
    awaiting_payment: 0,
    in_progress: 0,
    awaiting_content_submission: 0,
    awaiting_business_approval: 0,
    completed: 0,
    cancelled: 0,
    rejected: 0,
    refunded: 0,
    disputed: 0,
  };
  for (const o of curOrders) {
    if (countsByStatus[o.order_status] !== undefined) {
      countsByStatus[o.order_status] += 1;
    }
  }

  const monthTrendMap: Record<string, { month: string; sortKey: string; received: number; accepted: number; completed: number; cancelled: number }> = {};
  for (const o of curOrders) {
    const dt = new Date(o.order_date);
    const sortKey = format(dt, 'yyyy-MM');
    const month = format(dt, 'MMM yyyy');
    if (!monthTrendMap[sortKey]) {
      monthTrendMap[sortKey] = { month, sortKey, received: 0, accepted: 0, completed: 0, cancelled: 0 };
    }
    monthTrendMap[sortKey].received += 1;
    if (o.accepted_date || ['in_progress', 'awaiting_content_submission', 'awaiting_business_approval', 'completed'].includes(o.order_status)) {
      monthTrendMap[sortKey].accepted += 1;
    }
    if (o.order_status === 'completed') monthTrendMap[sortKey].completed += 1;
    if (['cancelled', 'refunded'].includes(o.order_status)) monthTrendMap[sortKey].cancelled += 1;
  }
  const monthlyTrends = Object.values(monthTrendMap)
    .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
    .map(({ sortKey: _s, ...rest }) => rest);

  // ============================================================================
  // SECTION 4: EARNINGS & REVENUE ANALYTICS (Never counts cancelled/refunded as completed)
  // ============================================================================
  const wallet = walletRes.data[0] || null;
  const walletSettings = walletSettingsRes.data[0] || null;

  const grossOrderValue = curOrders
    .filter((o) => !['cancelled', 'rejected', 'refunded'].includes(o.order_status))
    .reduce((s, o) => s + o.order_amount, 0);
  const totalCompletedEarnings = curCompletedOrders.reduce((s, o) => s + o.order_amount, 0);
  const platformCommission = curCompletedOrders.reduce((s, o) => s + o.platform_commission, 0);
  const paymentProcessingFees = curCompletedOrders.reduce((s, o) => s + o.payment_processing_fee, 0);
  const refundsAndAdjustments = curOrders.reduce(
    (s, o) => s + o.refund_adjustment + (o.order_status === 'refunded' ? o.order_amount : 0),
    0
  );
  const netEarningsTotal = curCompletedOrders.reduce((s, o) => s + o.net_earnings, 0);
  const pendingEarnings = curPendingOrders.reduce((s, o) => s + o.net_earnings, 0);

  const curPayouts = payoutsRes.data.filter((p) => inWindow(p.requested_at, dateRange.from, dateRange.to));
  const withdrawnFromPayouts = curPayouts
    .filter((p) => p.payout_status === 'paid')
    .reduce((s, p) => s + (Number(p.net_payout) || 0), 0);
  const upcomingPayouts = curPayouts
    .filter((p) => ['pending', 'processing'].includes(p.payout_status))
    .reduce((s, p) => s + (Number(p.net_payout) || 0), 0);

  const availableBalance = Number(wallet?.current_balance) || Math.max(0, netEarningsTotal - withdrawnFromPayouts - upcomingPayouts);
  const withdrawnAmount = Number(wallet?.total_withdrawn) || withdrawnFromPayouts;

  // Revenue by Platform (completed orders only)
  const platformAgg: Record<string, { orders: number; gross: number; net: number }> = {};
  const serviceTypeAgg: Record<string, { orders: number; gross: number; net: number }> = {};
  const bizCategoryAgg: Record<string, { orders: number; net: number }> = {};
  const topBizAgg: Record<string, { orders: number; totalValue: number; completedEarnings: number; lastDate: string }> = {};

  for (const o of curCompletedOrders) {
    const plat = (o.platform || 'other').toLowerCase();
    platformAgg[plat] = platformAgg[plat] || { orders: 0, gross: 0, net: 0 };
    platformAgg[plat].orders += 1;
    platformAgg[plat].gross += o.order_amount;
    platformAgg[plat].net += o.net_earnings;

    const svc = o.service_name || o.service_type || 'Other Services';
    serviceTypeAgg[svc] = serviceTypeAgg[svc] || { orders: 0, gross: 0, net: 0 };
    serviceTypeAgg[svc].orders += 1;
    serviceTypeAgg[svc].gross += o.order_amount;
    serviceTypeAgg[svc].net += o.net_earnings;

    const cat = o.business_category || 'Other';
    bizCategoryAgg[cat] = bizCategoryAgg[cat] || { orders: 0, net: 0 };
    bizCategoryAgg[cat].orders += 1;
    bizCategoryAgg[cat].net += o.net_earnings;

    const bn = o.business_name || 'Business Client';
    topBizAgg[bn] = topBizAgg[bn] || { orders: 0, totalValue: 0, completedEarnings: 0, lastDate: o.order_date };
    topBizAgg[bn].orders += 1;
    topBizAgg[bn].totalValue += o.order_amount;
    topBizAgg[bn].completedEarnings += o.net_earnings;
    if (new Date(o.order_date).getTime() > new Date(topBizAgg[bn].lastDate).getTime()) {
      topBizAgg[bn].lastDate = o.order_date;
    }
  }

  const byPlatform = Object.entries(platformAgg)
    .map(([platform, d]) => ({
      platform,
      ...d,
      percentage: netEarningsTotal > 0 ? Number(((d.net / netEarningsTotal) * 100).toFixed(1)) : 0,
    }))
    .sort((a, b) => b.net - a.net);

  const byServiceType = Object.entries(serviceTypeAgg)
    .map(([serviceType, d]) => ({ serviceType, ...d }))
    .sort((a, b) => b.net - a.net);

  const topFiveServices = byServiceType.slice(0, 5).map(({ serviceType, orders, net }) => ({
    serviceType,
    orders,
    net,
  }));

  const byBusinessCategory = Object.entries(bizCategoryAgg)
    .map(([category, d]) => ({ category, ...d }))
    .sort((a, b) => b.net - a.net);

  const topBusinesses = Object.entries(topBizAgg)
    .map(([businessName, d]) => ({ businessName, ...d }))
    .sort((a, b) => b.completedEarnings - a.completedEarnings)
    .slice(0, 10);

  // ============================================================================
  // SECTION 5: CAMPAIGN PERFORMANCE ANALYTICS
  // ============================================================================
  const referencedCampaignIds = Array.from(
    new Set(
      [
        ...curCampaignEvents.map((e: any) => e.campaign_id),
        ...curOrders.map((o) => o.campaign_id),
      ].filter(Boolean) as string[]
    )
  );
  const ownedIds = new Set(campaignsRes.data.map((c: any) => c.id));
  const missingCampIds = referencedCampaignIds.filter((cid) => !ownedIds.has(cid));
  let extraCampaigns: any[] = [];
  if (missingCampIds.length > 0) {
    const extraRes = await safeSelect<any>('campaigns', (q) =>
      q.select('*').in('id', missingCampIds)
    );
    extraCampaigns = extraRes.data;
  }
  const ownCampaigns = [...campaignsRes.data, ...extraCampaigns];
  const nowMs = Date.now();
  const campRows: CampaignPerformanceRow[] = ownCampaigns.map((c: any) => {
    const evs = curCampaignEvents.filter((e: any) => e.campaign_id === c.id);
    const impressions = evs.filter((e: any) => e.event_type === 'campaign_impression').length;
    const views = evs.filter((e: any) => e.event_type === 'campaign_detail_view').length;
    const uniqueVisitors = new Set(evs.filter((e: any) => e.business_id).map((e: any) => e.business_id)).size;
    const appsReceived = evs.filter((e: any) => e.event_type === 'campaign_application_received').length;
    const appsAccepted = evs.filter((e: any) => e.event_type === 'campaign_application_accepted').length;
    const appsRejected = evs.filter((e: any) => e.event_type === 'campaign_application_rejected').length;
    const campOrders = curOrders.filter((o) => o.campaign_id === c.id);
    const campCompleted = campOrders.filter((o) => o.order_status === 'completed');
    const revenue = campCompleted.reduce((s, o) => s + o.net_earnings, 0);

    const dailyMap: Record<string, number> = {};
    for (const ev of evs.filter((e: any) => e.event_type === 'campaign_detail_view')) {
      const day = format(new Date(ev.created_at), 'dd MMM');
      dailyMap[day] = (dailyMap[day] || 0) + 1;
    }

    return {
      id: c.id,
      campaign_code: c.campaign_code || String(c.id).slice(0, 8).toUpperCase(),
      title: c.title,
      publication_date: c.approved_at || c.created_at,
      status:
        c.campaign_status === 'active' && c.application_deadline && new Date(c.application_deadline).getTime() < nowMs
          ? 'expired'
          : c.campaign_status,
      impressions,
      views,
      unique_visitors: uniqueVisitors,
      businesses_interested: uniqueVisitors,
      applications_received: appsReceived,
      applications_accepted: appsAccepted,
      applications_rejected: appsRejected,
      orders_generated: campOrders.length,
      completed_orders: campCompleted.length,
      revenue_generated: revenue,
      conversion_rate: views > 0 ? Number(((campCompleted.length / views) * 100).toFixed(1)) : 0,
      daily_views: Object.entries(dailyMap).map(([date, v]) => ({ date, views: v })),
      popular_services: Array.from(new Set(campOrders.map((o) => o.service_name))).slice(0, 4),
    };
  });

  const totCampImpressions = campRows.reduce((s, c) => s + c.impressions, 0);
  const totCampViews = campRows.reduce((s, c) => s + c.views, 0);
  const totCampApps = campRows.reduce((s, c) => s + c.applications_received, 0);
  const totCampAccepted = campRows.reduce((s, c) => s + c.applications_accepted, 0);
  const totCampOrders = campRows.reduce((s, c) => s + c.orders_generated, 0);
  const totCampCompleted = campRows.reduce((s, c) => s + c.completed_orders, 0);

  const makeFunnel = (stages: Array<{ stage: string; count: number }>) =>
    stages.map((st, idx) => ({
      ...st,
      rateFromPrev:
        idx === 0
          ? null
          : stages[idx - 1].count > 0
            ? Number(((st.count / stages[idx - 1].count) * 100).toFixed(1))
            : 0,
    }));

  const campaignsSection = {
    totalPublished: ownCampaigns.filter((c: any) => c.approval_status === 'approved' || c.campaign_status === 'active').length,
    active: campRows.filter((c) => c.status === 'active').length,
    paused: campRows.filter((c) => c.status === 'paused').length,
    expired: campRows.filter((c) => c.status === 'expired').length,
    totalViews: totCampViews,
    uniqueVisitors: campRows.reduce((s, c) => s + c.unique_visitors, 0),
    businessesInterested: campRows.reduce((s, c) => s + c.businesses_interested, 0),
    applicationsReceived: totCampApps,
    applicationsAccepted: totCampAccepted,
    applicationsRejected: campRows.reduce((s, c) => s + c.applications_rejected, 0),
    ordersGenerated: totCampOrders,
    revenueGenerated: campRows.reduce((s, c) => s + c.revenue_generated, 0),
    funnel: makeFunnel([
      { stage: 'Campaign Impressions', count: totCampImpressions },
      { stage: 'Campaign Detail Views', count: totCampViews },
      { stage: 'Business Applications', count: totCampApps },
      { stage: 'Accepted Applications', count: totCampAccepted },
      { stage: 'Orders Generated', count: totCampOrders },
      { stage: 'Completed Collaborations', count: totCampCompleted },
    ]),
    rows: campRows,
  };

  // ============================================================================
  // SECTION 6: BRAND MARKETPLACE OUTREACH ANALYTICS
  // ============================================================================
  const curOutreach = brandOutreachRes.data.filter((e: any) => inWindow(e.created_at, dateRange.from, dateRange.to));
  const brandViews = curOutreach.filter((e: any) => e.event_type === 'brand_profile_view');
  const uniqueBrandsVisited = new Set(brandViews.map((e: any) => e.brand_id || e.brand_name)).size;
  const brandsFollowed =
    savedBrandsRes.data.filter((s: any) => s.is_following).length ||
    curOutreach.filter((e: any) => e.event_type === 'brand_followed').length;
  const brandsSaved =
    savedBrandsRes.data.filter((s: any) => s.is_saved).length ||
    curOutreach.filter((e: any) => e.event_type === 'brand_saved').length;

  const proposalRows = curOutreach.filter((e: any) =>
    [
      'collaboration_proposal_sent',
      'collaboration_proposal_viewed',
      'collaboration_proposal_accepted',
      'collaboration_proposal_rejected',
    ].includes(e.event_type)
  );
  const proposalsSent = proposalRows.length;
  const proposalsViewed = proposalRows.filter((p: any) => p.proposal_status === 'viewed' || p.event_type === 'collaboration_proposal_viewed').length;
  const proposalsAccepted = proposalRows.filter((p: any) => p.proposal_status === 'accepted' || p.event_type === 'collaboration_proposal_accepted').length;
  const proposalsRejected = proposalRows.filter((p: any) => p.proposal_status === 'rejected' || p.event_type === 'collaboration_proposal_rejected').length;
  const proposalsPending = Math.max(0, proposalsSent - proposalsAccepted - proposalsRejected);

  const outreachOrders = curOrders.filter((o) => o.acquisition_channel === 'brand_outreach');
  const outreachCompleted = outreachOrders.filter((o) => o.order_status === 'completed');
  const outreachRevenue = outreachCompleted.reduce((s, o) => s + o.net_earnings, 0);

  const brandOutreachHistory: BrandOutreachRow[] = proposalRows.map((p: any) => ({
    id: p.id,
    brand_id: p.brand_id || null,
    brand_name: p.brand_name || 'Brand Partner',
    brand_industry: p.brand_industry || 'Other',
    brand_location: p.brand_location || 'Not specified',
    event_type: p.event_type,
    date_contacted: p.created_at,
    proposal_service_offered: p.proposal_service_offered || 'Collaboration Proposal',
    proposed_price: Number(p.proposed_price) || 0,
    proposal_status: p.proposal_status || 'pending',
    final_order_value: Number(p.final_order_value) || 0,
    earnings: Number(p.earnings) || 0,
  }));

  const brandOutreach = {
    totalBrandsViewed: brandViews.length,
    uniqueBrandsVisited,
    brandsFollowed,
    brandsSaved,
    proposalsSent,
    proposalsViewed,
    proposalsAccepted,
    proposalsRejected,
    proposalsPending,
    ordersGenerated: outreachOrders.length,
    revenueGenerated: outreachRevenue,
    funnel: makeFunnel([
      { stage: 'Brands Discovered', count: Math.max(brandViews.length, uniqueBrandsVisited) },
      { stage: 'Brand Profiles Viewed', count: brandViews.length },
      { stage: 'Collaboration Proposals Sent', count: proposalsSent },
      { stage: 'Proposals Accepted', count: proposalsAccepted },
      { stage: 'Orders Created', count: outreachOrders.length },
      { stage: 'Orders Completed', count: outreachCompleted.length },
    ]),
    history: brandOutreachHistory,
  };

  // ============================================================================
  // SECTION 7: AUDIENCE & SOCIAL MEDIA ANALYTICS (No fabricated numbers!)
  // ============================================================================
  // Latest snapshot per platform/account
  const latestByAccount = new Map<string, SocialSnapshotRecord>();
  for (const snap of socialSnapshotsRes.data) {
    const key = snap.social_account_id || `${snap.platform}:${snap.account_name}`;
    if (!latestByAccount.has(key)) {
      latestByAccount.set(key, {
        ...snap,
        followers_count: Number(snap.followers_count) || 0,
        follower_growth: Number(snap.follower_growth) || 0,
        engagement_rate: snap.engagement_rate != null ? Number(snap.engagement_rate) : null,
        avg_likes: snap.avg_likes != null ? Number(snap.avg_likes) : null,
        avg_comments: snap.avg_comments != null ? Number(snap.avg_comments) : null,
        avg_views: snap.avg_views != null ? Number(snap.avg_views) : null,
        avg_reach: snap.avg_reach != null ? Number(snap.avg_reach) : null,
        video_completion_rate: snap.video_completion_rate != null ? Number(snap.video_completion_rate) : null,
        audience_gender: snap.audience_gender || {},
        audience_age_groups: snap.audience_age_groups || {},
        top_countries: Array.isArray(snap.top_countries) ? snap.top_countries : [],
        top_cities: Array.isArray(snap.top_cities) ? snap.top_cities : [],
        audience_interests: Array.isArray(snap.audience_interests) ? snap.audience_interests : [],
      });
    }
  }
  // Also include connected social_accounts that do not have a snapshot yet (with 0/null clearly marked)
  for (const acc of socialAccountsRes.data) {
    if (!latestByAccount.has(acc.id)) {
      latestByAccount.set(acc.id, {
        id: acc.id,
        social_account_id: acc.id,
        platform: acc.platform,
        account_name: acc.username,
        data_source: acc.is_connected ? 'api' : 'manual',
        followers_count: Number(acc.metadata?.followers_count) || 0,
        follower_growth: Number(acc.metadata?.follower_growth) || 0,
        engagement_rate: acc.metadata?.engagement_rate != null ? Number(acc.metadata.engagement_rate) : null,
        avg_likes: acc.metadata?.avg_likes != null ? Number(acc.metadata.avg_likes) : null,
        avg_comments: acc.metadata?.avg_comments != null ? Number(acc.metadata.avg_comments) : null,
        avg_views: acc.metadata?.avg_views != null ? Number(acc.metadata.avg_views) : null,
        avg_reach: acc.metadata?.avg_reach != null ? Number(acc.metadata.avg_reach) : null,
        video_completion_rate: null,
        audience_gender: {},
        audience_age_groups: {},
        top_countries: [],
        top_cities: [],
        audience_interests: [],
        synced_at: acc.updated_at || acc.created_at || new Date().toISOString(),
      });
    }
  }

  const accounts = Array.from(latestByAccount.values());
  const primarySnap = accounts.find((a) => Object.keys(a.audience_gender).length > 0) || accounts[0] || null;
  const audience = {
    totalFollowers: accounts.reduce((s, a) => s + a.followers_count, 0),
    totalFollowerGrowth: accounts.reduce((s, a) => s + a.follower_growth, 0),
    accounts,
    genderDistribution: primarySnap
      ? Object.entries(primarySnap.audience_gender).map(([label, value]) => ({ label, value: Number(value) || 0 }))
      : [],
    ageGroups: primarySnap
      ? Object.entries(primarySnap.audience_age_groups).map(([label, value]) => ({ label, value: Number(value) || 0 }))
      : [],
    topCountries: primarySnap?.top_countries || [],
    topCities: primarySnap?.top_cities || [],
    interests: primarySnap?.audience_interests || [],
  };

  // ============================================================================
  // SECTION 8: CONVERSION & BUSINESS ACQUISITION ANALYTICS
  // ============================================================================
  const totalInteractions = profile.savedProfileCount + profile.contactClicks + profile.viewServicesClicks + profile.viewCampaignsClicks + profile.directEnquiries;
  const totalEnquiries = profile.contactClicks + profile.directEnquiries + profile.businessInvitations;
  const confirmedOrdersCount = curOrders.filter((o) => !['cancelled', 'rejected'].includes(o.order_status)).length;

  const uniqueOrderingBiz = new Map<string, number>();
  for (const o of allOrders) {
    const key = o.business_id || o.business_name;
    uniqueOrderingBiz.set(key, (uniqueOrderingBiz.get(key) || 0) + 1);
  }
  const repeatBizCount = Array.from(uniqueOrderingBiz.values()).filter((cnt) => cnt > 1).length;
  const repeatBusinessRate =
    uniqueOrderingBiz.size > 0 ? Number(((repeatBizCount / uniqueOrderingBiz.size) * 100).toFixed(1)) : 0;

  const acceptDurationsHrs = curOrders
    .filter((o) => o.accepted_date)
    .map((o) => (new Date(o.accepted_date!).getTime() - new Date(o.order_date).getTime()) / 3_600_000)
    .filter((h) => h >= 0);
  const deliveryDurationsDays = curCompletedOrders
    .filter((o) => o.actual_completion_date)
    .map((o) => (new Date(o.actual_completion_date!).getTime() - new Date(o.accepted_date || o.order_date).getTime()) / 86_400_000)
    .filter((d) => d >= 0);

  const profileViewsToContactRate =
    profile.totalViews > 0 ? Number(((totalEnquiries / profile.totalViews) * 100).toFixed(1)) : 0;
  const profileViewsToOrderRate =
    profile.totalViews > 0 ? Number(((confirmedOrdersCount / profile.totalViews) * 100).toFixed(1)) : 0;
  const campaignViewsToApplicationRate =
    totCampViews > 0 ? Number(((totCampApps / totCampViews) * 100).toFixed(1)) : 0;
  const applicationAcceptanceRate =
    totCampApps > 0 ? Number(((totCampAccepted / totCampApps) * 100).toFixed(1)) : 0;
  const proposalAcceptanceRate =
    proposalsSent > 0 ? Number(((proposalsAccepted / proposalsSent) * 100).toFixed(1)) : 0;
  const orderCompletionRate =
    curOrders.length > 0 ? Number(((curCompletedOrders.length / curOrders.length) * 100).toFixed(1)) : 0;
  const cancellationRate =
    curOrders.length > 0
      ? Number((((countsByStatus.cancelled + countsByStatus.refunded) / curOrders.length) * 100).toFixed(1))
      : 0;
  const disputeRate =
    curOrders.length > 0 ? Number(((countsByStatus.disputed / curOrders.length) * 100).toFixed(1)) : 0;

  const improvementAreas: string[] = [];
  if (profile.totalViews >= 10 && profileViewsToContactRate < 5) {
    improvementAreas.push('Profile views to enquiry rate is below 5% — consider refreshing your bio, portfolio links, and service pricing.');
  }
  if (totCampViews >= 10 && campaignViewsToApplicationRate < 10) {
    improvementAreas.push('Campaign detail views are not converting into applications — clarify deliverables and package pricing.');
  }
  if (cancellationRate > 15) {
    improvementAreas.push(`Order cancellation/refund rate is ${cancellationRate}% — align timelines and deliverables upfront.`);
  }

  const conversion = {
    profileViewsToContactRate,
    profileViewsToOrderRate,
    campaignViewsToApplicationRate,
    applicationAcceptanceRate,
    proposalAcceptanceRate,
    orderCompletionRate,
    repeatBusinessRate,
    businessRetentionRate: repeatBusinessRate,
    avgHoursToAcceptOrder:
      acceptDurationsHrs.length > 0
        ? Number((acceptDurationsHrs.reduce((a, b) => a + b, 0) / acceptDurationsHrs.length).toFixed(1))
        : null,
    avgDaysToDeliverOrder:
      deliveryDurationsDays.length > 0
        ? Number((deliveryDurationsDays.reduce((a, b) => a + b, 0) / deliveryDurationsDays.length).toFixed(1))
        : null,
    cancellationRate,
    disputeRate,
    funnel: makeFunnel([
      { stage: 'Profile Views', count: profile.totalViews },
      { stage: 'Business Interactions', count: totalInteractions },
      { stage: 'Enquiries', count: totalEnquiries },
      { stage: 'Confirmed Orders', count: confirmedOrdersCount },
      { stage: 'Completed Orders', count: curCompletedOrders.length },
    ]),
    improvementAreas,
  };

  // ============================================================================
  // SECTION 9: SERVICE & PACKAGE PERFORMANCE
  // ============================================================================
  const serviceRowsMap = new Map<string, ServicePerformanceRow>();
  for (const s of servicesRes.data) {
    serviceRowsMap.set(s.id, {
      id: s.id,
      service_name: s.title,
      platform: s.platform,
      is_package: false,
      is_custom_package: false,
      price: Number(s.price) || 0,
      views: 0,
      enquiries: 0,
      orders: 0,
      completed_orders: 0,
      revenue: 0,
      conversion_rate: 0,
    });
  }
  for (const p of packagesRes.data) {
    serviceRowsMap.set(p.id, {
      id: p.id,
      service_name: p.name,
      platform: Array.isArray(p.platforms) ? p.platforms.join(', ') : 'multi',
      is_package: true,
      is_custom_package: false,
      price: Number(p.price) || 0,
      views: 0,
      enquiries: 0,
      orders: 0,
      completed_orders: 0,
      revenue: 0,
      conversion_rate: 0,
    });
  }

  for (const sa of serviceAnalyticsRes.data.filter((r: any) => inWindow(r.period_date, dateRange.from, dateRange.to))) {
    const key = sa.service_id || sa.package_id || sa.id;
    const existing = serviceRowsMap.get(key) || {
      id: key,
      service_name: sa.service_name,
      platform: sa.platform,
      is_package: Boolean(sa.is_package),
      is_custom_package: Boolean(sa.is_custom_package),
      price: Number(sa.price) || 0,
      views: 0,
      enquiries: 0,
      orders: 0,
      completed_orders: 0,
      revenue: 0,
      conversion_rate: 0,
    };
    existing.views += Number(sa.views_count) || 0;
    existing.enquiries += Number(sa.enquiries_count) || 0;
    existing.orders += Number(sa.orders_count) || 0;
    existing.completed_orders += Number(sa.completed_orders_count) || 0;
    existing.revenue += Number(sa.revenue) || 0;
    serviceRowsMap.set(key, existing);
  }

  // Also merge real order counts by service_id
  for (const o of curOrders) {
    if (o.service_id && serviceRowsMap.has(o.service_id)) {
      const row = serviceRowsMap.get(o.service_id)!;
      if (row.orders === 0) {
        row.orders += 1;
        if (o.order_status === 'completed') {
          row.completed_orders += 1;
          row.revenue += o.net_earnings;
        }
      }
    }
  }

  const serviceRows = Array.from(serviceRowsMap.values()).map((r) => ({
    ...r,
    conversion_rate: r.views > 0 ? Number(((r.orders / r.views) * 100).toFixed(1)) : 0,
  }));

  const onlyServices = serviceRows.filter((r) => !r.is_package);
  const onlyPackages = serviceRows.filter((r) => r.is_package);
  const customPackages = serviceRows.filter((r) => r.is_custom_package);

  const servicesSection = {
    totalListed: serviceRows.length,
    mostViewed: [...serviceRows].sort((a, b) => b.views - a.views)[0] || null,
    mostPurchased: [...serviceRows].sort((a, b) => b.orders - a.orders)[0] || null,
    highestRevenue: [...serviceRows].sort((a, b) => b.revenue - a.revenue)[0] || null,
    bestConvertingPackage: [...onlyPackages].sort((a, b) => b.conversion_rate - a.conversion_rate)[0] || null,
    avgServicePrice:
      onlyServices.length > 0 ? onlyServices.reduce((s, r) => s + r.price, 0) / onlyServices.length : 0,
    avgPackageValue:
      onlyPackages.length > 0 ? onlyPackages.reduce((s, r) => s + r.price, 0) / onlyPackages.length : 0,
    customPackageRequests: customPackages.reduce((s, r) => s + r.enquiries, 0),
    customPackageAcceptanceRate:
      customPackages.reduce((s, r) => s + r.enquiries, 0) > 0
        ? Number(
            (
              (customPackages.reduce((s, r) => s + r.orders, 0) /
                customPackages.reduce((s, r) => s + r.enquiries, 0)) *
              100
            ).toFixed(1)
          )
        : 0,
    rows: serviceRows,
  };

  // ============================================================================
  // SECTION 10: REVIEWS & REPUTATION ANALYTICS (Verified completed only)
  // ============================================================================
  const curReviews = reviewsRes.data.filter((r) => inWindow(r.created_at, dateRange.from, dateRange.to));
  const starCounts: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  const posTagMap: Record<string, number> = {};
  const impTagMap: Record<string, number> = {};
  const ratingMonthMap: Record<string, { month: string; sortKey: string; sum: number; count: number }> = {};

  for (const rev of curReviews) {
    const r = Math.min(5, Math.max(1, Math.round(rev.rating))) as 1 | 2 | 3 | 4 | 5;
    starCounts[r] += 1;
    for (const tag of rev.positive_tags || []) posTagMap[tag] = (posTagMap[tag] || 0) + 1;
    for (const tag of rev.improvement_tags || []) impTagMap[tag] = (impTagMap[tag] || 0) + 1;
    const dt = new Date(rev.created_at);
    const sortKey = format(dt, 'yyyy-MM');
    const month = format(dt, 'MMM yyyy');
    ratingMonthMap[sortKey] = ratingMonthMap[sortKey] || { month, sortKey, sum: 0, count: 0 };
    ratingMonthMap[sortKey].sum += rev.rating;
    ratingMonthMap[sortKey].count += 1;
  }

  const totalReviews = curReviews.length;
  const averageRating =
    totalReviews > 0 ? Number((curReviews.reduce((s, r) => s + r.rating, 0) / totalReviews).toFixed(2)) : 0;
  const positiveReviews = starCounts[4] + starCounts[5];

  const reviewsSection = {
    averageRating,
    totalReviews,
    starCounts,
    positivePercentage: totalReviews > 0 ? Number(((positiveReviews / totalReviews) * 100).toFixed(1)) : 0,
    repeatBusinessPercentage: repeatBusinessRate,
    ratingTrends: Object.values(ratingMonthMap)
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey))
      .map((m) => ({ month: m.month, avgRating: Number((m.sum / m.count).toFixed(2)), count: m.count })),
    recentReviews: curReviews,
    topPositivePoints: Object.entries(posTagMap)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
    improvementAreas: Object.entries(impTagMap)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6),
  };

  // ============================================================================
  // SECTION 11: PAYOUT & FINANCIAL HISTORY
  // ============================================================================
  const curLedger = ledgerRes.data.filter((l) => inWindow(l.transaction_date, dateRange.from, dateRange.to));
  const combinedPayouts: PayoutRecord[] =
    curPayouts.length > 0
      ? curPayouts
      : walletWithdrawalsRes.data
          .filter((w: any) => inWindow(w.created_at, dateRange.from, dateRange.to))
          .map((w: any) => ({
            id: w.id,
            payout_reference: `WDR-${String(w.id).slice(0, 8).toUpperCase()}`,
            gross_amount: Number(w.amount) || 0,
            platform_fee: Number(w.service_charge) || 0,
            tax_withheld: 0,
            net_payout: Number(w.amount_after_charge) || 0,
            payment_method: w.payment_method || 'bank_transfer',
            payment_method_summary: w.payment_details?.account_name || w.payment_method || null,
            payout_status: w.status === 'completed' ? 'paid' : w.status === 'cancelled' ? 'failed' : (w.status || 'pending'),
            requested_at: w.created_at,
            paid_at: w.processed_at || null,
          }));

  const paymentMethodsSummary = Array.from(
    new Set(combinedPayouts.map((p) => p.payment_method_summary || p.payment_method).filter(Boolean))
  ) as string[];

  const payoutsSection = {
    availableBalance,
    minimumWithdrawal: Number(walletSettings?.min_withdrawal_amount) || 500,
    paymentMethodsSummary,
    ledger: curLedger,
    payoutHistory: combinedPayouts,
  };

  // ============================================================================
  // SECTION 12: STRICTLY DATA-GROUNDED INSIGHTS & RECOMMENDATIONS
  // ============================================================================
  const observedFacts: AnalyticsInsightItem[] = [];
  const recommendations: AnalyticsInsightItem[] = [];

  if (overview.totalProfileViews.value > 0 && overview.totalProfileViews.changePercent !== null) {
    const pct = overview.totalProfileViews.changePercent;
    observedFacts.push({
      id: 'fact-profile-views',
      kind: 'fact',
      category: 'Profile Visibility',
      title: `Profile views ${pct >= 0 ? 'increased' : 'decreased'} by ${Math.abs(pct)}%`,
      detail: `You received ${overview.totalProfileViews.value} profile views in ${dateRange.label} compared to ${overview.totalProfileViews.previousValue} in the previous period.`,
      metricBadge: `${pct >= 0 ? '+' : ''}${pct}%`,
    });
  }

  if (byPlatform.length > 0 && byPlatform[0].net > 0) {
    observedFacts.push({
      id: 'fact-top-platform',
      kind: 'fact',
      category: 'Revenue',
      title: `${byPlatform[0].platform.toUpperCase()} generates your highest net earnings`,
      detail: `${byPlatform[0].platform} accounted for ${byPlatform[0].percentage}% of completed net earnings across ${byPlatform[0].orders} completed orders.`,
      metricBadge: `${byPlatform[0].percentage}% share`,
    });
  }

  if (byBusinessCategory.length > 0 && byBusinessCategory[0].net > 0) {
    observedFacts.push({
      id: 'fact-top-category',
      kind: 'fact',
      category: 'Business Demand',
      title: `${byBusinessCategory[0].category} is your top-earning business category`,
      detail: `Businesses in ${byBusinessCategory[0].category} drove ${byBusinessCategory[0].orders} completed collaborations in this period.`,
    });
  }

  if (overview.averageOrderValue.value > 0 && overview.averageOrderValue.changePercent !== null && overview.averageOrderValue.changePercent > 0) {
    observedFacts.push({
      id: 'fact-aov-up',
      kind: 'fact',
      category: 'Pricing',
      title: `Average order value grew by ${overview.averageOrderValue.changePercent}%`,
      detail: `Completed order averages moved up compared with the previous period.`,
      metricBadge: `+${overview.averageOrderValue.changePercent}%`,
    });
  }

  // Actionable recommendations ONLY triggered by real observed conditions
  const highViewLowOrderService = serviceRows.find((s) => s.views >= 15 && s.conversion_rate < 5);
  if (highViewLowOrderService) {
    recommendations.push({
      id: 'rec-service-conversion',
      kind: 'recommendation',
      category: 'Services & Packages',
      title: `Optimize "${highViewLowOrderService.service_name}" pricing & samples`,
      detail: `This offering logged ${highViewLowOrderService.views} views but only ${highViewLowOrderService.orders} orders (${highViewLowOrderService.conversion_rate}% conversion). Adding clearer deliverables or portfolio links can improve conversion.`,
    });
  }

  if (brandOutreach.proposalsPending > 0) {
    recommendations.push({
      id: 'rec-pending-proposals',
      kind: 'recommendation',
      category: 'Brand Outreach',
      title: `Follow up on ${brandOutreach.proposalsPending} pending collaboration proposals`,
      detail: 'Sending a polite follow-up note with updated media kit links increases brand proposal response rates.',
    });
  }

  if (campaignsSection.totalViews >= 20 && campaignsSection.applicationsReceived === 0) {
    recommendations.push({
      id: 'rec-campaign-desc',
      kind: 'recommendation',
      category: 'Campaigns',
      title: 'Refine your campaign descriptions & deliverables',
      detail: `Your campaigns received ${campaignsSection.totalViews} detail views without applications yet. Clarify expected outcomes, pricing, and turnaround times.`,
    });
  }

  if (accounts.length < 2) {
    recommendations.push({
      id: 'rec-connect-socials',
      kind: 'recommendation',
      category: 'Audience',
      title: 'Connect additional social accounts',
      detail: 'Creators with 2+ connected and verified social channels unlock cross-platform comparisons and bundle opportunities.',
    });
  }

  if (servicesSection.totalListed >= 2 && onlyPackages.length === 0) {
    recommendations.push({
      id: 'rec-create-bundles',
      kind: 'recommendation',
      category: 'Packages',
      title: 'Bundle your top services into value packages',
      detail: 'Combining Reels + Stories or multi-platform deliverables into curated packages helps lift average order value.',
    });
  }

  // Keep reference to applicationsRes used cleanly (applications submitted by influencer to brand campaigns)
  void applicationsRes;

  return {
    dateRange,
    schemaPendingMigration,
    overview,
    profile,
    orders: {
      countsByStatus,
      totalReceived: curOrders.length,
      records: curOrders,
      monthlyTrends,
    },
    earnings: {
      grossOrderValue,
      totalCompletedEarnings,
      platformCommission,
      paymentProcessingFees,
      refundsAndAdjustments,
      netEarnings: netEarningsTotal,
      pendingEarnings,
      availableBalance,
      withdrawnAmount,
      upcomingPayouts,
      previousNetEarnings: prevNetCompleted,
      byPlatform,
      byServiceType,
      topFiveServices,
      byBusinessCategory,
      topBusinesses,
    },
    campaigns: campaignsSection,
    brandOutreach,
    audience,
    conversion,
    services: servicesSection,
    reviews: reviewsSection,
    payouts: payoutsSection,
    insights: {
      observedFacts,
      recommendations,
    },
  };
};
