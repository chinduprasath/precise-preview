import { format } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { isMissingSchemaError } from '@/data/marketplaceStore';
import { addStoredOrder, getStoredOrderById, updateStoredOrder } from '@/data/orders';
import { addRequest, getRequestById, updateRequest } from '@/data/requests';
import {
  DEFAULT_LIVE_STREAM_SERVICES,
  type InfluencerLiveStreamServiceConfig,
  type LiveStreamAdvertisementsDetails,
  type LiveStreamFormatOption,
  type LiveStreamOrderDetails,
  type LiveStreamParticipantsDetails,
  type LiveStreamPricingBreakdown,
  type LiveStreamPricingLineItem,
  type LiveStreamProductItem,
} from '@/types/liveStream';
import type { Order } from '@/types/order';
import type { InfluencerRequest, SocialPlatform } from '@/types/request';

const SERVICES_STORAGE_PREFIX = 'ic_influencer_live_services_v1_';
const DRAFT_STORAGE_KEY = 'ic_live_stream_order_draft_v1';

const getStorageKey = (influencerId?: string) => `${SERVICES_STORAGE_PREFIX}${influencerId || 'default'}`;

export const getInfluencerLiveStreamServices = (
  influencerId?: string
): InfluencerLiveStreamServiceConfig[] => {
  if (typeof window === 'undefined') return DEFAULT_LIVE_STREAM_SERVICES;
  try {
    const raw =
      localStorage.getItem(getStorageKey(influencerId)) ||
      localStorage.getItem(getStorageKey('default'));
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // fallback to defaults
  }
  return DEFAULT_LIVE_STREAM_SERVICES;
};

export const saveInfluencerLiveStreamServices = async (
  services: InfluencerLiveStreamServiceConfig[],
  influencerId?: string
): Promise<void> => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(getStorageKey(influencerId), JSON.stringify(services));
    // Also mirror to default so preview/demo views reflect the influencer's updated prices immediately
    localStorage.setItem(getStorageKey('default'), JSON.stringify(services));
  }

  try {
    const { data: session } = await supabase.auth.getSession();
    const uid = session.session?.user?.id;
    if (!uid) return;
    const rows = services.map((s) => ({
      influencer_id: uid,
      service_key: s.serviceKey,
      service_name: s.serviceName,
      platform: s.platform,
      default_format: s.defaultFormat,
      session_duration_minutes: s.sessionDurationMinutes,
      base_price: s.basePrice,
      extra_duration_charge: s.extraDurationCharge,
      extra_duration_unit_minutes: s.extraDurationUnitMinutes,
      availability_status: s.availabilityStatus,
      is_enabled: s.isEnabled,
      included_features: s.includedFeatures,
    }));
    const { error } = await (supabase as any)
      .from('influencer_live_stream_services')
      .upsert(rows, { onConflict: 'influencer_id,service_key' });
    if (error && !isMissingSchemaError(error)) {
      console.warn('Could not sync live streaming services to Supabase:', error.message);
    }
  } catch {
    // non-blocking persistence
  }
};

export const getLiveStreamPriceRangeLabel = (influencerId?: string): string => {
  const enabled = getInfluencerLiveStreamServices(influencerId).filter((s) => s.isEnabled);
  if (enabled.length === 0) return 'Unavailable';
  const prices = enabled.map((s) => Number(s.basePrice) || 0).filter((p) => p > 0);
  if (prices.length === 0) return 'Custom';
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  return min === max
    ? `₹${min.toLocaleString('en-IN')}`
    : `₹${min.toLocaleString('en-IN')} – ₹${max.toLocaleString('en-IN')}`;
};

