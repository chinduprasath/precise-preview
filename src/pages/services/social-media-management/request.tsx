import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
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
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  FileText,
  Layers,
  Share2,
  Sparkles,
  Target,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  SMM_BUDGET_BRACKETS,
  SMM_CONTRACT_DURATIONS,
  SMM_INDUSTRIES,
  SMM_OBJECTIVES,
  SMM_PLATFORMS,
  SMM_SERVICES_CATALOG,
  type SmmAttachment,
  type SmmBusinessInfo,
  type SmmObjectivesRequirement,
  type SmmPlatformAccountDetail,
  type SmmRequest,
  type SmmServicesRequirement,
} from '@/types/smm';
import { useSubmitSmmRequest } from '@/hooks/useSmm';
import { SmmStatusBadge } from '@/components/smm/SmmStatusBadge';
import { toast } from '@/hooks/use-toast';

const STEPS = [
  { id: 1, title: 'Business Info', subtitle: 'Company & contact details', icon: Building2 },
  { id: 2, title: 'Social Platforms', subtitle: 'Accounts & URLs', icon: Share2 },
  { id: 3, title: 'Marketing Services', subtitle: 'Scope & conditional needs', icon: Layers },
  { id: 4, title: 'Objectives & Audience', subtitle: 'Goals, tone & KPIs', icon: Target },
  { id: 5, title: 'Budget & Timeline', subtitle: 'Retainer, docs & submit', icon: Calendar },
];

