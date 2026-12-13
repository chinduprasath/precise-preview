import React, { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  FileText,
  Megaphone,
  Package,
  Plus,
  Radio,
  Save,
  Search,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  Users,
} from 'lucide-react';
import {
  LIVE_STREAM_AD_TYPES,
  LIVE_STREAM_FORMATS,
  LIVE_STREAM_INTERACTIVE_OPTIONS,
  LIVE_STREAM_OBJECTIVES,
  LIVE_STREAM_PLATFORMS,
  type InfluencerLiveStreamServiceConfig,
  type LiveStreamAdditionalRequirements,
  type LiveStreamAdvertisementsDetails,
  type LiveStreamDurationOption,
  type LiveStreamFormatOption,
  type LiveStreamGuestItem,
  type LiveStreamOrderDetails,
  type LiveStreamParticipantsDetails,
  type LiveStreamPlatformOption,
  type LiveStreamProductItem,
} from '@/types/liveStream';
import {
  calculateLiveStreamPricing,
  clearLiveStreamDraft,
  generateLiveOrderCode,
  getInfluencerLiveStreamServices,
  loadLiveStreamDraft,
  saveLiveStreamDraft,
} from '@/services/liveStreamService';
import { toast } from '@/hooks/use-toast';

const DIRECTORY_INFLUENCERS = [
  { id: 'inf-1', name: 'Priya Sharma', handle: '@priya_fashion', profileUrl: 'https://instagram.com/priya_fashion' },
  { id: 'inf-2', name: 'Akash Singh', handle: '@travelbug_akash', profileUrl: 'https://instagram.com/travelbug_akash' },
  { id: 'inf-3', name: 'Anjali Patel', handle: '@foodieanjali', profileUrl: 'https://instagram.com/foodieanjali' },
  { id: 'inf-4', name: 'Neha Gupta', handle: '@fitwithneha', profileUrl: 'https://youtube.com/@fitwithneha' },
  { id: 'inf-5', name: 'Rohan Verma', handle: '@techbyrohan', profileUrl: 'https://youtube.com/@techbyrohan' },
  { id: 'inf-6', name: 'Kavya Nair', handle: '@kavyaglow', profileUrl: 'https://instagram.com/kavyaglow' },
];

export interface LiveStreamSummarySnapshot {
  influencerName: string;
  service: InfluencerLiveStreamServiceConfig;
  streamingPlatform: string;
  streamingFormat: LiveStreamFormatOption;
  durationMinutes: number;
  preferredDate: string;
  preferredStartTime: string;
  participantCount: number;
  productCount: number;
  adSummary: string;
  interactiveCount: number;
  pricing: ReturnType<typeof calculateLiveStreamPricing>;
}

interface LiveStreamOrderTabProps {
  influencerId?: string;
  influencerName: string;
  selectedPlatform?: string;
  initialServiceKey?: string;
  includeCollaborate: boolean;
  collaborateFee: number;
  couponDiscount: number;
  isSubmitting: boolean;
  onSummaryChange: (summary: LiveStreamSummarySnapshot) => void;
  onSubmitLiveOrder: (details: LiveStreamOrderDetails) => void;
}