export const calculateLiveStreamPricing = (params: {
  service: InfluencerLiveStreamServiceConfig;
  durationMinutes: number;
  streamingFormat: LiveStreamFormatOption;
  participants: LiveStreamParticipantsDetails;
  products: LiveStreamProductItem[];
  advertisements: LiveStreamAdvertisementsDetails;
  interactiveFeatures: string[];
  includeCollaborate: boolean;
  collaborateFee: number;
  couponDiscount: number;
}): LiveStreamPricingBreakdown => {
  const {
    service,
    durationMinutes,
    streamingFormat,
    participants,
    products,
    advertisements,
    interactiveFeatures,
    includeCollaborate,
    collaborateFee,
    couponDiscount,
  } = params;

  const baseServicePrice = Number(service.basePrice) || 0;
  const lineItems: LiveStreamPricingLineItem[] = [
    {
      label: `${service.serviceName} (${service.sessionDurationMinutes} min base)`,
      amount: baseServicePrice,
      included: true,
      note: 'Included in influencer listed price',
    },
  ];

  // Extra duration charge
  const extraMinutes = Math.max(0, durationMinutes - service.sessionDurationMinutes);
  const unitMins = Math.max(1, service.extraDurationUnitMinutes || 15);
  const extraUnits = extraMinutes > 0 ? Math.ceil(extraMinutes / unitMins) : 0;
  const extraDurationCharge = extraUnits * (Number(service.extraDurationCharge) || 0);
  if (extraDurationCharge > 0) {
    lineItems.push({
      label: `Extended Duration (+${extraMinutes} min)`,
      amount: extraDurationCharge,
      included: false,
      note: `₹${service.extraDurationCharge} per ${unitMins} min`,
    });
  } else {
    lineItems.push({
      label: `Session Duration (${durationMinutes} min)`,
      amount: 0,
      included: true,
      note: 'Included in base duration',
    });
  }

  // Products beyond 2 or with dedicated live demonstration
  const extraProductsCount = Math.max(0, products.length - 2);
  const demoProductsCount = products.filter((p) => p.demoRequired).length;
  const additionalProductsCharge = extraProductsCount * 400 + Math.max(0, demoProductsCount - 1) * 350;
  if (products.length > 0) {
    lineItems.push({
      label: `Products to Promote (${products.length}${demoProductsCount > 0 ? `, ${demoProductsCount} live demo` : ''})`,
      amount: additionalProductsCharge,
      included: additionalProductsCharge === 0,
      note:
        additionalProductsCharge === 0
          ? 'Up to 2 products & 1 demo included'
          : 'Extra product slots / live demonstrations',
    });
  }

  // Advertisements & promotional overlays
  let advertisementsCharge = 0;
  if (advertisements.promotionalBannerRequired) advertisementsCharge += 500;
  if (advertisements.adDisplayRequired) {
    advertisementsCharge += 600 + Math.max(0, advertisements.adTypes.length - 1) * 250;
  }
  if (advertisements.promotionalBannerRequired || advertisements.adDisplayRequired) {
    lineItems.push({
      label: `Advertisements & Banners (${advertisements.adTypes.length || 1} placement${
        advertisements.adTypes.length === 1 ? '' : 's'
      })`,
      amount: advertisementsCharge,
      included: false,
      note: 'Promotional overlay / ad creative integration',
    });
  }

  // Format-specific coordination / production surcharge
  let formatComplexityCharge = 0;
  if (streamingFormat === 'Multi-Influencer Live') {
    const extraCreators = Math.max(0, (participants.influencersRequiredCount || 2) - 1);
    formatComplexityCharge = extraCreators * 1200;
    if (formatComplexityCharge > 0) {
      lineItems.push({
        label: `Multi-Influencer Coordination (+${extraCreators} creator${extraCreators === 1 ? '' : 's'})`,
        amount: formatComplexityCharge,
        included: false,
        note: 'Co-host coordination & scheduling',
      });
    }
  } else if (streamingFormat === 'Offline / Studio Live' && participants.productionRequirements?.trim()) {
    formatComplexityCharge = 1500;
    lineItems.push({
      label: 'On-Location / Studio Setup Support',
      amount: formatComplexityCharge,
      included: false,
      note: 'Production coordination surcharge',
    });
  }

  // Interactive features included (up to 4) vs premium add-on
  if (interactiveFeatures.length > 0) {
    lineItems.push({
      label: `Live Shopping & Audience Interaction (${interactiveFeatures.length} selected)`,
      amount: 0,
      included: true,
      note: 'Included in live session',
    });
  }

  const activeCollabFee = includeCollaborate ? collaborateFee : 0;
  if (activeCollabFee > 0) {
    lineItems.push({
      label: 'Direct Collaborate Fee',
      amount: activeCollabFee,
      included: false,
    });
  }

  const platformFee = 99;
  const additionalChargesTotal =
    extraDurationCharge +
    additionalProductsCharge +
    advertisementsCharge +
    formatComplexityCharge +
    activeCollabFee;

  const subtotalBeforeGst = Math.max(0, baseServicePrice + additionalChargesTotal + platformFee - couponDiscount);
  const gst = Math.round(subtotalBeforeGst * 0.18);
  const totalAmount = subtotalBeforeGst + gst;

  return {
    baseServicePrice,
    extraDurationCharge,
    additionalProductsCharge,
    advertisementsCharge,
    formatComplexityCharge,
    collaborateFee: activeCollabFee,
    platformFee,
    couponDiscount,
    gst,
    additionalChargesTotal,
    totalAmount,
    lineItems,
  };
};

