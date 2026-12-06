import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Plus, Send, Save, Trash2 } from 'lucide-react';
import {
  CAMPAIGN_CATEGORIES,
  CAMPAIGN_PLATFORMS,
  COLLABORATION_TYPES,
  DELIVERABLE_TYPES,
  INFLUENCER_TIERS,
  formatCampaignBudget,
  getCollaborationTypeLabel,
  type CampaignDeliverable,
  type CampaignType,
  type CompensationType,
} from '@/types/marketplace';
import {
  useCampaignDetail,
  useCreateCampaign,
  useOwnBrandProfile,
  useUpdateCampaign,
} from '@/hooks/useMarketplace';
import { cn } from '@/lib/utils';

const STEPS = [
  { num: 1, label: 'Basic Info' },
  { num: 2, label: 'Collaboration' },
  { num: 3, label: 'Requirements' },
  { num: 4, label: 'Timeline' },
  { num: 5, label: 'Settings' },
  { num: 6, label: 'Review & Publish' },
];

const toDateInput = (iso?: string | null) => {
  if (!iso) return '';
  try {
    return new Date(iso).toISOString().slice(0, 10);
  } catch {
    return '';
  }
};

const CreateEditCampaignPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const isEditing = Boolean(id);
  const navigate = useNavigate();

  const { data: ownBrand } = useOwnBrandProfile();
  const { data: existingCampaign } = useCampaignDetail(id);
  const createMutation = useCreateCampaign();
  const updateMutation = useUpdateCampaign();

  const [step, setStep] = useState(1);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Step 1: Basic Info
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<string>('Fashion');
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [objective, setObjective] = useState('');
  const [brandExpectations, setBrandExpectations] = useState('');
  const [productServiceDetails, setProductServiceDetails] = useState('');
  const [targetAudience, setTargetAudience] = useState('');
  const [instructions, setInstructions] = useState('');

  // Step 2: Collaboration Details
  const [campaignType, setCampaignType] = useState<CampaignType>('paid');
  const [platforms, setPlatforms] = useState<string[]>(['instagram']);
  const [deliverables, setDeliverables] = useState<CampaignDeliverable[]>([
    { type: 'Instagram Reel', count: 1, platform: 'instagram', description: '' },
  ]);
  const [contentGuidelines, setContentGuidelines] = useState('');
  const [compensationType, setCompensationType] = useState<CompensationType>('fixed');
  const [budgetMin, setBudgetMin] = useState('5000');
  const [budgetMax, setBudgetMax] = useState('10000');
  const [paymentTerms, setPaymentTerms] = useState('50% upon draft approval, 50% after publishing');

  // Step 3: Influencer Requirements
  const [influencerCategories, setInfluencerCategories] = useState<string[]>(['Micro', 'Mid-tier']);
  const [minFollowers, setMinFollowers] = useState('10000');
  const [maxFollowers, setMaxFollowers] = useState('');
  const [minEngagementRate, setMinEngagementRate] = useState('2.5');
  const [preferredNiches, setPreferredNiches] = useState('');
  const [preferredLanguages, setPreferredLanguages] = useState('English, Hindi');
  const [audienceLocations, setAudienceLocations] = useState('Pan India');
  const [creatorLocations, setCreatorLocations] = useState('');
  const [demographics, setDemographics] = useState('');
  const [otherCriteria, setOtherCriteria] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [isRemote, setIsRemote] = useState(true);
  const [isPanIndia, setIsPanIndia] = useState(true);

  // Step 4: Timeline
  const [applicationStart, setApplicationStart] = useState(new Date().toISOString().slice(0, 10));
  const [applicationDeadline, setApplicationDeadline] = useState(
    new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  );
  const [campaignStart, setCampaignStart] = useState('');
  const [contentSubmissionDeadline, setContentSubmissionDeadline] = useState('');
  const [publishingDeadline, setPublishingDeadline] = useState('');
  const [campaignEnd, setCampaignEnd] = useState('');

  // Step 5: Additional Settings
  const [requiredInfluencerCount, setRequiredInfluencerCount] = useState('5');
  const [allowFeeNegotiation, setAllowFeeNegotiation] = useState(false);
  const [allowAllEligible, setAllowAllEligible] = useState(true);
  const [enableAutoRecommendations, setEnableAutoRecommendations] = useState(true);
  const [showApplicantCount, setShowApplicantCount] = useState(true);
  const [enableAffiliateTracking, setEnableAffiliateTracking] = useState(false);
  const [termsAndConditions, setTermsAndConditions] = useState('');

  useEffect(() => {
    if (isEditing && existingCampaign) {
      setTitle(existingCampaign.title);
      setDescription(existingCampaign.description);
      setCategory(existingCampaign.category);
      setCoverImageUrl(existingCampaign.cover_image_url || '');
      setObjective(existingCampaign.objective || '');
      setBrandExpectations(existingCampaign.brand_expectations || '');
      setProductServiceDetails(existingCampaign.product_service_details || '');
      setTargetAudience(existingCampaign.target_audience || '');
      setInstructions(existingCampaign.instructions || '');
      setCampaignType(existingCampaign.campaign_type);
      setPlatforms(existingCampaign.platforms.length ? existingCampaign.platforms : ['instagram']);
      setDeliverables(
        existingCampaign.deliverables.length
          ? existingCampaign.deliverables
          : [{ type: 'Instagram Reel', count: 1, platform: 'instagram', description: '' }]
      );
      setContentGuidelines(existingCampaign.content_guidelines || '');
      setCompensationType(existingCampaign.compensation_type);
      setBudgetMin(String(existingCampaign.budget_min));
      setBudgetMax(String(existingCampaign.budget_max));
      setPaymentTerms(existingCampaign.payment_terms || '');
      setInfluencerCategories(existingCampaign.creator_requirements.influencer_categories || []);
      setMinFollowers(
        existingCampaign.creator_requirements.min_followers != null
          ? String(existingCampaign.creator_requirements.min_followers)
          : ''
      );
      setMaxFollowers(
        existingCampaign.creator_requirements.max_followers != null
          ? String(existingCampaign.creator_requirements.max_followers)
          : ''
      );
      setMinEngagementRate(
        existingCampaign.creator_requirements.min_engagement_rate != null
          ? String(existingCampaign.creator_requirements.min_engagement_rate)
          : ''
      );
      setPreferredNiches((existingCampaign.creator_requirements.niches || []).join(', '));
      setPreferredLanguages((existingCampaign.creator_requirements.languages || []).join(', '));
      setAudienceLocations((existingCampaign.creator_requirements.audience_locations || []).join(', '));
      setCreatorLocations((existingCampaign.creator_requirements.creator_locations || []).join(', '));
      setDemographics(existingCampaign.creator_requirements.demographics || '');
      setOtherCriteria(existingCampaign.creator_requirements.other_criteria || '');
      setCity(existingCampaign.city || '');
      setStateName(existingCampaign.state || '');
      setIsRemote(existingCampaign.is_remote);
      setIsPanIndia(existingCampaign.is_pan_india);
      setApplicationStart(toDateInput(existingCampaign.application_start));
      setApplicationDeadline(toDateInput(existingCampaign.application_deadline));
      setCampaignStart(toDateInput(existingCampaign.campaign_start));
      setContentSubmissionDeadline(toDateInput(existingCampaign.content_submission_deadline));
      setPublishingDeadline(toDateInput(existingCampaign.publishing_deadline));
      setCampaignEnd(toDateInput(existingCampaign.campaign_end));
      setRequiredInfluencerCount(String(existingCampaign.required_influencer_count));
      setAllowFeeNegotiation(existingCampaign.allow_fee_negotiation);
      setAllowAllEligible(existingCampaign.allow_all_eligible);
      setEnableAutoRecommendations(existingCampaign.enable_auto_recommendations);
      setShowApplicantCount(existingCampaign.show_applicant_count);
      setEnableAffiliateTracking(existingCampaign.enable_affiliate_tracking);
      setTermsAndConditions(existingCampaign.terms_and_conditions || '');
    }
  }, [isEditing, existingCampaign]);

  const toggleItem = (list: string[], value: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  const validateStep = (targetStep: number): boolean => {
    setErrorMsg(null);
    if (targetStep === 1) {
      if (title.trim().length < 3) {
        setErrorMsg('Please enter a campaign title (at least 3 characters).');
        return false;
      }
      if (description.trim().length < 10) {
        setErrorMsg('Please provide a campaign description (at least 10 characters).');
        return false;
      }
    }
    if (targetStep === 2) {
      if (platforms.length === 0) {
        setErrorMsg('Please select at least one social media platform.');
        return false;
      }
      const bMin = Number(budgetMin) || 0;
      const bMax = Number(budgetMax) || bMin;
      if (bMin < 0 || bMax < bMin) {
        setErrorMsg('Maximum budget must be greater than or equal to minimum budget.');
        return false;
      }
    }
    if (targetStep === 4) {
      if (!applicationDeadline) {
        setErrorMsg('Please set an application closing date.');
        return false;
      }
      if (applicationStart && applicationDeadline < applicationStart) {
        setErrorMsg('Application closing date must be on or after the opening date.');
        return false;
      }
      if (campaignStart && campaignEnd && campaignEnd < campaignStart) {
        setErrorMsg('Campaign end date must be on or after the start date.');
        return false;
      }
    }
    if (targetStep === 5) {
      if (!requiredInfluencerCount || Number(requiredInfluencerCount) < 1) {
        setErrorMsg('Number of required influencers must be at least 1.');
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((s) => Math.min(6, s + 1));
  };

  const handleSaveCampaign = async (targetStatus: 'draft' | 'pending_approval' | 'active') => {
    for (const s of [1, 2, 4, 5]) {
      if (!validateStep(s)) {
        setStep(s);
        return;
      }
    }

    const bMin = compensationType === 'barter' ? 0 : Number(budgetMin) || 0;
    const bMax = compensationType === 'barter' ? 0 : Math.max(bMin, Number(budgetMax) || bMin);
    const location = [city.trim(), stateName.trim()].filter(Boolean).join(', ');

    const payload = {
      title: title.trim(),
      description: description.trim(),
      objective: objective.trim() || undefined,
      brand_expectations: brandExpectations.trim() || undefined,
      product_service_details: productServiceDetails.trim() || undefined,
      target_audience: targetAudience.trim() || undefined,
      instructions: instructions.trim() || undefined,
      category,
      campaign_type: campaignType,
      cover_image_url: coverImageUrl.trim() || undefined,
      platforms,
      deliverables: deliverables.filter((d) => d.type.trim()),
      content_guidelines: contentGuidelines.trim() || undefined,
      compensation_type: compensationType,
      budget_min: bMin,
      budget_max: bMax,
      payment_terms: paymentTerms.trim() || undefined,
      creator_requirements: {
        influencer_categories: influencerCategories,
        min_followers: minFollowers ? Number(minFollowers) : null,
        max_followers: maxFollowers ? Number(maxFollowers) : null,
        min_engagement_rate: minEngagementRate ? Number(minEngagementRate) : null,
        niches: preferredNiches.split(',').map((s) => s.trim()).filter(Boolean),
        languages: preferredLanguages.split(',').map((s) => s.trim()).filter(Boolean),
        audience_locations: audienceLocations.split(',').map((s) => s.trim()).filter(Boolean),
        creator_locations: creatorLocations.split(',').map((s) => s.trim()).filter(Boolean),
        demographics: demographics.trim() || undefined,
        other_criteria: otherCriteria.trim() || undefined,
      },
      location: location || (isPanIndia ? 'Pan India' : undefined),
      city: city.trim() || undefined,
      state: stateName.trim() || undefined,
      is_remote: isRemote,
      is_pan_india: isPanIndia,
      application_start: applicationStart ? new Date(applicationStart).toISOString() : new Date().toISOString(),
      application_deadline: new Date(`${applicationDeadline}T23:59:59`).toISOString(),
      campaign_start: campaignStart ? new Date(campaignStart).toISOString() : null,
      content_submission_deadline: contentSubmissionDeadline ? new Date(contentSubmissionDeadline).toISOString() : null,
      publishing_deadline: publishingDeadline ? new Date(publishingDeadline).toISOString() : null,
      campaign_end: campaignEnd ? new Date(campaignEnd).toISOString() : null,
      required_influencer_count: Number(requiredInfluencerCount) || 1,
      allow_fee_negotiation: allowFeeNegotiation,
      allow_all_eligible: allowAllEligible,
      enable_auto_recommendations: enableAutoRecommendations,
      show_applicant_count: showApplicantCount,
      enable_affiliate_tracking: enableAffiliateTracking,
      terms_and_conditions: termsAndConditions.trim() || undefined,
      campaign_status: targetStatus,
    };

    try {
      if (isEditing && id) {
        await updateMutation.mutateAsync({ id, input: payload });
      } else {
        await createMutation.mutateAsync(payload);
      }
      navigate('/business/campaigns');
    } catch {
      // Handled via mutation toast
    }
  };

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto px-4 py-5 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex items-center gap-3">
              <Button variant="outline" size="icon" className="h-9 w-9" onClick={() => navigate('/business/campaigns')}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                  {isEditing ? 'Edit Campaign' : 'Create New Campaign'}
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                  Associated Brand: <span className="font-medium text-foreground">{ownBrand?.company_name || 'Your Business Brand'}</span>
                </p>
              </div>
            </div>

            {/* Stepper */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {STEPS.map((s) => {
                const isDone = step > s.num;
                const isCurrent = step === s.num;
                return (
                  <button
                    key={s.num}
                    type="button"
                    onClick={() => s.num < step && setStep(s.num)}
                    className={cn(
                      'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors',
                      isCurrent && 'border-primary bg-primary/5 text-primary font-semibold',
                      isDone && 'border-emerald-200 bg-emerald-50/50 text-emerald-700 dark:bg-emerald-950/20',
                      !isCurrent && !isDone && 'border-border bg-card text-muted-foreground'
                    )}
                  >
                    <span
                      className={cn(
                        'h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0',
                        isCurrent && 'bg-primary text-primary-foreground',
                        isDone && 'bg-emerald-600 text-white',
                        !isCurrent && !isDone && 'bg-muted text-muted-foreground'
                      )}
                    >
                      {isDone ? <Check className="h-3 w-3" /> : s.num}
                    </span>
                    <span className="truncate">{s.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Step Body */}
            <Card className="border border-border">
              <CardHeader className="pb-4">
                <CardTitle className="text-base sm:text-lg">
                  Step {step}: {STEPS[step - 1].label}
                </CardTitle>
                <CardDescription className="text-xs">
                  {step === 1 && 'Define the core campaign identity, brief, and target audience.'}
                  {step === 2 && 'Specify collaboration type, platforms, deliverables, and compensation.'}
                  {step === 3 && 'Set creator eligibility criteria, niches, and geographic focus.'}
                  {step === 4 && 'Configure application and publishing timelines.'}
                  {step === 5 && 'Control creator slots, fee negotiation, visibility, and terms.'}
                  {step === 6 && 'Review your complete campaign preview before saving or submitting.'}
                </CardDescription>
              </CardHeader>

              <CardContent className="space-y-4">
                {/* STEP 1 */}
                {step === 1 && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5 sm:col-span-2">
                        <Label className="text-xs">Campaign Title *</Label>
                        <Input
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          placeholder="e.g., Festive Skincare Launch Reels Campaign"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Campaign Category *</Label>
                        <Select value={category} onValueChange={setCategory}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {CAMPAIGN_CATEGORIES.map((c) => (
                              <SelectItem key={c} value={c}>{c}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Cover Image URL</Label>
                        <Input
                          value={coverImageUrl}
                          onChange={(e) => setCoverImageUrl(e.target.value)}
                          placeholder="https://images.unsplash.com/..."
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Campaign Description *</Label>
                      <Textarea
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Explain what this campaign is about and what creators will showcase..."
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Campaign Objective</Label>
                        <Input
                          value={objective}
                          onChange={(e) => setObjective(e.target.value)}
                          placeholder="Brand awareness, product launch, app installs..."
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Target Audience</Label>
                        <Input
                          value={targetAudience}
                          onChange={(e) => setTargetAudience(e.target.value)}
                          placeholder="Gen Z & Millennials, Tier 1/2 cities, 18-35"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Product / Service Details</Label>
                      <Textarea
                        rows={2}
                        value={productServiceDetails}
                        onChange={(e) => setProductServiceDetails(e.target.value)}
                        placeholder="Key product USPs, features, or promo codes to mention..."
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Brand Expectations</Label>
                        <Textarea
                          rows={2}
                          value={brandExpectations}
                          onChange={(e) => setBrandExpectations(e.target.value)}
                          placeholder="Tone of voice, lighting, authenticity..."
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Campaign Instructions</Label>
                        <Textarea
                          rows={2}
                          value={instructions}
                          onChange={(e) => setInstructions(e.target.value)}
                          placeholder="Step-by-step instructions, tags, hashtags..."
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* STEP 2 */}
                {step === 2 && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Campaign Type *</Label>
                        <Select value={campaignType} onValueChange={(v) => setCampaignType(v as CampaignType)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {COLLABORATION_TYPES.map((ct) => (
                              <SelectItem key={ct.value} value={ct.value}>{ct.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Compensation Type *</Label>
                        <Select value={compensationType} onValueChange={(v) => setCompensationType(v as CompensationType)}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="fixed">Fixed Budget</SelectItem>
                            <SelectItem value="range">Budget Range</SelectItem>
                            <SelectItem value="barter">Barter / Product Exchange</SelectItem>
                            <SelectItem value="affiliate">Affiliate Commission</SelectItem>
                            <SelectItem value="hybrid">Hybrid (Fee + Commission/Product)</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Social Media Platforms *</Label>
                      <div className="flex flex-wrap gap-2">
                        {CAMPAIGN_PLATFORMS.map((p) => (
                          <Badge
                            key={p.value}
                            variant={platforms.includes(p.value) ? 'default' : 'outline'}
                            className="cursor-pointer py-1.5 px-3 text-xs"
                            onClick={() => toggleItem(platforms, p.value, setPlatforms)}
                          >
                            {p.label}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    {compensationType !== 'barter' && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs">
                            {compensationType === 'fixed' ? 'Offered Budget (₹)' : 'Minimum Budget (₹)'}
                          </Label>
                          <Input
                            type="number"
                            min={0}
                            value={budgetMin}
                            onChange={(e) => {
                              setBudgetMin(e.target.value);
                              if (compensationType === 'fixed') setBudgetMax(e.target.value);
                            }}
                          />
                        </div>
                        {compensationType !== 'fixed' && (
                          <div className="space-y-1.5">
                            <Label className="text-xs">Maximum Budget (₹)</Label>
                            <Input type="number" min={0} value={budgetMax} onChange={(e) => setBudgetMax(e.target.value)} />
                          </div>
                        )}
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <Label className="text-xs">Payment Terms</Label>
                      <Input value={paymentTerms} onChange={(e) => setPaymentTerms(e.target.value)} />
                    </div>

                    {/* Deliverables Builder */}
                    <div className="space-y-2.5 pt-2 border-t border-border">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">Required Deliverables</Label>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className="h-8 text-xs gap-1"
                          onClick={() =>
                            setDeliverables((prev) => [
                              ...prev,
                              { type: 'Instagram Story', count: 1, platform: platforms[0] || 'instagram', description: '' },
                            ])
                          }
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Add Deliverable
                        </Button>
                      </div>
                      {deliverables.map((d, idx) => (
                        <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-end rounded-lg border border-border p-3 bg-muted/20">
                          <div className="sm:col-span-4 space-y-1">
                            <Label className="text-[11px]">Type</Label>
                            <Select
                              value={d.type}
                              onValueChange={(val) =>
                                setDeliverables((prev) => prev.map((row, i) => (i === idx ? { ...row, type: val } : row)))
                              }
                            >
                              <SelectTrigger className="h-9 text-xs"><SelectValue /></SelectTrigger>
                              <SelectContent>
                                {DELIVERABLE_TYPES.map((dt) => (
                                  <SelectItem key={dt} value={dt}>{dt}</SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="sm:col-span-2 space-y-1">
                            <Label className="text-[11px]">Qty</Label>
                            <Input
                              type="number"
                              min={1}
                              className="h-9 text-xs"
                              value={d.count}
                              onChange={(e) =>
                                setDeliverables((prev) =>
                                  prev.map((row, i) => (i === idx ? { ...row, count: Number(e.target.value) || 1 } : row))
                                )
                              }
                            />
                          </div>
                          <div className="sm:col-span-5 space-y-1">
                            <Label className="text-[11px]">Brief / Notes</Label>
                            <Input
                              className="h-9 text-xs"
                              placeholder="e.g., 45-60s vertical video with CTA"
                              value={d.description || ''}
                              onChange={(e) =>
                                setDeliverables((prev) =>
                                  prev.map((row, i) => (i === idx ? { ...row, description: e.target.value } : row))
                                )
                              }
                            />
                          </div>
                          <div className="sm:col-span-1 flex justify-end">
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              className="h-9 w-9 text-muted-foreground hover:text-destructive"
                              disabled={deliverables.length <= 1}
                              onClick={() => setDeliverables((prev) => prev.filter((_, i) => i !== idx))}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5">
                      <Label className="text-xs">Content Guidelines</Label>
                      <Textarea
                        rows={3}
                        value={contentGuidelines}
                        onChange={(e) => setContentGuidelines(e.target.value)}
                        placeholder="Dos and don'ts, required mentions, hashtags, music rights..."
                      />
                    </div>
                  </>
                )}

                {/* STEP 3 */}
                {step === 3 && (
                  <>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Influencer Categories / Tiers</Label>
                      <div className="flex flex-wrap gap-2">
                        {INFLUENCER_TIERS.map((tier) => (
                          <Badge
                            key={tier.value}
                            variant={influencerCategories.includes(tier.value) ? 'default' : 'outline'}
                            className="cursor-pointer py-1.5 px-3 text-xs"
                            onClick={() => toggleItem(influencerCategories, tier.value, setInfluencerCategories)}
                          >
                            {tier.label}
                          </Badge>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Minimum Followers</Label>
                        <Input type="number" min={0} value={minFollowers} onChange={(e) => setMinFollowers(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Maximum Followers (Optional)</Label>
                        <Input type="number" min={0} value={maxFollowers} onChange={(e) => setMaxFollowers(e.target.value)} />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Min. Engagement Rate (%)</Label>
                        <Input type="number" step="0.1" min={0} value={minEngagementRate} onChange={(e) => setMinEngagementRate(e.target.value)} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Preferred Niches (comma-separated)</Label>
                        <Input value={preferredNiches} onChange={(e) => setPreferredNiches(e.target.value)} placeholder="Skincare, Beauty, Lifestyle" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Preferred Languages</Label>
                        <Input value={preferredLanguages} onChange={(e) => setPreferredLanguages(e.target.value)} placeholder="English, Hindi, Tamil" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Audience Locations</Label>
                        <Input value={audienceLocations} onChange={(e) => setAudienceLocations(e.target.value)} placeholder="Pan India, Mumbai, Bengaluru" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Creator Locations</Label>
                        <Input value={creatorLocations} onChange={(e) => setCreatorLocations(e.target.value)} placeholder="Mumbai, Pune" />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Campaign City (for Local discovery)</Label>
                        <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="e.g., Mumbai" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Campaign State</Label>
                        <Input value={stateName} onChange={(e) => setStateName(e.target.value)} placeholder="e.g., Maharashtra" />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-6 pt-1">
                      <div className="flex items-center gap-2">
                        <Switch id="camp-remote" checked={isRemote} onCheckedChange={setIsRemote} />
                        <Label htmlFor="camp-remote" className="text-xs">Remote / Online collaboration</Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch id="camp-panindia" checked={isPanIndia} onCheckedChange={setIsPanIndia} />
                        <Label htmlFor="camp-panindia" className="text-xs">Pan India eligible</Label>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <Label className="text-xs">Required Audience Demographics</Label>
                        <Input value={demographics} onChange={(e) => setDemographics(e.target.value)} placeholder="e.g., 60% Female, Age 18–34" />
                      </div>
                      <div className="space-y-1.5">
                        <Label className="text-xs">Other Eligibility Criteria</Label>
                        <Input value={otherCriteria} onChange={(e) => setOtherCriteria(e.target.value)} placeholder="Public creator account required" />
                      </div>
                    </div>
                  </>
                )}

                {/* STEP 4 */}
                {step === 4 && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <Label className="text-xs">Application Opening Date</Label>
                      <Input type="date" value={applicationStart} onChange={(e) => setApplicationStart(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Application Closing Date *</Label>
                      <Input type="date" value={applicationDeadline} onChange={(e) => setApplicationDeadline(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Campaign Start Date</Label>
                      <Input type="date" value={campaignStart} onChange={(e) => setCampaignStart(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Content Submission Deadline</Label>
                      <Input type="date" value={contentSubmissionDeadline} onChange={(e) => setContentSubmissionDeadline(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Publishing Deadline</Label>
                      <Input type="date" value={publishingDeadline} onChange={(e) => setPublishingDeadline(e.target.value)} />
                    </div>
                    <div className="space-y-1.5">
                      <Label className="text-xs">Campaign End Date</Label>
                      <Input type="date" value={campaignEnd} onChange={(e) => setCampaignEnd(e.target.value)} />
                    </div>
                  </div>
                )}

                {/* STEP 5 */}
                {step === 5 && (
                  <div className="space-y-4">
                    <div className="space-y-1.5 max-w-xs">
                      <Label className="text-xs">Number of Influencers Required *</Label>
                      <Input
                        type="number"
                        min={1}
                        value={requiredInfluencerCount}
                        onChange={(e) => setRequiredInfluencerCount(e.target.value)}
                      />
                    </div>

                    <div className="space-y-3 pt-2 border-t border-border">
                      {[
                        { id: 'neg', label: 'Allow fee negotiation in creator applications', val: allowFeeNegotiation, set: setAllowFeeNegotiation },
                        { id: 'elig', label: 'Allow applications from all eligible creators', val: allowAllEligible, set: setAllowAllEligible },
                        { id: 'rec', label: 'Enable automatic creator recommendations', val: enableAutoRecommendations, set: setEnableAutoRecommendations },
                        { id: 'cnt', label: 'Display applicant count publicly on marketplace cards', val: showApplicantCount, set: setShowApplicantCount },
                        { id: 'aff', label: 'Enable affiliate tracking for this campaign', val: enableAffiliateTracking, set: setEnableAffiliateTracking },
                      ].map((opt) => (
                        <div key={opt.id} className="flex items-center justify-between gap-4">
                          <Label htmlFor={`setting-${opt.id}`} className="text-sm">{opt.label}</Label>
                          <Switch id={`setting-${opt.id}`} checked={opt.val} onCheckedChange={opt.set} />
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1.5 pt-2 border-t border-border">
                      <Label className="text-xs">Terms and Conditions</Label>
                      <Textarea
                        rows={4}
                        value={termsAndConditions}
                        onChange={(e) => setTermsAndConditions(e.target.value)}
                        placeholder="Usage rights, exclusivity window, revision policy, FTC/ASCI disclosure requirements..."
                      />
                    </div>
                  </div>
                )}

                {/* STEP 6: REVIEW & PUBLISH */}
                {step === 6 && (
                  <div className="space-y-4">
                    <div className="rounded-xl border border-border bg-muted/20 p-5 space-y-4">
                      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap gap-1.5 mb-2">
                            <Badge variant="secondary">{category}</Badge>
                            <Badge variant="outline">{getCollaborationTypeLabel(campaignType)}</Badge>
                            {platforms.map((p) => (
                              <Badge key={p} variant="secondary" className="capitalize">{p}</Badge>
                            ))}
                          </div>
                          <h3 className="text-lg font-bold text-foreground">{title}</h3>
                          <p className="text-xs text-muted-foreground mt-1">{description}</p>
                        </div>
                        <div className="sm:text-right shrink-0">
                          <p className="text-xs text-muted-foreground">Budget</p>
                          <p className="text-lg font-bold text-foreground">
                            {formatCampaignBudget({
                              compensation_type: compensationType,
                              budget_min: Number(budgetMin) || 0,
                              budget_max: Number(budgetMax) || Number(budgetMin) || 0,
                            })}
                          </p>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-3 border-t border-border">
                        <div>
                          <span className="text-muted-foreground block">Creator Slots</span>
                          <span className="font-semibold text-foreground">{requiredInfluencerCount} influencers</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block">Apply Deadline</span>
                          <span className="font-semibold text-foreground">{applicationDeadline}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block">Fee Negotiation</span>
                          <span className="font-semibold text-foreground">{allowFeeNegotiation ? 'Allowed' : 'Fixed Offer'}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground block">Deliverables</span>
                          <span className="font-semibold text-foreground">
                            {deliverables.map((d) => `${d.count}× ${d.type}`).join(', ')}
                          </span>
                        </div>
                      </div>
                    </div>

                    {!ownBrand?.can_direct_publish && (
                      <div className="rounded-lg border border-amber-200 bg-amber-50/60 dark:bg-amber-950/20 dark:border-amber-900 p-3 text-xs text-amber-800 dark:text-amber-300">
                        Campaigns require administrator approval before appearing publicly in the Campaign Marketplace.
                        Submit for approval to send it to our moderation queue.
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
                      <Button
                        variant="outline"
                        disabled={isSubmitting}
                        onClick={() => handleSaveCampaign('draft')}
                        className="gap-1.5"
                      >
                        <Save className="h-4 w-4" />
                        Save as Draft
                      </Button>

                      <Button
                        variant={ownBrand?.can_direct_publish ? 'secondary' : 'default'}
                        disabled={isSubmitting}
                        onClick={() => handleSaveCampaign('pending_approval')}
                        className="gap-1.5"
                      >
                        <Send className="h-4 w-4" />
                        Submit for Approval
                      </Button>

                      {ownBrand?.can_direct_publish && (
                        <Button
                          disabled={isSubmitting}
                          onClick={() => handleSaveCampaign('active')}
                          className="gap-1.5"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Publish Now
                        </Button>
                      )}
                    </div>
                  </div>
                )}

                {errorMsg && <p className="text-xs font-medium text-destructive">{errorMsg}</p>}

                {/* Wizard Navigation Footer */}
                {step < 6 && (
                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={step === 1}
                      onClick={() => { setErrorMsg(null); setStep((s) => Math.max(1, s - 1)); }}
                      className="gap-1.5"
                    >
                      <ArrowLeft className="h-4 w-4" />
                      Back
                    </Button>
                    <Button type="button" onClick={handleNext} className="gap-1.5">
                      Next Step
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
      <MobileBottomNav />
    </div>
  );
};

export default CreateEditCampaignPage;