const createEmptyProduct = (): LiveStreamProductItem => ({
  id: `prod-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  name: '',
  description: '',
  imageUrl: '',
  price: '',
  promoPrice: '',
  purchaseUrl: '',
  category: '',
  sellingPoints: '',
  demoRequired: false,
});

const PLATFORM_ONLY_SERVICE_KEYS = new Set(['instagram_live', 'youtube_live', 'facebook_live']);

const mapOrderPlatformToLivePlatform = (platform?: string): { platform: LiveStreamPlatformOption; otherName: string } => {
  switch ((platform || 'instagram').toLowerCase()) {
    case 'youtube':
      return { platform: 'YouTube Live', otherName: '' };
    case 'facebook':
      return { platform: 'Facebook Live', otherName: '' };
    case 'twitter':
      return { platform: 'Other', otherName: 'Twitter / X Live' };
    default:
      return { platform: 'Instagram Live', otherName: '' };
  }
};

const LiveStreamOrderTab: React.FC<LiveStreamOrderTabProps> = ({
  influencerId,
  influencerName,
  selectedPlatform = 'instagram',
  initialServiceKey,
  includeCollaborate,
  collaborateFee,
  couponDiscount,
  isSubmitting,
  onSummaryChange,
  onSubmitLiveOrder,
}) => {
  const allConfiguredServices = useMemo(
    () => getInfluencerLiveStreamServices(influencerId),
    [influencerId]
  );

  // Exclude Instagram Live / YouTube Live / Facebook Live cards since platform is chosen in the top Platform dropdown
  const platformRateConfig = useMemo(() => {
    const keyMap: Record<string, string> = {
      instagram: 'instagram_live',
      facebook: 'facebook_live',
      youtube: 'youtube_live',
    };
    return allConfiguredServices.find((s) => s.serviceKey === keyMap[selectedPlatform.toLowerCase()]);
  }, [allConfiguredServices, selectedPlatform]);

  const enabledServices = useMemo(() => {
    return allConfiguredServices
      .filter((s) => s.isEnabled && !PLATFORM_ONLY_SERVICE_KEYS.has(s.serviceKey))
      .map((s) => {
        if (!platformRateConfig) return s;
        // Reflect influencer's edited platform duration & extra duration rate cleanly
        return {
          ...s,
          sessionDurationMinutes: platformRateConfig.sessionDurationMinutes || s.sessionDurationMinutes,
          extraDurationCharge: platformRateConfig.extraDurationCharge ?? s.extraDurationCharge,
          basePrice:
            s.serviceKey === 'product_promotion_live'
              ? platformRateConfig.basePrice || s.basePrice
              : s.basePrice,
        };
      });
  }, [allConfiguredServices, platformRateConfig]);

  const defaultService =
    enabledServices.find((s) => s.serviceKey === initialServiceKey) ||
    enabledServices[0];

  const [selectedServiceKey, setSelectedServiceKey] = useState<string>(
    defaultService?.serviceKey || 'collaborative_live'
  );
  const selectedService =
    enabledServices.find((s) => s.serviceKey === selectedServiceKey) || defaultService;

  const [draftRestored, setDraftRestored] = useState(false);

  // Section A: Live Streaming Details (Streaming Platform stays synced with top Platform dropdown)
  const initialMappedPlatform = mapOrderPlatformToLivePlatform(selectedPlatform);
  const [streamingPlatform, setStreamingPlatform] = useState<LiveStreamPlatformOption>(
    initialMappedPlatform.platform
  );
  const [otherPlatformName, setOtherPlatformName] = useState(initialMappedPlatform.otherName);

  useEffect(() => {
    const mapped = mapOrderPlatformToLivePlatform(selectedPlatform);
    setStreamingPlatform(mapped.platform);
    setOtherPlatformName(mapped.otherName);
  }, [selectedPlatform]);
  const [streamingFormat, setStreamingFormat] = useState<LiveStreamFormatOption>(
    defaultService?.defaultFormat || 'Influencer Profile Live'
  );
  const [durationOption, setDurationOption] = useState<LiveStreamDurationOption>(
    String(defaultService?.sessionDurationMinutes || 30) as LiveStreamDurationOption
  );
  const [customDurationMinutes, setCustomDurationMinutes] = useState<number>(75);
  const [preferredDate, setPreferredDate] = useState<string>(
    new Date(Date.now() + 5 * 86_400_000).toISOString().slice(0, 10)
  );
  const [preferredStartTime, setPreferredStartTime] = useState<string>('19:00');
  const [alternativeDateTime, setAlternativeDateTime] = useState<string>('');
  const [expectedAudienceSize, setExpectedAudienceSize] = useState<string>('1,000 – 5,000 concurrent viewers');
  const [targetAudienceLocation, setTargetAudienceLocation] = useState<string>('Pan India');
  const [campaignObjective, setCampaignObjective] = useState<string>('Product Promotion');
  const [otherObjective, setOtherObjective] = useState<string>('');

  // Section B: Conditional Participants
  const [participants, setParticipants] = useState<LiveStreamParticipantsDetails>({
    additionalGuestRequired: false,
    guestDetails: '',
    businessRepName: '',
    businessRepParticipationRequired: true,
    businessStreamingChannel: '',
    collabBusinessRepName: '',
    additionalGuestCount: 0,
    guests: [],
    influencersRequiredCount: 2,
    selectedAdditionalInfluencers: [],
    additionalInfluencerLinks: '',
    mainHostSelection: influencerName,
    participantRoles: '',
    eventLocation: '',
    venueAddress: '',
    eventDateTime: '',
    camerasOrPresentersCount: '2 Cameras / 2 Presenters',
    productionRequirements: '',
    travelAccommodationRequirements: '',
  });
  const [influencerSearchQuery, setInfluencerSearchQuery] = useState('');

  // Section C: Products to Promote
  const [products, setProducts] = useState<LiveStreamProductItem[]>([createEmptyProduct()]);

  // Section D: Advertisements & Promotions
  const [advertisements, setAdvertisements] = useState<LiveStreamAdvertisementsDetails>({
    promotionalBannerRequired: false,
    adDisplayRequired: false,
    adTypes: [],
    creativeFiles: [],
    displayFrequency: 'Every 10 minutes',
    preferredDisplayTiming: 'Opening, Mid-stream & Closing CTA',
    discountCode: '',
    offerStartDate: '',
    offerEndDate: '',
    specialPromotionalInstructions: '',
  });

  // Section E: Live Shopping & Audience Interaction
  const [interactiveFeatures, setInteractiveFeatures] = useState<string[]>([
    'Product Showcase',
    'Audience Q&A',
    'Call-to-Action Promotion',
  ]);

  // Section F: Additional Requirements
  const [additionalReq, setAdditionalReq] = useState<LiveStreamAdditionalRequirements>({
    campaignBrief: '',
    keyTalkingPoints: '',
    brandGuidelines: '',
    referenceVideos: '',
    additionalInstructions: '',
    attachments: [],
  });

  // Restore saved draft if present
  useEffect(() => {
    const saved = loadLiveStreamDraft();
    if (!saved) return;
    if (saved.selectedServiceKey && enabledServices.some((s) => s.serviceKey === saved.selectedServiceKey)) {
      setSelectedServiceKey(saved.selectedServiceKey);
    }
    if (saved.streamingPlatform) setStreamingPlatform(saved.streamingPlatform);
    if (saved.otherPlatformName) setOtherPlatformName(saved.otherPlatformName);
    if (saved.streamingFormat) setStreamingFormat(saved.streamingFormat);
    if (saved.durationOption) setDurationOption(saved.durationOption);
    if (saved.customDurationMinutes) setCustomDurationMinutes(saved.customDurationMinutes);
    if (saved.preferredDate) setPreferredDate(saved.preferredDate);
    if (saved.preferredStartTime) setPreferredStartTime(saved.preferredStartTime);
    if (saved.alternativeDateTime) setAlternativeDateTime(saved.alternativeDateTime);
    if (saved.expectedAudienceSize) setExpectedAudienceSize(saved.expectedAudienceSize);
    if (saved.targetAudienceLocation) setTargetAudienceLocation(saved.targetAudienceLocation);
    if (saved.campaignObjective) setCampaignObjective(saved.campaignObjective);
    if (saved.participants) setParticipants((prev) => ({ ...prev, ...saved.participants }));
    if (Array.isArray(saved.products) && saved.products.length > 0) setProducts(saved.products);
    if (saved.advertisements) setAdvertisements((prev) => ({ ...prev, ...saved.advertisements }));
    if (Array.isArray(saved.interactiveFeatures)) setInteractiveFeatures(saved.interactiveFeatures);
    if (saved.additionalReq) setAdditionalReq((prev) => ({ ...prev, ...saved.additionalReq }));
    setDraftRestored(true);
  }, []);

  const handleSelectServiceCard = (svc: InfluencerLiveStreamServiceConfig) => {
    setSelectedServiceKey(svc.serviceKey);
    setStreamingFormat(svc.defaultFormat);
    if (svc.platform === 'Instagram Live' || svc.platform === 'YouTube Live' || svc.platform === 'Facebook Live') {
      setStreamingPlatform(svc.platform);
    }
    const presetDur = String(svc.sessionDurationMinutes);
    if (['15', '30', '45', '60'].includes(presetDur)) {
      setDurationOption(presetDur as LiveStreamDurationOption);
    } else {
      setDurationOption('custom');
      setCustomDurationMinutes(svc.sessionDurationMinutes);
    }
  };

  const durationMinutes =
    durationOption === 'custom' ? Math.max(10, Number(customDurationMinutes) || 30) : Number(durationOption);

  const participantCount = useMemo(() => {
    if (streamingFormat === 'Influencer Profile Live') {
      return participants.additionalGuestRequired ? 2 : 1;
    }
    if (streamingFormat === 'Business Profile Live') {
      return participants.businessRepParticipationRequired ? 2 : 1;
    }
    if (streamingFormat === 'Collaborative Live (Both Accounts)') {
      return 2 + (participants.guests?.length || Number(participants.additionalGuestCount) || 0);
    }
    if (streamingFormat === 'Multi-Influencer Live') {
      return Math.max(2, Number(participants.influencersRequiredCount) || 2);
    }
    return 2;
  }, [streamingFormat, participants]);

  const validProducts = useMemo(
    () => products.filter((p) => p.name.trim().length > 0),
    [products]
  );

  const pricing = useMemo(
    () =>
      calculateLiveStreamPricing({
        service: selectedService,
        durationMinutes,
        streamingFormat,
        participants,
        products: validProducts,
        advertisements,
        interactiveFeatures,
        includeCollaborate,
        collaborateFee,
        couponDiscount,
      }),
    [
      selectedService,
      durationMinutes,
      streamingFormat,
      participants,
      validProducts,
      advertisements,
      interactiveFeatures,
      includeCollaborate,
      collaborateFee,
      couponDiscount,
    ]
  );

  // Push real-time summary snapshot to parent right column
  useEffect(() => {
    if (!selectedService) return;
    const adParts: string[] = [];
    if (advertisements.promotionalBannerRequired) adParts.push('Promo Banner');
    if (advertisements.adDisplayRequired) {
      adParts.push(
        advertisements.adTypes.length > 0 ? advertisements.adTypes.join(', ') : 'Ad Display'
      );
    }
    onSummaryChange({
      influencerName,
      service: selectedService,
      streamingPlatform:
        streamingPlatform === 'Other' ? otherPlatformName || 'Other Platform' : streamingPlatform,
      streamingFormat,
      durationMinutes,
      preferredDate,
      preferredStartTime,
      participantCount,
      productCount: validProducts.length,
      adSummary: adParts.length > 0 ? adParts.join(' • ') : 'None',
      interactiveCount: interactiveFeatures.length,
      pricing,
    });
  }, [
    influencerName,
    selectedService,
    streamingPlatform,
    otherPlatformName,
    streamingFormat,
    durationMinutes,
    preferredDate,
    preferredStartTime,
    participantCount,
    validProducts.length,
    advertisements,
    interactiveFeatures.length,
    pricing,
    onSummaryChange,
  ]);

  const toggleAdType = (t: string) => {
    setAdvertisements((prev) => ({
      ...prev,
      adTypes: prev.adTypes.includes(t) ? prev.adTypes.filter((x) => x !== t) : [...prev.adTypes, t],
    }));
  };

  const toggleInteractive = (opt: string) => {
    setInteractiveFeatures((prev) =>
      prev.includes(opt) ? prev.filter((x) => x !== opt) : [...prev, opt]
    );
  };

  const updateProduct = (id: string, updates: Partial<LiveStreamProductItem>) => {
    setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, ...updates } : p)));
  };

  const handleSaveDraft = () => {
    saveLiveStreamDraft({
      selectedServiceKey,
      streamingPlatform,
      otherPlatformName,
      streamingFormat,
      durationOption,
      customDurationMinutes,
      preferredDate,
      preferredStartTime,
      alternativeDateTime,
      expectedAudienceSize,
      targetAudienceLocation,
      campaignObjective,
      participants,
      products,
      advertisements,
      interactiveFeatures,
      additionalReq,
    });
    toast({
      title: 'Draft Saved',
      description: 'Your Live Streaming order requirements have been saved as a draft.',
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedService) {
      toast({
        title: 'Select a Live Streaming Service',
        description: 'Please choose an enabled Live Streaming service first.',
        variant: 'destructive',
      });
      return;
    }
    if (!preferredDate || !preferredStartTime) {
      toast({
        title: 'Schedule Required',
        description: 'Please select a Preferred Date and Preferred Start Time.',
        variant: 'destructive',
      });
      return;
    }
    if (streamingFormat === 'Business Profile Live' && !participants.businessRepName?.trim()) {
      toast({
        title: 'Business Representative Required',
        description: 'Please enter the business representative name for Business Profile Live.',
        variant: 'destructive',
      });
      return;
    }
    if (streamingFormat === 'Offline / Studio Live' && (!participants.eventLocation?.trim() || !participants.venueAddress?.trim())) {
      toast({
        title: 'Venue Details Required',
        description: 'Please enter the Event Location and Venue Address for Offline / Studio Live.',
        variant: 'destructive',
      });
      return;
    }
    if (!additionalReq.campaignBrief.trim()) {
      toast({
        title: 'Campaign Brief Required',
        description: 'Please provide a Campaign Brief in Section F so the influencer understands your goals.',
        variant: 'destructive',
      });
      return;
    }

    const details: LiveStreamOrderDetails = {
      liveOrderCode: generateLiveOrderCode(),
      serviceKey: selectedService.serviceKey,
      serviceName: selectedService.serviceName,
      streamingPlatform,
      otherPlatformName: streamingPlatform === 'Other' ? otherPlatformName : undefined,
      streamingFormat,
      durationOption,
      durationMinutes,
      preferredDate,
      preferredStartTime,
      alternativeDateTime: alternativeDateTime || undefined,
      expectedAudienceSize: expectedAudienceSize || undefined,
      targetAudienceLocation: targetAudienceLocation || undefined,
      campaignObjective: campaignObjective === 'Other' ? otherObjective || 'Other' : campaignObjective,
      otherObjective: campaignObjective === 'Other' ? otherObjective : undefined,
      participants,
      participantCount,
      products: validProducts,
      advertisements,
      interactiveFeatures,
      additionalRequirements: additionalReq,
      pricing,
      workflowStatus: 'pending_influencer_acceptance',
    };

    onSubmitLiveOrder(details);
  };

  const filteredDirectoryInfluencers = DIRECTORY_INFLUENCERS.filter(
    (inf) =>
      inf.name.toLowerCase().includes(influencerSearchQuery.toLowerCase()) ||
      inf.handle.toLowerCase().includes(influencerSearchQuery.toLowerCase())
  );

  if (enabledServices.length === 0) {
    return (
      <div className="p-8 text-center text-sm text-muted-foreground">
        This influencer currently has no enabled Live Streaming services.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {draftRestored && (
        <div className="rounded-lg border border-blue-200 bg-blue-50/70 dark:bg-blue-950/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs text-blue-800 dark:text-blue-200">
          <span>Restored your saved Live Streaming order draft.</span>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="h-6 text-[11px]"
            onClick={() => {
              clearLiveStreamDraft();
              setDraftRestored(false);
            }}
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* 1. Live Streaming Service Selection Cards (Format/Type services only; Platform chosen above) */}
      <div className="space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Radio className="h-4 w-4 text-rose-500" />
            1. Select Live Streaming Service Type
          </h3>
          <Badge variant="secondary" className="text-[11px] font-medium">
            Platform: {streamingPlatform === 'Other' ? otherPlatformName || 'Other' : streamingPlatform}
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {enabledServices.map((svc) => {
            const active = svc.serviceKey === selectedServiceKey;
            const availCls =
              svc.availabilityStatus === 'available'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                : svc.availabilityStatus === 'limited'
                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                  : 'bg-rose-50 text-rose-700 border-rose-200';
            return (
              <button
                key={svc.serviceKey}
                type="button"
                disabled={svc.availabilityStatus === 'unavailable'}
                onClick={() => handleSelectServiceCard(svc)}
                className={`p-3.5 rounded-xl border text-left transition-all space-y-1.5 ${
                  active
                    ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                    : 'border-border bg-background hover:bg-muted/30'
                }`}
              >
                <div className="flex items-start justify-between gap-1.5">
                  <span className="text-xs font-bold text-foreground flex items-center gap-1">
                    {active && <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />}
                    {svc.serviceName}
                  </span>
                  <Badge variant="outline" className={`text-[10px] capitalize ${availCls}`}>
                    {svc.availabilityStatus}
                  </Badge>
                </div>
                <p className="text-[11px] text-muted-foreground line-clamp-1">{svc.defaultFormat}</p>
                <div className="flex items-center justify-between pt-1 border-t border-border/60 text-xs">
                  <span className="text-muted-foreground inline-flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {svc.sessionDurationMinutes}m
                  </span>
                  <span className="font-bold text-primary">₹{svc.basePrice.toLocaleString('en-IN')}</span>
                </div>
                {svc.extraDurationCharge > 0 && (
                  <p className="text-[10px] text-muted-foreground">
                    +₹{svc.extraDurationCharge.toLocaleString('en-IN')} / {svc.extraDurationUnitMinutes}m extra
                  </p>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION A – LIVE STREAMING DETAILS */}
      <div className="rounded-xl border border-border p-4 sm:p-5 space-y-4 bg-muted/10">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Calendar className="h-4 w-4 text-primary" />
            Section A – Live Streaming Details
          </h3>
          <span className="text-[11px] text-muted-foreground">
            Streaming on <strong className="text-foreground">{streamingPlatform === 'Other' ? otherPlatformName || 'Other' : streamingPlatform}</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {streamingPlatform === 'Other' && (
            <div className="space-y-1.5">
              <Label className="text-xs">Specify Platform *</Label>
              <Input
                value={otherPlatformName}
                onChange={(e) => setOtherPlatformName(e.target.value)}
                placeholder="e.g., Twitter / X Live, LinkedIn Live, Twitch"
                className="h-9 text-xs"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs">1. Live Streaming Format *</Label>
            <Select
              value={streamingFormat}
              onValueChange={(v) => setStreamingFormat(v as LiveStreamFormatOption)}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LIVE_STREAM_FORMATS.map((f) => (
                  <SelectItem key={f} value={f} className="text-xs">
                    {f}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">3. Expected Duration *</Label>
            <Select
              value={durationOption}
              onValueChange={(v) => setDurationOption(v as LiveStreamDurationOption)}
            >
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="15" className="text-xs">15 Minutes</SelectItem>
                <SelectItem value="30" className="text-xs">30 Minutes</SelectItem>
                <SelectItem value="45" className="text-xs">45 Minutes</SelectItem>
                <SelectItem value="60" className="text-xs">60 Minutes</SelectItem>
                <SelectItem value="custom" className="text-xs">Custom Duration</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {durationOption === 'custom' && (
            <div className="space-y-1.5">
              <Label className="text-xs">Custom Duration (Minutes) *</Label>
              <Input
                type="number"
                min={10}
                max={300}
                value={customDurationMinutes}
                onChange={(e) => setCustomDurationMinutes(Number(e.target.value) || 30)}
                className="h-9 text-xs"
              />
            </div>
          )}

          <div className="space-y-1.5">
            <Label className="text-xs">4. Preferred Date *</Label>
            <Input
              type="date"
              value={preferredDate}
              onChange={(e) => setPreferredDate(e.target.value)}
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">5. Preferred Start Time *</Label>
            <Input
              type="time"
              value={preferredStartTime}
              onChange={(e) => setPreferredStartTime(e.target.value)}
              className="h-9 text-xs"
              required
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">6. Alternative Date and Time</Label>
            <Input
              value={alternativeDateTime}
              onChange={(e) => setAlternativeDateTime(e.target.value)}
              placeholder="e.g., Next Saturday at 7:30 PM IST"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">7. Expected Audience Size</Label>
            <Input
              value={expectedAudienceSize}
              onChange={(e) => setExpectedAudienceSize(e.target.value)}
              placeholder="e.g., 2,000+ live viewers"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">8. Target Audience / Location</Label>
            <Input
              value={targetAudienceLocation}
              onChange={(e) => setTargetAudienceLocation(e.target.value)}
              placeholder="e.g., Mumbai, Delhi NCR, Age 20–35"
              className="h-9 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">9. Campaign Objective *</Label>
            <Select value={campaignObjective} onValueChange={setCampaignObjective}>
              <SelectTrigger className="h-9 text-xs">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {LIVE_STREAM_OBJECTIVES.map((obj) => (
                  <SelectItem key={obj} value={obj} className="text-xs">
                    {obj}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {campaignObjective === 'Other' && (
            <div className="space-y-1.5">
              <Label className="text-xs">Specify Objective</Label>
              <Input
                value={otherObjective}
                onChange={(e) => setOtherObjective(e.target.value)}
                placeholder="Describe your campaign objective"
                className="h-9 text-xs"
              />
            </div>
          )}
        </div>
      </div>

      {/* SECTION B – PARTICIPANTS (Dynamically Conditional on Selected Format) */}
      <div className="rounded-xl border border-border p-4 sm:p-5 space-y-4 bg-muted/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Users className="h-4 w-4 text-primary" />
            Section B – Participants
          </h3>
          <Badge variant="secondary" className="text-[11px]">
            Format: {streamingFormat}
          </Badge>
        </div>

        {/* 1. Influencer Profile Live */}
        {streamingFormat === 'Influencer Profile Live' && (
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-background border border-border text-xs flex items-center justify-between">
              <span className="text-muted-foreground">Primary Host</span>
              <span className="font-semibold text-foreground">{influencerName} (Influencer Account)</span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-background border border-border">
              <Label htmlFor="inf-guest-toggle" className="text-xs font-medium cursor-pointer">
                Additional Guest Required?
              </Label>
              <Switch
                id="inf-guest-toggle"
                checked={Boolean(participants.additionalGuestRequired)}
                onCheckedChange={(v) => setParticipants((p) => ({ ...p, additionalGuestRequired: v }))}
              />
            </div>
            {participants.additionalGuestRequired && (
              <div className="space-y-1.5">
                <Label className="text-xs">Guest Name, Role &amp; Profile Link</Label>
                <Textarea
                  rows={2}
                  value={participants.guestDetails || ''}
                  onChange={(e) => setParticipants((p) => ({ ...p, guestDetails: e.target.value }))}
                  placeholder="Enter guest name, title, and social profile URL..."
                  className="text-xs"
                />
              </div>
            )}
          </div>
        )}

        {/* 2. Business Profile Live */}
        {streamingFormat === 'Business Profile Live' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Business Representative Name *</Label>
                <Input
                  value={participants.businessRepName || ''}
                  onChange={(e) => setParticipants((p) => ({ ...p, businessRepName: e.target.value }))}
                  placeholder="e.g., Rahul Sharma (Brand Head)"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Business Streaming Account / Channel URL</Label>
                <Input
                  value={participants.businessStreamingChannel || ''}
                  onChange={(e) =>
                    setParticipants((p) => ({ ...p, businessStreamingChannel: e.target.value }))
                  }
                  placeholder="https://instagram.com/yourbrand (Public URL only)"
                  className="h-9 text-xs"
                />
              </div>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-background border border-border">
              <Label htmlFor="biz-rep-toggle" className="text-xs font-medium cursor-pointer">
                Business Representative Participation Required on Stream?
              </Label>
              <Switch
                id="biz-rep-toggle"
                checked={Boolean(participants.businessRepParticipationRequired)}
                onCheckedChange={(v) =>
                  setParticipants((p) => ({ ...p, businessRepParticipationRequired: v }))
                }
              />
            </div>
            <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 text-amber-600 shrink-0" />
              Security Note: Never enter or share social media passwords. Streaming is hosted directly via official platform co-host/live tools.
            </p>
          </div>
        )}

        {/* 3. Collaborative Live (Both Accounts) */}
        {streamingFormat === 'Collaborative Live (Both Accounts)' && (
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-background border border-border text-xs">
              Co-hosted jointly by <strong>{influencerName}</strong> and your business representative.
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Business Co-Host / Representative Name</Label>
                <Input
                  value={participants.collabBusinessRepName || ''}
                  onChange={(e) =>
                    setParticipants((p) => ({ ...p, collabBusinessRepName: e.target.value }))
                  }
                  placeholder="e.g., Founder / Brand Manager"
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Number of Additional Guest Participants</Label>
                <Input
                  type="number"
                  min={0}
                  max={10}
                  value={participants.additionalGuestCount || 0}
                  onChange={(e) =>
                    setParticipants((p) => ({
                      ...p,
                      additionalGuestCount: Math.max(0, Number(e.target.value) || 0),
                    }))
                  }
                  className="h-9 text-xs"
                />
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Guest Names &amp; Profile Links</Label>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 text-xs gap-1"
                  onClick={() => {
                    const nextGuest: LiveStreamGuestItem = {
                      id: `g-${Date.now()}`,
                      name: '',
                      profileLink: '',
                    };
                    setParticipants((p) => ({
                      ...p,
                      guests: [...(p.guests || []), nextGuest],
                    }));
                  }}
                >
                  <Plus className="h-3 w-3" /> Add Guest
                </Button>
              </div>
              {(participants.guests || []).map((g) => (
                <div key={g.id} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <Input
                    className="sm:col-span-5 h-8 text-xs"
                    placeholder="Guest full name"
                    value={g.name}
                    onChange={(e) =>
                      setParticipants((p) => ({
                        ...p,
                        guests: (p.guests || []).map((item) =>
                          item.id === g.id ? { ...item, name: e.target.value } : item
                        ),
                      }))
                    }
                  />
                  <Input
                    className="sm:col-span-6 h-8 text-xs"
                    placeholder="https://instagram.com/guest"
                    value={g.profileLink}
                    onChange={(e) =>
                      setParticipants((p) => ({
                        ...p,
                        guests: (p.guests || []).map((item) =>
                          item.id === g.id ? { ...item, profileLink: e.target.value } : item
                        ),
                      }))
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() =>
                      setParticipants((p) => ({
                        ...p,
                        guests: (p.guests || []).filter((item) => item.id !== g.id),
                      }))
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Multi-Influencer Live */}
        {streamingFormat === 'Multi-Influencer Live' && (
          <div className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Total Influencers Required</Label>
                <Input
                  type="number"
                  min={2}
                  max={10}
                  value={participants.influencersRequiredCount || 2}
                  onChange={(e) =>
                    setParticipants((p) => ({
                      ...p,
                      influencersRequiredCount: Math.max(2, Number(e.target.value) || 2),
                    }))
                  }
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Main Host Selection</Label>
                <Input
                  value={participants.mainHostSelection || influencerName}
                  onChange={(e) => setParticipants((p) => ({ ...p, mainHostSelection: e.target.value }))}
                  placeholder="Primary stream host"
                  className="h-9 text-xs"
                />
              </div>
            </div>

            {/* Search & select additional influencers */}
            <div className="space-y-2">
              <Label className="text-xs font-semibold">Search &amp; Select Additional Influencers</Label>
              <div className="relative">
                <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={influencerSearchQuery}
                  onChange={(e) => setInfluencerSearchQuery(e.target.value)}
                  placeholder="Search creators by name or @handle..."
                  className="pl-8 h-8 text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {filteredDirectoryInfluencers.map((inf) => {
                  const chosen = (participants.selectedAdditionalInfluencers || []).some((x) => x.id === inf.id);
                  return (
                    <button
                      key={inf.id}
                      type="button"
                      onClick={() =>
                        setParticipants((p) => {
                          const list = p.selectedAdditionalInfluencers || [];
                          return {
                            ...p,
                            selectedAdditionalInfluencers: chosen
                              ? list.filter((x) => x.id !== inf.id)
                              : [...list, inf],
                          };
                        })
                      }
                      className={`px-2.5 py-1.5 rounded-lg border text-xs flex items-center gap-1.5 transition-colors ${
                        chosen
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-foreground border-border hover:bg-muted'
                      }`}
                    >
                      {chosen && <Check className="h-3 w-3" />}
                      <span>{inf.name}</span>
                      <span className="opacity-75 text-[10px]">{inf.handle}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs">Additional Influencer Profile Links</Label>
                <Textarea
                  rows={2}
                  value={participants.additionalInfluencerLinks || ''}
                  onChange={(e) =>
                    setParticipants((p) => ({ ...p, additionalInfluencerLinks: e.target.value }))
                  }
                  placeholder="Paste any external influencer profile URLs..."
                  className="text-xs"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Participant Roles</Label>
                <Textarea
                  rows={2}
                  value={participants.participantRoles || ''}
                  onChange={(e) => setParticipants((p) => ({ ...p, participantRoles: e.target.value }))}
                  placeholder="e.g., Host leads Q&A, Co-hosts demo product variants"
                  className="text-xs"
                />
              </div>
            </div>
          </div>
        )}

        {/* 5. Offline / Studio Live */}
        {streamingFormat === 'Offline / Studio Live' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Event Location / City *</Label>
              <Input
                value={participants.eventLocation || ''}
                onChange={(e) => setParticipants((p) => ({ ...p, eventLocation: e.target.value }))}
                placeholder="e.g., Lower Parel, Mumbai"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Event Date &amp; Reporting Time</Label>
              <Input
                value={participants.eventDateTime || ''}
                onChange={(e) => setParticipants((p) => ({ ...p, eventDateTime: e.target.value }))}
                placeholder="e.g., 20 Dec 2026, Reporting 5:30 PM"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">Full Venue Address *</Label>
              <Input
                value={participants.venueAddress || ''}
                onChange={(e) => setParticipants((p) => ({ ...p, venueAddress: e.target.value }))}
                placeholder="Studio / Store complete address & landmark"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Number of Cameras / Presenters</Label>
              <Input
                value={participants.camerasOrPresentersCount || ''}
                onChange={(e) =>
                  setParticipants((p) => ({ ...p, camerasOrPresentersCount: e.target.value }))
                }
                placeholder="e.g., 2 Cameras, 1 Host + 1 Brand Presenter"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Travel &amp; Accommodation Requirements</Label>
              <Input
                value={participants.travelAccommodationRequirements || ''}
                onChange={(e) =>
                  setParticipants((p) => ({ ...p, travelAccommodationRequirements: e.target.value }))
                }
                placeholder="e.g., Local cab reimbursed / Flight & hotel covered"
                className="h-9 text-xs"
              />
            </div>
            <div className="space-y-1.5 sm:col-span-2">
              <Label className="text-xs">Production Requirements</Label>
              <Textarea
                rows={2}
                value={participants.productionRequirements || ''}
                onChange={(e) =>
                  setParticipants((p) => ({ ...p, productionRequirements: e.target.value }))
                }
                placeholder="Lighting, lapel mics, green screen, live switcher, Wi-Fi bandwidth..."
                className="text-xs"
              />
            </div>
          </div>
        )}
      </div>

      {/* SECTION C – PRODUCTS TO PROMOTE */}
      <div className="rounded-xl border border-border p-4 sm:p-5 space-y-4 bg-muted/10">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
            <Package className="h-4 w-4 text-primary" />
            Section C – Products to Promote ({products.length})
          </h3>
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-8 text-xs gap-1"
            onClick={() => setProducts((prev) => [...prev, createEmptyProduct()])}
          >
            <Plus className="h-3.5 w-3.5" /> Add Product
          </Button>
        </div>

        <div className="space-y-4">
          {products.map((prod, idx) => (
            <div key={prod.id} className="rounded-xl border border-border bg-background p-4 space-y-3">
              <div className="flex items-center justify-between">
                <Badge variant="secondary" className="text-xs">
                  Product #{idx + 1}
                </Badge>
                {products.length > 1 && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 text-xs text-muted-foreground hover:text-destructive gap-1"
                    onClick={() => setProducts((prev) => prev.filter((p) => p.id !== prod.id))}
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Remove
                  </Button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <Label className="text-[11px]">Product Name</Label>
                  <Input
                    value={prod.name}
                    onChange={(e) => updateProduct(prod.id, { name: e.target.value })}
                    placeholder="e.g., Vitamin-C Glow Serum"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Product Category</Label>
                  <Input
                    value={prod.category}
                    onChange={(e) => updateProduct(prod.id, { category: e.target.value })}
                    placeholder="e.g., Skincare / Electronics"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Product Image URL or Upload</Label>
                  <div className="flex gap-1.5">
                    <Input
                      value={prod.imageUrl}
                      onChange={(e) => updateProduct(prod.id, { imageUrl: e.target.value })}
                      placeholder="https://..."
                      className="h-8 text-xs"
                    />
                    <label className="px-2.5 h-8 rounded-md border border-input bg-muted/40 hover:bg-muted flex items-center cursor-pointer text-[11px] shrink-0">
                      <Upload className="h-3.5 w-3.5" />
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          updateProduct(prod.id, {
                            imageFileName: file.name,
                            imageUrl: URL.createObjectURL(file),
                          });
                        }}
                      />
                    </label>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Regular Price (₹)</Label>
                  <Input
                    value={prod.price}
                    onChange={(e) => updateProduct(prod.id, { price: e.target.value })}
                    placeholder="e.g., 1499"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Promotional / Discounted Price (₹)</Label>
                  <Input
                    value={prod.promoPrice}
                    onChange={(e) => updateProduct(prod.id, { promoPrice: e.target.value })}
                    placeholder="e.g., 999"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Product Purchase URL</Label>
                  <Input
                    value={prod.purchaseUrl}
                    onChange={(e) => updateProduct(prod.id, { purchaseUrl: e.target.value })}
                    placeholder="https://store.com/product"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2 lg:col-span-3">
                  <Label className="text-[11px]">Product Description</Label>
                  <Input
                    value={prod.description}
                    onChange={(e) => updateProduct(prod.id, { description: e.target.value })}
                    placeholder="Brief description of what the product does"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-[11px]">Special Selling Points / USPs</Label>
                  <Input
                    value={prod.sellingPoints}
                    onChange={(e) => updateProduct(prod.id, { sellingPoints: e.target.value })}
                    placeholder="e.g., Dermatologist tested, 24h hydration, Made in India"
                    className="h-8 text-xs"
                  />
                </div>
                <div className="flex items-center justify-between p-2.5 rounded-lg border border-border bg-muted/20">
                  <Label htmlFor={`demo-${prod.id}`} className="text-[11px] font-medium cursor-pointer">
                    Live Demo Required?
                  </Label>
                  <Switch
                    id={`demo-${prod.id}`}
                    checked={prod.demoRequired}
                    onCheckedChange={(v) => updateProduct(prod.id, { demoRequired: v })}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* SECTION D – ADVERTISEMENTS AND PROMOTIONS */}
      <div className="rounded-xl border border-border p-4 sm:p-5 space-y-4 bg-muted/10">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-primary" />
          Section D – Advertisements and Promotions
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center justify-between p-3 rounded-lg bg-background border border-border">
            <Label htmlFor="promo-banner-sw" className="text-xs font-medium cursor-pointer">
              1. Promotional Banner Required?
            </Label>
            <Switch
              id="promo-banner-sw"
              checked={advertisements.promotionalBannerRequired}
              onCheckedChange={(v) =>
                setAdvertisements((a) => ({ ...a, promotionalBannerRequired: v }))
              }
            />
          </div>
          <div className="flex items-center justify-between p-3 rounded-lg bg-background border border-border">
            <Label htmlFor="ad-display-sw" className="text-xs font-medium cursor-pointer">
              2. Advertisement Display Required?
            </Label>
            <Switch
              id="ad-display-sw"
              checked={advertisements.adDisplayRequired}
              onCheckedChange={(v) => setAdvertisements((a) => ({ ...a, adDisplayRequired: v }))}
            />
          </div>
        </div>

        {(advertisements.promotionalBannerRequired || advertisements.adDisplayRequired) && (
          <div className="space-y-4 pt-1">
            <div className="space-y-2">
              <Label className="text-xs font-semibold">3. Advertisement Type (Multi-Select)</Label>
              <div className="flex flex-wrap gap-2">
                {LIVE_STREAM_AD_TYPES.map((t) => {
                  const active = advertisements.adTypes.includes(t);
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => toggleAdType(t)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                        active
                          ? 'bg-primary text-primary-foreground border-primary'
                          : 'bg-background text-foreground border-border hover:bg-muted'
                      }`}
                    >
                      {t}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs font-semibold">4. Upload Advertisement Creatives (Multiple)</Label>
              <label className="flex items-center justify-center gap-2 border-2 border-dashed border-border rounded-lg p-3.5 bg-background hover:bg-muted/30 cursor-pointer text-xs text-muted-foreground">
                <Upload className="h-4 w-4 text-primary" />
                <span>Upload banners, overlays, or promotional videos</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/*,.pdf"
                  className="hidden"
                  onChange={(e) => {
                    const list = e.target.files;
                    if (!list) return;
                    const added = Array.from(list).map((f) => ({
                      name: f.name,
                      size: `${Math.max(1, Math.round(f.size / 1024))} KB`,
                      type: f.type || 'file',
                    }));
                    setAdvertisements((a) => ({
                      ...a,
                      creativeFiles: [...a.creativeFiles, ...added],
                    }));
                    e.target.value = '';
                  }}
                />
              </label>
              {advertisements.creativeFiles.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {advertisements.creativeFiles.map((cf, idx) => (
                    <Badge key={idx} variant="secondary" className="text-[11px] gap-1.5">
                      {cf.name} ({cf.size})
                      <button
                        type="button"
                        onClick={() =>
                          setAdvertisements((a) => ({
                            ...a,
                            creativeFiles: a.creativeFiles.filter((_, i) => i !== idx),
                          }))
                        }
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px]">5. Advertisement Display Frequency</Label>
                <Input
                  value={advertisements.displayFrequency}
                  onChange={(e) => setAdvertisements((a) => ({ ...a, displayFrequency: e.target.value }))}
                  placeholder="e.g., Every 10 minutes / 3 callouts"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">6. Preferred Display Timing</Label>
                <Input
                  value={advertisements.preferredDisplayTiming}
                  onChange={(e) =>
                    setAdvertisements((a) => ({ ...a, preferredDisplayTiming: e.target.value }))
                  }
                  placeholder="e.g., Opening 5 min & closing CTA"
                  className="h-8 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">7. Discount Code</Label>
                <Input
                  value={advertisements.discountCode}
                  onChange={(e) => setAdvertisements((a) => ({ ...a, discountCode: e.target.value }))}
                  placeholder="e.g., LIVE20"
                  className="h-8 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <Label className="text-[11px]">8. Offer Start</Label>
                  <Input
                    type="date"
                    value={advertisements.offerStartDate}
                    onChange={(e) => setAdvertisements((a) => ({ ...a, offerStartDate: e.target.value }))}
                    className="h-8 text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <Label className="text-[11px]">Offer End</Label>
                  <Input
                    type="date"
                    value={advertisements.offerEndDate}
                    onChange={(e) => setAdvertisements((a) => ({ ...a, offerEndDate: e.target.value }))}
                    className="h-8 text-xs"
                  />
                </div>
              </div>
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-[11px]">9. Special Promotional Instructions</Label>
                <Textarea
                  rows={2}
                  value={advertisements.specialPromotionalInstructions}
                  onChange={(e) =>
                    setAdvertisements((a) => ({ ...a, specialPromotionalInstructions: e.target.value }))
                  }
                  placeholder="Callout script, pinned comment text, offer disclaimer..."
                  className="text-xs"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* SECTION E – LIVE SHOPPING AND AUDIENCE INTERACTION */}
      <div className="rounded-xl border border-border p-4 sm:p-5 space-y-3 bg-muted/10">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <ShoppingBag className="h-4 w-4 text-primary" />
          Section E – Live Shopping and Audience Interaction
        </h3>
        <div className="flex flex-wrap gap-2">
          {LIVE_STREAM_INTERACTIVE_OPTIONS.map((opt) => {
            const active = interactiveFeatures.includes(opt);
            return (
              <button
                key={opt}
                type="button"
                onClick={() => toggleInteractive(opt)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors inline-flex items-center gap-1.5 ${
                  active
                    ? 'bg-primary text-primary-foreground border-primary shadow-2xs'
                    : 'bg-background text-foreground border-border hover:bg-muted'
                }`}
              >
                {active && <Check className="h-3 w-3" />}
                {opt}
              </button>
            );
          })}
        </div>
      </div>

      {/* SECTION F – ADDITIONAL REQUIREMENTS */}
      <div className="rounded-xl border border-border p-4 sm:p-5 space-y-4 bg-muted/10">
        <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
          <FileText className="h-4 w-4 text-primary" />
          Section F – Additional Requirements
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs">Campaign Brief *</Label>
            <Textarea
              rows={3}
              value={additionalReq.campaignBrief}
              onChange={(e) => setAdditionalReq((r) => ({ ...r, campaignBrief: e.target.value }))}
              placeholder="Explain the core story, target customer, and what you want viewers to remember..."
              className="text-xs"
              required
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Key Talking Points</Label>
            <Textarea
              rows={2}
              value={additionalReq.keyTalkingPoints}
              onChange={(e) => setAdditionalReq((r) => ({ ...r, keyTalkingPoints: e.target.value }))}
              placeholder="Bullet points the host should cover live..."
              className="text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Brand Guidelines</Label>
            <Textarea
              rows={2}
              value={additionalReq.brandGuidelines}
              onChange={(e) => setAdditionalReq((r) => ({ ...r, brandGuidelines: e.target.value }))}
              placeholder="Tone of voice, pronunciation, do's & don'ts..."
              className="text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Reference Videos (URLs)</Label>
            <Input
              value={additionalReq.referenceVideos}
              onChange={(e) => setAdditionalReq((r) => ({ ...r, referenceVideos: e.target.value }))}
              placeholder="https://youtube.com/... or Instagram Reel links"
              className="h-9 text-xs"
            />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs">Additional Instructions</Label>
            <Input
              value={additionalReq.additionalInstructions}
              onChange={(e) =>
                setAdditionalReq((r) => ({ ...r, additionalInstructions: e.target.value }))
              }
              placeholder="Any rehearsal timing, shipping notes, or reminders"
              className="h-9 text-xs"
            />
          </div>
          <div className="space-y-1.5 sm:col-span-2">
            <Label className="text-xs">File Attachments</Label>
            <label className="flex items-center justify-center gap-2 border-2 border-dashed border-border rounded-lg p-3 bg-background hover:bg-muted/30 cursor-pointer text-xs text-muted-foreground">
              <Upload className="h-4 w-4 text-primary" />
              <span>Attach run-of-show PDF, script, or brand deck</span>
              <input
                type="file"
                multiple
                className="hidden"
                onChange={(e) => {
                  const list = e.target.files;
                  if (!list) return;
                  const added = Array.from(list).map((f) => ({
                    name: f.name,
                    size: `${Math.max(1, Math.round(f.size / 1024))} KB`,
                    type: f.type || 'file',
                  }));
                  setAdditionalReq((r) => ({ ...r, attachments: [...r.attachments, ...added] }));
                  e.target.value = '';
                }}
              />
            </label>
            {additionalReq.attachments.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {additionalReq.attachments.map((att, idx) => (
                  <Badge key={idx} variant="outline" className="text-[11px] gap-1.5">
                    {att.name} ({att.size})
                    <button
                      type="button"
                      onClick={() =>
                        setAdditionalReq((r) => ({
                          ...r,
                          attachments: r.attachments.filter((_, i) => i !== idx),
                        }))
                      }
                    >
                      ×
                    </button>
                  </Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Action Footer: Save Draft + Submit Live Stream Request */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
        <Button type="button" variant="outline" onClick={handleSaveDraft} className="gap-1.5 text-xs">
          <Save className="h-4 w-4" />
          Save Draft
        </Button>

        <Button type="submit" disabled={isSubmitting} className="gap-2 px-6 font-semibold">
          <Sparkles className="h-4 w-4" />
          {isSubmitting ? 'Sending Live Stream Request...' : 'Send Live Stream Order Request'}
        </Button>
      </div>
    </form>
  );
};

export default LiveStreamOrderTab;