export const generateLiveOrderCode = () => {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `LIVE-${year}-${suffix}`;
};

export const saveLiveStreamDraft = (draft: Record<string, any>) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify({ ...draft, savedAt: new Date().toISOString() }));
  } catch {
    // ignore storage errors
  }
};

export const loadLiveStreamDraft = (): Record<string, any> | null => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(DRAFT_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const clearLiveStreamDraft = () => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(DRAFT_STORAGE_KEY);
  } catch {
    // ignore
  }
};

const mapLivePlatformToSocial = (p: string): SocialPlatform => {
  const lower = p.toLowerCase();
  if (lower.includes('youtube')) return 'youtube';
  if (lower.includes('facebook')) return 'facebook';
  if (lower.includes('twitter') || lower === 'x') return 'twitter';
  return 'instagram';
};

export const submitLiveStreamOrder = async (params: {
  influencerId?: string;
  influencerName: string;
  influencerAvatar: string;
  influencerCategory: string;
  influencerLocation: string;
  liveDetails: LiveStreamOrderDetails;
  affiliateLink?: string;
  couponCode?: string;
}): Promise<{ orderId: string; liveOrderCode: string }> => {
  const {
    influencerId,
    influencerName,
    influencerAvatar,
    influencerCategory,
    influencerLocation,
    liveDetails,
    affiliateLink,
    couponCode,
  } = params;

  const orderId = `live-${Date.now()}`;
  const liveOrderCode = liveDetails.liveOrderCode || generateLiveOrderCode();
  const nowIso = new Date().toISOString();
  const socialPlatform = mapLivePlatformToSocial(liveDetails.streamingPlatform);

  const enrichedLiveDetails: LiveStreamOrderDetails = {
    ...liveDetails,
    liveOrderCode,
    workflowStatus: 'pending_influencer_acceptance',
  };

  // 1. Save in existing Orders store so it appears in Business & Influencer Orders immediately
  const newOrder: Order = {
    id: orderId,
    orderNumber: liveOrderCode,
    date: nowIso,
    url: null,
    status: 'pending',
    scheduledDate: enrichedLiveDetails.preferredDate || null,
    scheduledTime: enrichedLiveDetails.preferredStartTime || null,
    category: influencerCategory,
    productService: `Live Stream — ${enrichedLiveDetails.serviceName}`,
    orderType: 'Platform Based',
    contentTypeName: 'Live Stream',
    platform: socialPlatform,
    businessVerified: true,
    username: influencerName,
    amount: enrichedLiveDetails.pricing.totalAmount,
    createdAt: nowIso,
    updatedAt: nowIso,
    affiliateLink: affiliateLink || undefined,
    includeCollaborate: enrichedLiveDetails.pricing.collaborateFee > 0,
    collaborateFee: enrichedLiveDetails.pricing.collaborateFee,
    notes: enrichedLiveDetails.additionalRequirements.additionalInstructions || undefined,
    influencer: {
      name: influencerName,
      avatar: influencerAvatar,
      category: influencerCategory,
      location: influencerLocation,
      verified: true,
    },
    pricing: {
      basePrice: enrichedLiveDetails.pricing.baseServicePrice,
      platformFee: enrichedLiveDetails.pricing.platformFee,
      collaborateFee: enrichedLiveDetails.pricing.collaborateFee,
      couponCode,
      couponDiscount: enrichedLiveDetails.pricing.couponDiscount,
      gst: enrichedLiveDetails.pricing.gst,
      total: enrichedLiveDetails.pricing.totalAmount,
    },
    content: {
      type: 'live_stream',
      description: enrichedLiveDetails.additionalRequirements.campaignBrief,
      files: enrichedLiveDetails.additionalRequirements.attachments.map((a, idx) => ({
        id: `att-${idx + 1}`,
        name: a.name,
        type: a.type,
        size: a.size,
      })),
      liveStreamDetails: enrichedLiveDetails,
    },
    socialMediaLinks: {},
    timeline: [
      {
        step: 'Live Stream Order Submitted',
        timestamp: format(new Date(), 'MMM dd, yyyy, hh:mm a'),
        status: 'completed',
        description: `Order ${liveOrderCode} created for ${enrichedLiveDetails.serviceName}`,
      },
      {
        step: 'Pending Influencer Acceptance',
        timestamp: 'Awaiting review',
        status: 'current',
        description: `${influencerName} notified to review requirements and confirm date/time`,
      },
      {
        step: 'Live Stream URL Shared',
        timestamp: 'Upcoming',
        status: 'upcoming',
        description: 'Influencer submits live stream URL after accepting',
      },
      {
        step: 'Session Live & Completed',
        timestamp: 'Upcoming',
        status: 'upcoming',
        description: 'Live broadcast completed with recording evidence',
      },
    ],
  };

  addStoredOrder(newOrder);

  // 2. Save matching request in Influencer Requests store so influencer can review, accept, submit stream URL & complete
  const newRequest: InfluencerRequest = {
    id: orderId,
    businessId: 'current-business',
    businessName: 'Your Business Account',
    influencerId: influencerId || 'i1',
    influencerName,
    influencerImage: influencerAvatar,
    serviceType: 'live_stream',
    platform: socialPlatform,
    description:
      enrichedLiveDetails.additionalRequirements.campaignBrief ||
      `${enrichedLiveDetails.serviceName} (${enrichedLiveDetails.streamingFormat}) — ${enrichedLiveDetails.durationMinutes} min`,
    price: enrichedLiveDetails.pricing.totalAmount,
    currency: 'INR',
    status: 'pending',
    dateRequested: enrichedLiveDetails.preferredDate || nowIso,
    createdAt: nowIso,
    updatedAt: nowIso,
    orderType: `Live Stream (${enrichedLiveDetails.serviceName})`,
    content: {
      type: 'live_stream',
      description: enrichedLiveDetails.additionalRequirements.campaignBrief,
      liveStream: enrichedLiveDetails,
    },
  };
  addRequest(newRequest);

  // 3. Persist to Supabase live_streaming_orders & notify influencer (non-blocking if migration not applied yet)
  try {
    const { data: session } = await supabase.auth.getSession();
    const uid = session.session?.user?.id || null;
    if (uid) {
      await (supabase as any).from('live_streaming_orders').insert({
        order_code: liveOrderCode,
        business_user_id: uid,
        influencer_user_id:
          influencerId && /^[0-9a-f-]{36}$/i.test(influencerId) ? influencerId : null,
        service_key: enrichedLiveDetails.serviceKey,
        service_name: enrichedLiveDetails.serviceName,
        status: 'pending_influencer_acceptance',
        streaming_details: {
          streamingPlatform: enrichedLiveDetails.streamingPlatform,
          streamingFormat: enrichedLiveDetails.streamingFormat,
          durationMinutes: enrichedLiveDetails.durationMinutes,
          preferredDate: enrichedLiveDetails.preferredDate,
          preferredStartTime: enrichedLiveDetails.preferredStartTime,
          alternativeDateTime: enrichedLiveDetails.alternativeDateTime,
          expectedAudienceSize: enrichedLiveDetails.expectedAudienceSize,
          targetAudienceLocation: enrichedLiveDetails.targetAudienceLocation,
          campaignObjective: enrichedLiveDetails.campaignObjective,
        },
        participants_details: enrichedLiveDetails.participants,
        products: enrichedLiveDetails.products,
        advertisements: enrichedLiveDetails.advertisements,
        interactive_features: enrichedLiveDetails.interactiveFeatures,
        additional_requirements: enrichedLiveDetails.additionalRequirements,
        pricing_breakdown: enrichedLiveDetails.pricing,
        total_amount: enrichedLiveDetails.pricing.totalAmount,
      });
    }
  } catch {
    // non-blocking when Supabase migration is pending
  }

  clearLiveStreamDraft();
  return { orderId, liveOrderCode };
};