const SmmRequestFormPage: React.FC = () => {
  const navigate = useNavigate();
  const submitMutation = useSubmitSmmRequest();

  const [step, setStep] = useState<number>(1);
  const [submittedRequest, setSubmittedRequest] = useState<SmmRequest | null>(null);

  // Step 1: Business Information
  const [businessInfo, setBusinessInfo] = useState<SmmBusinessInfo>({
    company_name: '',
    contact_name: '',
    email: '',
    phone: '',
    industry: '',
    website: '',
    location: '',
    company_size: '11–50 employees',
    presence_stage: 'growing',
  });

  // Step 2: Social Media Platforms & Account Details
  const [platformsData, setPlatformsData] = useState<SmmPlatformAccountDetail[]>([
    {
      platform: 'instagram',
      profile_url: '',
      handle: '',
      followers: '',
      posting_frequency: '3–4 times/week',
      has_ad_account: false,
    },
  ]);

  // Step 3: Required Marketing Services
  const [servicesData, setServicesData] = useState<SmmServicesRequirement>({
    selected_services: ['full_account_management', 'content_creation', 'content_calendar'],
    paid_ad_spend: '',
    target_roas_or_cpa: '',
    content_shoot_mode: 'hybrid',
    monthly_deliverables_volume: '12–16 Reels & 12 Posts / month',
    community_sla: 'Within 4 business hours',
    community_languages: 'English, Hindi',
  });

  // Step 4: Marketing Objectives & Requirements
  const [objectivesData, setObjectivesData] = useState<SmmObjectivesRequirement>({
    primary_objectives: ['Brand Awareness & Reach'],
    target_audience_age: '20–40',
    target_audience_gender: 'All genders',
    target_locations: '',
    audience_interests: '',
    competitors: '',
    brand_voice: '',
    content_guidelines: '',
    key_kpis: '',
  });

  // Step 5: Budget, Timeline & Attachments
  const [monthlyBudgetRange, setMonthlyBudgetRange] = useState<string>(SMM_BUDGET_BRACKETS[1]);
  const [customBudget, setCustomBudget] = useState<string>('');
  const [preferredStartDate, setPreferredStartDate] = useState<string>(
    new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10)
  );
  const [contractDuration, setContractDuration] = useState<string>(SMM_CONTRACT_DURATIONS[1]);
  const [attachments, setAttachments] = useState<SmmAttachment[]>([]);
  const [additionalNotes, setAdditionalNotes] = useState<string>('');

  const togglePlatform = (platformId: string) => {
    setPlatformsData((prev) => {
      const exists = prev.some((p) => p.platform === platformId);
      if (exists) {
        return prev.filter((p) => p.platform !== platformId);
      }
      return [
        ...prev,
        {
          platform: platformId,
          profile_url: '',
          handle: '',
          followers: '',
          posting_frequency: '2–3 times/week',
          has_ad_account: false,
        },
      ];
    });
  };

  const updatePlatformField = (
    platformId: string,
    field: keyof SmmPlatformAccountDetail,
    value: string | boolean
  ) => {
    setPlatformsData((prev) =>
      prev.map((p) => (p.platform === platformId ? { ...p, [field]: value } : p))
    );
  };

  const toggleService = (serviceId: string) => {
    setServicesData((prev) => {
      const exists = prev.selected_services.includes(serviceId);
      return {
        ...prev,
        selected_services: exists
          ? prev.selected_services.filter((s) => s !== serviceId)
          : [...prev.selected_services, serviceId],
      };
    });
  };

  const toggleObjective = (obj: string) => {
    setObjectivesData((prev) => {
      const exists = prev.primary_objectives.includes(obj);
      return {
        ...prev,
        primary_objectives: exists
          ? prev.primary_objectives.filter((o) => o !== obj)
          : [...prev.primary_objectives, obj],
      };
    });
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    const next: SmmAttachment[] = [];
    Array.from(files).forEach((file) => {
      if (file.size > 15 * 1024 * 1024) {
        toast({
          title: 'File Too Large',
          description: `${file.name} exceeds the 15 MB limit.`,
          variant: 'destructive',
        });
        return;
      }
      next.push({
        name: file.name,
        size: file.size,
        type: file.type || 'application/octet-stream',
        uploaded_at: new Date().toISOString(),
      });
    });
    setAttachments((prev) => [...prev, ...next]);
    e.target.value = '';
  };

  const validateStep = (s: number): boolean => {
    if (s === 1) {
      if (!businessInfo.company_name.trim() || !businessInfo.contact_name.trim() || !businessInfo.email.trim()) {
        toast({
          title: 'Required Details Missing',
          description: 'Please enter Business Name, Contact Person Name, and Email.',
          variant: 'destructive',
        });
        return false;
      }
      if (!businessInfo.industry) {
        toast({
          title: 'Select Industry',
          description: 'Please choose your business industry.',
          variant: 'destructive',
        });
        return false;
      }
    }
    if (s === 2) {
      if (platformsData.length === 0) {
        toast({
          title: 'Select at Least One Platform',
          description: 'Choose at least one social media platform for management.',
          variant: 'destructive',
        });
        return false;
      }
    }
    if (s === 3) {
      if (servicesData.selected_services.length === 0) {
        toast({
          title: 'Select Required Services',
          description: 'Choose at least one marketing service you need from our team.',
          variant: 'destructive',
        });
        return false;
      }
    }
    if (s === 4) {
      if (objectivesData.primary_objectives.length === 0) {
        toast({
          title: 'Select Marketing Objective',
          description: 'Select at least one primary marketing objective.',
          variant: 'destructive',
        });
        return false;
      }
    }
    return true;
  };

  const handleNext = () => {
    if (!validateStep(step)) return;
    setStep((prev) => Math.min(5, prev + 1));
  };

  const handleSubmit = async () => {
    if (!validateStep(5)) return;
    const created = await submitMutation.mutateAsync({
      business_info: businessInfo,
      platforms_data: platformsData,
      services_data: servicesData,
      objectives_data: objectivesData,
      budget_timeline_data: {
        monthly_budget_range: monthlyBudgetRange,
        custom_budget: monthlyBudgetRange === 'Custom Retainer Budget' ? customBudget : undefined,
        preferred_start_date: preferredStartDate,
        contract_duration: contractDuration,
        attachments,
        additional_notes: additionalNotes,
      },
    });
    setSubmittedRequest(created);
  };

  const needsPaidAdsFields = servicesData.selected_services.includes('paid_advertising');
  const needsContentFields = servicesData.selected_services.includes('content_creation');
  const needsCommunityFields = servicesData.selected_services.includes('community_management');

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Top Back & Title */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate('/services')}
                className="gap-1.5 h-9"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Services
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/services/social-media-management')}
                className="text-xs text-primary hover:text-primary"
              >
                View My SMM Requests &amp; Proposals →
              </Button>
            </div>

            {submittedRequest ? (
              /* SUBMISSION CONFIRMATION SCREEN */
              <Card className="border border-border overflow-hidden">
                <div className="bg-emerald-50/70 dark:bg-emerald-950/25 border-b border-border p-6 sm:p-8 text-center space-y-3">
                  <div className="w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="h-8 w-8" />
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                    Social Media Management Request Submitted!
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground max-w-lg mx-auto">
                    Your brief has been routed to our internal Marketing Operations team. Our strategists will review
                    your social accounts and send a customized proposal with deliverables, timeline, and pricing.
                  </p>
                  <div className="inline-flex items-center gap-3 px-4 py-2 rounded-xl bg-background border border-border shadow-2xs mt-2">
                    <span className="text-xs text-muted-foreground">Request ID:</span>
                    <span className="font-mono font-bold text-sm text-primary">
                      {submittedRequest.request_code}
                    </span>
                    <SmmStatusBadge status={submittedRequest.status} />
                  </div>
                </div>

                <CardContent className="p-6 space-y-5">
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                    <div className="p-3.5 rounded-lg bg-muted/40 border border-border">
                      <p className="text-muted-foreground">Business</p>
                      <p className="font-semibold text-foreground mt-1">
                        {submittedRequest.business_info.company_name}
                      </p>
                      <p className="text-muted-foreground mt-0.5">{submittedRequest.business_info.industry}</p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-muted/40 border border-border">
                      <p className="text-muted-foreground">Platforms Selected</p>
                      <p className="font-semibold text-foreground mt-1 capitalize">
                        {submittedRequest.platforms_data.map((p) => p.platform).join(', ')}
                      </p>
                      <p className="text-muted-foreground mt-0.5">
                        {submittedRequest.services_data.selected_services.length} managed services
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-muted/40 border border-border">
                      <p className="text-muted-foreground">Budget &amp; Duration</p>
                      <p className="font-semibold text-foreground mt-1">
                        {submittedRequest.budget_timeline_data.monthly_budget_range}
                      </p>
                      <p className="text-muted-foreground mt-0.5">
                        {submittedRequest.budget_timeline_data.contract_duration}
                      </p>
                    </div>
                  </div>

                  <div className="rounded-lg border border-border p-4 bg-muted/20 text-xs space-y-1.5">
                    <p className="font-semibold text-foreground">What happens next?</p>
                    <p className="text-muted-foreground">
                      1. Our Marketing Operations team reviews your accounts and goals (<strong>Under Review</strong>).
                    </p>
                    <p className="text-muted-foreground">
                      2. We prepare and send a tailored proposal with monthly deliverables, timelines, and pricing (<strong>Proposal Sent</strong>).
                    </p>
                    <p className="text-muted-foreground">
                      3. Once you accept the proposal, your dedicated <strong>Client Social Media Management Workspace</strong> activates automatically for content approvals, calendars, publishing, ads, and analytics.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                    <Button variant="outline" onClick={() => navigate('/services')}>
                      Back to Services
                    </Button>
                    <Button onClick={() => navigate('/services/social-media-management')}>
                      Track Request &amp; Proposals
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ) : (
              <>
                {/* Form Header */}
                <div>
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-[11px] font-semibold mb-2">
                    <Sparkles className="h-3.5 w-3.5" />
                    Direct Agency Service • Delivered by Our Marketing Team
                  </div>
                  <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                    Request Social Media Management
                  </h1>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-1">
                    Share your business goals, social accounts, and required services to receive a customized retainer proposal.
                  </p>
                </div>

                {/* Multi-Step Progress Indicator */}
                <Card className="border border-border p-4">
                  <div className="grid grid-cols-5 gap-2">
                    {STEPS.map((s) => {
                      const Icon = s.icon;
                      const isDone = step > s.id;
                      const isCurrent = step === s.id;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          onClick={() => {
                            if (s.id < step) setStep(s.id);
                          }}
                          className={`flex flex-col items-center text-center gap-1.5 p-2 rounded-lg transition-colors ${
                            isCurrent
                              ? 'bg-primary/10 text-primary'
                              : isDone
                                ? 'text-emerald-700 dark:text-emerald-400 hover:bg-muted/50 cursor-pointer'
                                : 'text-muted-foreground cursor-default'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border ${
                              isCurrent
                                ? 'bg-primary text-primary-foreground border-primary'
                                : isDone
                                  ? 'bg-emerald-600 text-white border-emerald-600'
                                  : 'bg-muted border-border text-muted-foreground'
                            }`}
                          >
                            {isDone ? <Check className="h-4 w-4" /> : <Icon className="h-4 w-4" />}
                          </div>
                          <div className="hidden sm:block">
                            <p className="text-xs font-semibold leading-tight">{s.title}</p>
                            <p className="text-[10px] text-muted-foreground leading-tight mt-0.5">{s.subtitle}</p>
                          </div>
                          <span className="sm:hidden text-[10px] font-semibold">Step {s.id}</span>
                        </button>
                      );
                    })}
                  </div>
                </Card>

                {/* Step Form Body */}
                <Card className="border border-border">
                  <CardHeader className="pb-4 border-b border-border">
                    <CardTitle className="text-base sm:text-lg">
                      Step {step} of 5: {STEPS[step - 1].title}
                    </CardTitle>
                    <CardDescription className="text-xs">{STEPS[step - 1].subtitle}</CardDescription>
                  </CardHeader>

                  <CardContent className="p-5 sm:p-6 space-y-5">
                    {/* STEP 1: BUSINESS INFORMATION */}
                    {step === 1 && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-1.5">
                          <Label className="text-xs">Business / Brand Name *</Label>
                          <Input
                            value={businessInfo.company_name}
                            onChange={(e) => setBusinessInfo({ ...businessInfo, company_name: e.target.value })}
                            placeholder="e.g., Aura Botanics"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Contact Person Name *</Label>
                          <Input
                            value={businessInfo.contact_name}
                            onChange={(e) => setBusinessInfo({ ...businessInfo, contact_name: e.target.value })}
                            placeholder="e.g., Meera Kapoor"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Business Email *</Label>
                          <Input
                            type="email"
                            value={businessInfo.email}
                            onChange={(e) => setBusinessInfo({ ...businessInfo, email: e.target.value })}
                            placeholder="name@company.com"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Phone / WhatsApp Number</Label>
                          <Input
                            value={businessInfo.phone}
                            onChange={(e) => setBusinessInfo({ ...businessInfo, phone: e.target.value })}
                            placeholder="+91 98765 43210"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Industry / Category *</Label>
                          <Select
                            value={businessInfo.industry}
                            onValueChange={(v) => setBusinessInfo({ ...businessInfo, industry: v })}
                          >
                            <SelectTrigger>
                              <SelectValue placeholder="Select industry" />
                            </SelectTrigger>
                            <SelectContent>
                              {SMM_INDUSTRIES.map((ind) => (
                                <SelectItem key={ind} value={ind}>
                                  {ind}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Official Website URL</Label>
                          <Input
                            value={businessInfo.website}
                            onChange={(e) => setBusinessInfo({ ...businessInfo, website: e.target.value })}
                            placeholder="https://yourbrand.com"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Primary Business Location</Label>
                          <Input
                            value={businessInfo.location}
                            onChange={(e) => setBusinessInfo({ ...businessInfo, location: e.target.value })}
                            placeholder="Mumbai, Maharashtra"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <Label className="text-xs">Current Social Presence Stage</Label>
                          <Select
                            value={businessInfo.presence_stage}
                            onValueChange={(v) =>
                              setBusinessInfo({
                                ...businessInfo,
                                presence_stage: v as SmmBusinessInfo['presence_stage'],
                              })
                            }
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="starting_fresh">Starting Fresh (New Accounts)</SelectItem>
                              <SelectItem value="growing">Growing Presence</SelectItem>
                              <SelectItem value="established">Established Brand Scaling Up</SelectItem>
                              <SelectItem value="rebranding">Rebranding / Relaunch</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    )}

                    {/* STEP 2: SOCIAL MEDIA PLATFORMS & ACCOUNT DETAILS */}
                    {step === 2 && (
                      <div className="space-y-5">
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold">
                            Select Social Media Platforms to Manage (Multi-Select) *
                          </Label>
                          <div className="flex flex-wrap gap-2">
                            {SMM_PLATFORMS.map((p) => {
                              const selected = platformsData.some((item) => item.platform === p.id);
                              return (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => togglePlatform(p.id)}
                                  className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors ${
                                    selected
                                      ? 'bg-primary text-primary-foreground border-primary shadow-xs'
                                      : 'bg-background text-foreground border-border hover:bg-muted'
                                  }`}
                                >
                                  {p.label}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {platformsData.length > 0 && (
                          <div className="space-y-4">
                            <p className="text-xs font-semibold text-foreground">
                              Account Details per Selected Platform
                            </p>
                            {platformsData.map((acc) => {
                              const pLabel =
                                SMM_PLATFORMS.find((p) => p.id === acc.platform)?.label || acc.platform;
                              return (
                                <div
                                  key={acc.platform}
                                  className="rounded-xl border border-border p-4 bg-muted/20 space-y-3"
                                >
                                  <div className="flex items-center justify-between">
                                    <Badge variant="secondary" className="text-xs font-semibold">
                                      {pLabel}
                                    </Badge>
                                    <div className="flex items-center gap-2">
                                      <Label
                                        htmlFor={`ad-${acc.platform}`}
                                        className="text-[11px] text-muted-foreground cursor-pointer"
                                      >
                                        Has Ad Account / Business Manager
                                      </Label>
                                      <Switch
                                        id={`ad-${acc.platform}`}
                                        checked={acc.has_ad_account}
                                        onCheckedChange={(v) =>
                                          updatePlatformField(acc.platform, 'has_ad_account', v)
                                        }
                                      />
                                    </div>
                                  </div>

                                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                    <div className="space-y-1 sm:col-span-2">
                                      <Label className="text-[11px]">Profile / Page URL</Label>
                                      <Input
                                        value={acc.profile_url}
                                        onChange={(e) =>
                                          updatePlatformField(acc.platform, 'profile_url', e.target.value)
                                        }
                                        placeholder={`https://${acc.platform}.com/yourbrand`}
                                        className="h-9 text-xs"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label className="text-[11px]">Handle / Channel Name</Label>
                                      <Input
                                        value={acc.handle}
                                        onChange={(e) =>
                                          updatePlatformField(acc.platform, 'handle', e.target.value)
                                        }
                                        placeholder="@yourbrand"
                                        className="h-9 text-xs"
                                      />
                                    </div>
                                    <div className="space-y-1">
                                      <Label className="text-[11px]">Current Followers</Label>
                                      <Input
                                        value={acc.followers}
                                        onChange={(e) =>
                                          updatePlatformField(acc.platform, 'followers', e.target.value)
                                        }
                                        placeholder="e.g., 25,000"
                                        className="h-9 text-xs"
                                      />
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    )}

                    {/* STEP 3: REQUIRED MARKETING SERVICES (with Conditional Sections) */}
                    {step === 3 && (
                      <div className="space-y-5">
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold">
                            Choose Required Social Media Management Services (Multi-Select) *
                          </Label>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                            {SMM_SERVICES_CATALOG.map((svc) => {
                              const checked = servicesData.selected_services.includes(svc.id);
                              return (
                                <button
                                  key={svc.id}
                                  type="button"
                                  onClick={() => toggleService(svc.id)}
                                  className={`p-3.5 rounded-xl border text-left transition-all flex items-start gap-3 ${
                                    checked
                                      ? 'border-primary bg-primary/5 ring-1 ring-primary/30'
                                      : 'border-border bg-card hover:bg-muted/40'
                                  }`}
                                >
                                  <div
                                    className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                                      checked
                                        ? 'bg-primary border-primary text-primary-foreground'
                                        : 'border-muted-foreground/40'
                                    }`}
                                  >
                                    {checked && <Check className="w-3 h-3" />}
                                  </div>
                                  <div>
                                    <p className="text-xs font-semibold text-foreground">{svc.label}</p>
                                    <p className="text-[11px] text-muted-foreground mt-0.5">{svc.desc}</p>
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        {/* Conditional Fields based on selected services */}
                        {needsContentFields && (
                          <div className="rounded-xl border border-border p-4 bg-muted/20 space-y-3">
                            <p className="text-xs font-bold text-foreground">
                              Content Production Preferences
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <Label className="text-[11px]">Production Mode</Label>
                                <Select
                                  value={servicesData.content_shoot_mode || 'hybrid'}
                                  onValueChange={(v) =>
                                    setServicesData({
                                      ...servicesData,
                                      content_shoot_mode: v as SmmServicesRequirement['content_shoot_mode'],
                                    })
                                  }
                                >
                                  <SelectTrigger className="h-9 text-xs">
                                    <SelectValue />
                                  </SelectTrigger>
                                  <SelectContent>
                                    <SelectItem value="remote_assets">Remote Editing (Brand Sends Raw Footage)</SelectItem>
                                    <SelectItem value="hybrid">Hybrid (Remote + Studio Product Shoots)</SelectItem>
                                    <SelectItem value="onsite_production">Full On-Site Production Shoots</SelectItem>
                                  </SelectContent>
                                </Select>
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[11px]">Expected Monthly Volume</Label>
                                <Input
                                  value={servicesData.monthly_deliverables_volume || ''}
                                  onChange={(e) =>
                                    setServicesData({
                                      ...servicesData,
                                      monthly_deliverables_volume: e.target.value,
                                    })
                                  }
                                  placeholder="e.g., 16 Reels, 12 Carousels, 30 Stories"
                                  className="h-9 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {needsPaidAdsFields && (
                          <div className="rounded-xl border border-border p-4 bg-muted/20 space-y-3">
                            <p className="text-xs font-bold text-foreground">
                              Paid Social Advertising Details
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <Label className="text-[11px]">Planned Monthly Ad Spend (Separate from Retainer)</Label>
                                <Input
                                  value={servicesData.paid_ad_spend || ''}
                                  onChange={(e) =>
                                    setServicesData({ ...servicesData, paid_ad_spend: e.target.value })
                                  }
                                  placeholder="e.g., ₹1,00,000 / month"
                                  className="h-9 text-xs"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[11px]">Target ROAS / Cost-per-Lead Goal</Label>
                                <Input
                                  value={servicesData.target_roas_or_cpa || ''}
                                  onChange={(e) =>
                                    setServicesData({ ...servicesData, target_roas_or_cpa: e.target.value })
                                  }
                                  placeholder="e.g., 3.5x ROAS or < ₹180 CPL"
                                  className="h-9 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        )}

                        {needsCommunityFields && (
                          <div className="rounded-xl border border-border p-4 bg-muted/20 space-y-3">
                            <p className="text-xs font-bold text-foreground">
                              Community &amp; Inbox Management Requirements
                            </p>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                              <div className="space-y-1">
                                <Label className="text-[11px]">Preferred Response SLA</Label>
                                <Input
                                  value={servicesData.community_sla || ''}
                                  onChange={(e) =>
                                    setServicesData({ ...servicesData, community_sla: e.target.value })
                                  }
                                  placeholder="e.g., Under 2 hours (9 AM – 8 PM IST)"
                                  className="h-9 text-xs"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label className="text-[11px]">Supported Languages</Label>
                                <Input
                                  value={servicesData.community_languages || ''}
                                  onChange={(e) =>
                                    setServicesData({ ...servicesData, community_languages: e.target.value })
                                  }
                                  placeholder="e.g., English, Hindi, Telugu"
                                  className="h-9 text-xs"
                                />
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                    {/* STEP 4: MARKETING OBJECTIVES & REQUIREMENTS */}
                    {step === 4 && (
                      <div className="space-y-5">
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold">Primary Marketing Objectives *</Label>
                          <div className="flex flex-wrap gap-2">
                            {SMM_OBJECTIVES.map((obj) => {
                              const active = objectivesData.primary_objectives.includes(obj);
                              return (
                                <button
                                  key={obj}
                                  type="button"
                                  onClick={() => toggleObjective(obj)}
                                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                                    active
                                      ? 'bg-primary text-primary-foreground border-primary'
                                      : 'bg-background text-foreground border-border hover:bg-muted'
                                  }`}
                                >
                                  {obj}
                                </button>
                              );
                            })}
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-xs">Target Audience Age Group</Label>
                            <Input
                              value={objectivesData.target_audience_age}
                              onChange={(e) =>
                                setObjectivesData({ ...objectivesData, target_audience_age: e.target.value })
                              }
                              placeholder="e.g., 22–38"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">Target Audience Gender</Label>
                            <Input
                              value={objectivesData.target_audience_gender}
                              onChange={(e) =>
                                setObjectivesData({ ...objectivesData, target_audience_gender: e.target.value })
                              }
                              placeholder="e.g., All genders / Primarily Female"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">Target Locations / Markets</Label>
                            <Input
                              value={objectivesData.target_locations}
                              onChange={(e) =>
                                setObjectivesData({ ...objectivesData, target_locations: e.target.value })
                              }
                              placeholder="e.g., Mumbai, Bengaluru, Pan India"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <Label className="text-xs">Key Competitors / Reference Brands</Label>
                            <Input
                              value={objectivesData.competitors}
                              onChange={(e) =>
                                setObjectivesData({ ...objectivesData, competitors: e.target.value })
                              }
                              placeholder="e.g., Brand A, Brand B"
                            />
                          </div>
                          <div className="space-y-1.5 sm:col-span-2">
                            <Label className="text-xs">Brand Tone &amp; Voice</Label>
                            <Input
                              value={objectivesData.brand_voice}
                              onChange={(e) =>
                                setObjectivesData({ ...objectivesData, brand_voice: e.target.value })
                              }
                              placeholder="e.g., Bold, witty, minimalist, educational, luxury"
                            />
                          </div>
                          <div className="space-y-1.5 sm:col-span-2">
                            <Label className="text-xs">Content Guidelines, Do&apos;s &amp; Don&apos;ts</Label>
                            <Textarea
                              rows={3}
                              value={objectivesData.content_guidelines}
                              onChange={(e) =>
                                setObjectivesData({ ...objectivesData, content_guidelines: e.target.value })
                              }
                              placeholder="Share visual preferences, compliance restrictions, or campaign themes..."
                            />
                          </div>
                          <div className="space-y-1.5 sm:col-span-2">
                            <Label className="text-xs">Success Metrics / Key KPIs</Label>
                            <Input
                              value={objectivesData.key_kpis}
                              onChange={(e) =>
                                setObjectivesData({ ...objectivesData, key_kpis: e.target.value })
                              }
                              placeholder="e.g., Monthly qualified leads, ROAS, follower growth, engagement rate"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    {/* STEP 5: BUDGET, TIMELINE & ADDITIONAL INFORMATION */}
                    {step === 5 && (
                      <div className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-1.5">
                            <Label className="text-xs">Estimated Monthly Retainer Budget *</Label>
                            <Select value={monthlyBudgetRange} onValueChange={setMonthlyBudgetRange}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {SMM_BUDGET_BRACKETS.map((b) => (
                                  <SelectItem key={b} value={b}>
                                    {b}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>

                          {monthlyBudgetRange === 'Custom Retainer Budget' && (
                            <div className="space-y-1.5">
                              <Label className="text-xs">Custom Monthly Budget Amount (INR)</Label>
                              <Input
                                value={customBudget}
                                onChange={(e) => setCustomBudget(e.target.value)}
                                placeholder="e.g., ₹1,75,000 / month"
                              />
                            </div>
                          )}

                          <div className="space-y-1.5">
                            <Label className="text-xs">Preferred Start Date</Label>
                            <Input
                              type="date"
                              value={preferredStartDate}
                              onChange={(e) => setPreferredStartDate(e.target.value)}
                            />
                          </div>

                          <div className="space-y-1.5">
                            <Label className="text-xs">Engagement / Contract Duration</Label>
                            <Select value={contractDuration} onValueChange={setContractDuration}>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                {SMM_CONTRACT_DURATIONS.map((d) => (
                                  <SelectItem key={d} value={d}>
                                    {d}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        </div>

                        {/* Document Uploads */}
                        <div className="space-y-2">
                          <Label className="text-xs font-semibold">
                            Supporting Documents (Optional — Brand Guidelines, Media Kit, Past Reports)
                          </Label>
                          <label className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-xl p-5 bg-muted/20 hover:bg-muted/40 cursor-pointer transition-colors text-center">
                            <Upload className="h-6 w-6 text-primary mb-1.5" />
                            <span className="text-xs font-medium text-foreground">
                              Click to attach PDF, DOCX, PPTX, or image files
                            </span>
                            <span className="text-[11px] text-muted-foreground mt-0.5">
                              Up to 15 MB per file
                            </span>
                            <input
                              type="file"
                              multiple
                              accept=".pdf,.doc,.docx,.ppt,.pptx,.png,.jpg,.jpeg"
                              onChange={handleFileUpload}
                              className="hidden"
                            />
                          </label>

                          {attachments.length > 0 && (
                            <div className="space-y-1.5 pt-1">
                              {attachments.map((att, idx) => (
                                <div
                                  key={`${att.name}-${idx}`}
                                  className="flex items-center justify-between px-3 py-2 rounded-lg border border-border bg-card text-xs"
                                >
                                  <div className="flex items-center gap-2 min-w-0">
                                    <FileText className="h-4 w-4 text-primary shrink-0" />
                                    <span className="truncate font-medium text-foreground">{att.name}</span>
                                    <span className="text-muted-foreground shrink-0">
                                      ({Math.max(1, Math.round(att.size / 1024))} KB)
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setAttachments((prev) => prev.filter((_, i) => i !== idx))
                                    }
                                    className="text-muted-foreground hover:text-destructive p-1"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>

                        {/* Additional Notes */}
                        <div className="space-y-1.5">
                          <Label className="text-xs">Additional Notes or Specific Launch Dates (Optional)</Label>
                          <Textarea
                            rows={3}
                            value={additionalNotes}
                            onChange={(e) => setAdditionalNotes(e.target.value)}
                            placeholder="Share upcoming product launches, seasonal promotions, or internal approval workflows..."
                          />
                        </div>

                        {/* Request Summary Card */}
                        <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-xs space-y-1.5">
                          <p className="font-semibold text-foreground">Submission Summary</p>
                          <p className="text-muted-foreground">
                            <strong>{businessInfo.company_name || 'Your Business'}</strong> •{' '}
                            {platformsData.length} platform(s) • {servicesData.selected_services.length}{' '}
                            marketing service(s) • {monthlyBudgetRange} ({contractDuration})
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Navigation Footer */}
                    <div className="flex items-center justify-between pt-4 border-t border-border">
                      <Button
                        type="button"
                        variant="outline"
                        disabled={step === 1}
                        onClick={() => setStep((prev) => Math.max(1, prev - 1))}
                        className="gap-1.5"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Previous
                      </Button>

                      {step < 5 ? (
                        <Button type="button" onClick={handleNext} className="gap-1.5">
                          Continue
                          <ArrowRight className="h-4 w-4" />
                        </Button>
                      ) : (
                        <Button
                          type="button"
                          onClick={handleSubmit}
                          disabled={submitMutation.isPending}
                          className="gap-1.5 px-6"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          {submitMutation.isPending ? 'Submitting...' : 'Submit Management Request'}
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </>
            )}
          </div>
        </main>
      </div>

      <MobileBottomNav />
    </div>
  );
};

export default SmmRequestFormPage;