/**
 * Keeps Live Streaming updates (stream URL, proposed schedule, business confirmation, completion evidence)
 * synchronized across both the Influencer Request record and the Business Order record.
 */
export const syncLiveStreamOrderAndRequest = (
  id: string,
  liveUpdates: Partial<LiveStreamOrderDetails>,
  extra?: {
    requestStatus?: InfluencerRequest['status'];
    orderStatus?: Order['status'];
  }
) => {
  const existingReq = getRequestById(id);
  if (existingReq?.content?.liveStream) {
    const mergedLive: LiveStreamOrderDetails = {
      ...existingReq.content.liveStream,
      ...liveUpdates,
    };
    updateRequest(id, {
      ...(extra?.requestStatus ? { status: extra.requestStatus } : {}),
      content: {
        ...existingReq.content,
        liveStream: mergedLive,
      },
    });
  }

  const existingOrder = getStoredOrderById(id);
  if (existingOrder?.content?.liveStreamDetails) {
    const mergedLive: LiveStreamOrderDetails = {
      ...existingOrder.content.liveStreamDetails,
      ...liveUpdates,
    };
    const updatedTimeline = existingOrder.timeline ? [...existingOrder.timeline] : [];
    if (liveUpdates.workflowStatus === 'accepted' && updatedTimeline[1]) {
      updatedTimeline[1] = {
        ...updatedTimeline[1],
        status: 'completed',
        timestamp: format(new Date(), 'MMM dd, yyyy, hh:mm a'),
      };
      if (updatedTimeline[2]) {
        updatedTimeline[2] = { ...updatedTimeline[2], status: 'current' };
      }
    }
    if (liveUpdates.liveStreamUrl && updatedTimeline[2]) {
      updatedTimeline[2] = {
        ...updatedTimeline[2],
        status: 'completed',
        timestamp: format(new Date(), 'MMM dd, yyyy, hh:mm a'),
        description: `Live stream URL submitted (${liveUpdates.streamingProvider || 'Native Platform Live'})`,
      };
      if (updatedTimeline[3]) {
        updatedTimeline[3] = { ...updatedTimeline[3], status: 'current' };
      }
    }
    if (liveUpdates.workflowStatus === 'completed' && updatedTimeline[3]) {
      updatedTimeline[3] = {
        ...updatedTimeline[3],
        status: 'completed',
        timestamp: format(new Date(), 'MMM dd, yyyy, hh:mm a'),
        description: 'Live session completed & recording evidence submitted',
      };
    }

    updateStoredOrder({
      ...existingOrder,
      ...(extra?.orderStatus ? { status: extra.orderStatus } : {}),
      ...(liveUpdates.liveStreamUrl ? { url: liveUpdates.liveStreamUrl } : {}),
      ...(liveUpdates.proposedDate ? { scheduledDate: liveUpdates.proposedDate } : {}),
      ...(liveUpdates.proposedTime ? { scheduledTime: liveUpdates.proposedTime } : {}),
      timeline: updatedTimeline,
      updatedAt: new Date().toISOString(),
      content: {
        ...existingOrder.content,
        liveStreamDetails: mergedLive,
      },
    });
  }

  // Non-blocking sync to Supabase live_streaming_orders by order_code if present
  const orderCode =
    existingOrder?.content?.liveStreamDetails?.liveOrderCode ||
    existingReq?.content?.liveStream?.liveOrderCode;
  if (orderCode) {
    const dbPatch: Record<string, any> = { updated_at: new Date().toISOString() };
    if (liveUpdates.workflowStatus) dbPatch.status = liveUpdates.workflowStatus;
    if (liveUpdates.liveStreamUrl !== undefined) dbPatch.live_stream_url = liveUpdates.liveStreamUrl;
    if (liveUpdates.proposedDate !== undefined) dbPatch.proposed_date = liveUpdates.proposedDate;
    if (liveUpdates.proposedTime !== undefined) dbPatch.proposed_time = liveUpdates.proposedTime;
    if (liveUpdates.scheduleChangeNote !== undefined) dbPatch.schedule_change_note = liveUpdates.scheduleChangeNote;
    if (liveUpdates.businessConfirmedStream !== undefined) {
      dbPatch.business_confirmed_stream = liveUpdates.businessConfirmedStream;
    }
    if (liveUpdates.recordingUrl !== undefined) dbPatch.recording_url = liveUpdates.recordingUrl;
    if (liveUpdates.completionEvidenceNotes !== undefined) {
      dbPatch.completion_evidence_notes = liveUpdates.completionEvidenceNotes;
    }
    if (liveUpdates.streamingProvider !== undefined) dbPatch.streaming_provider = liveUpdates.streamingProvider;
    if (liveUpdates.completedAt !== undefined) dbPatch.completed_at = liveUpdates.completedAt;

    Promise.resolve(
      (supabase as any).from('live_streaming_orders').update(dbPatch).eq('order_code', orderCode)
    ).catch(() => {
      // non-blocking
    });
  }
};
