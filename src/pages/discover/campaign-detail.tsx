import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { format, isPast } from 'date-fns';
import { supabase } from '@/integrations/supabase/client';
import { trackInfluencerAnalyticsEvent } from '@/services/influencerAnalyticsService';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Flag,
  Globe,
  Layers,
  MapPin,
  Share2,
  Users,
} from 'lucide-react';
import {
  useCampaignDetail,
  useInfluencerApplications,
  useSavedCampaigns,
  useSubmitCampaignReport,
  useToggleSaveCampaign,
} from '@/hooks/useMarketplace';
import {
  ApplicationStatusBadge,
  CampaignStatusBadge,
  VerifiedBrandBadge,
} from '@/components/marketplace/MarketplaceStatusBadge';
import CampaignApplyDialog from '@/components/marketplace/CampaignApplyDialog';
import { formatCampaignBudget, getCollaborationTypeLabel } from '@/types/marketplace';
import { toast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { getSavedCampaignItems, toggleCampaignWishlist } from '@/utils/brandWishlist';

const CampaignDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [applyOpen, setApplyOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState('misleading_info');
  const [reportDetails, setReportDetails] = useState('');

  const { data: campaign, isLoading, isError } = useCampaignDetail(id);
  const { data: savedCampaigns = [] } = useSavedCampaigns();
  const { data: myApplications = [] } = useInfluencerApplications();
  const toggleSave = useToggleSaveCampaign();
  const reportMutation = useSubmitCampaignReport();
  const [localSavedIds, setLocalSavedIds] = useState<string[]>(() =>
    getSavedCampaignItems().map((c) => c.id)
  );

  const isSaved = useMemo(
    () => Boolean(id && (localSavedIds.includes(id) || savedCampaigns.some((s) => s.campaign_id === id))),
    [savedCampaigns, localSavedIds, id]
  );
  const myApp = useMemo(() => myApplications.find((a) => a.campaign_id === id), [myApplications, id]);

  // Track campaign view event for analytics
  useEffect(() => {
    if (!campaign?.id) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user?.id;
      if (!active || !uid) return;
      trackInfluencerAnalyticsEvent({
        domain: 'campaign',
        influencerId: uid,
        eventType: 'campaign_detail_view',
        eventSource: 'campaign_listings',
        relatedEntityId: campaign.id,
        businessId: campaign.brand_id || null,
      });
    });
    return () => {
      active = false;
    };
  }, [campaign?.id, campaign?.brand_id]);

  const handleShare = () => {
    navigator.clipboard.writeText(window.location.href);
    toast({ title: 'Link Copied', description: 'Campaign link copied to clipboard.' });
  };

  const handleReportSubmit = async () => {
    if (!campaign) return;
    await reportMutation.mutateAsync({
      campaignId: campaign.id,
      reason: reportReason,
      details: reportDetails.trim() || undefined,
    });
    setReportOpen(false);
    setReportDetails('');
  };

  const formatDateOrFallback = (val: string | null | undefined) => {
    if (!val) return 'Not specified';
    try {
      return format(new Date(val), 'dd MMM yyyy');
    } catch {
      return val;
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
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="flex items-center justify-between gap-2">
              <Button variant="outline" size="sm" onClick={() => navigate('/campaign-marketplace')} className="gap-1.5 h-9">
                <ArrowLeft className="h-4 w-4" />
                Back to Campaign Marketplace
              </Button>
              {campaign && (
                <div className="flex items-center gap-1.5">
                  <Button variant="outline" size="icon" className="h-9 w-9" onClick={handleShare} title="Share campaign">
                    <Share2 className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className={cn('h-9 w-9', isSaved && 'text-primary border-primary/40')}
                    disabled={toggleSave.isPending}
                    onClick={() => {
                      const nextSave = !isSaved;
                      const { items } = toggleCampaignWishlist(campaign);
                      setLocalSavedIds(items.map((c) => c.id));
                      toggleSave.mutate({ campaignId: campaign.id, shouldSave: nextSave });
                    }}
                    title={isSaved ? 'Remove saved campaign' : 'Save campaign'}
                  >
                    <Bookmark className={cn('h-4 w-4', isSaved && 'fill-current')} />
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 text-muted-foreground hover:text-destructive"
                    onClick={() => setReportOpen(true)}
                    title="Report campaign"
                  >
                    <Flag className="h-4 w-4" />
                  </Button>
                </div>
              )}
            </div>

            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-64 w-full rounded-xl" />
                <Skeleton className="h-64 w-full rounded-xl" />
              </div>
            ) : isError || !campaign ? (
              <Card className="p-10 text-center space-y-3">
                <Layers className="h-10 w-10 text-muted-foreground/50 mx-auto" />
                <p className="font-semibold text-foreground">Campaign unavailable</p>
                <p className="text-sm text-muted-foreground">
                  This campaign may have been paused, archived, or removed.
                </p>
                <Button variant="outline" onClick={() => navigate('/campaign-marketplace')}>
                  Explore Campaign Marketplace
                </Button>
              </Card>
            ) : (
              (() => {
                const expired = isPast(new Date(campaign.application_deadline));
                const slotsRemaining = Math.max(0, campaign.required_influencer_count - campaign.accepted_count);
                const canApply = !expired && slotsRemaining > 0 && campaign.campaign_status === 'active' && !myApp;

                return (
                  <>
                    {/* Campaign Header */}
                    <Card className="overflow-hidden border border-border">
                      <div className="relative h-48 sm:h-64 bg-muted">
                        {campaign.cover_image_url ? (
                          <img src={campaign.cover_image_url} alt={campaign.title} className="h-full w-full object-cover" />
                        ) : (
                          <div className="h-full w-full bg-primary/10 flex items-center justify-center">
                            <Layers className="h-12 w-12 text-primary/30" />
                          </div>
                        )}
                      </div>

                      <CardContent className="p-5 sm:p-6 space-y-4">
                        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                          <div className="space-y-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <Badge variant="secondary">{campaign.category}</Badge>
                              <CampaignStatusBadge status={expired ? 'completed' : campaign.campaign_status} />
                              <span className="text-xs font-mono text-muted-foreground">{campaign.campaign_code}</span>
                            </div>
                            <h1 className="text-xl sm:text-2xl font-bold text-foreground">{campaign.title}</h1>
                            <div
                              onClick={() => campaign.brand && navigate(`/discover/brands/${campaign.brand.id}`)}
                              className="inline-flex items-center gap-2.5 cursor-pointer group"
                            >
                              <Avatar className="h-8 w-8 rounded-lg border border-border">
                                <AvatarImage src={campaign.brand?.logo_url || undefined} alt={campaign.brand?.company_name} />
                                <AvatarFallback className="rounded-lg bg-primary/10 text-primary text-xs font-semibold">
                                  {(campaign.brand?.company_name || 'BR').slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                                {campaign.brand?.company_name || 'Brand Partner'}
                              </span>
                              <VerifiedBrandBadge verified={campaign.brand?.verification_status === 'verified'} />
                            </div>
                          </div>

                          {/* Primary Action Block */}
                          <div className="flex flex-col sm:flex-row md:flex-col items-stretch sm:items-center md:items-end gap-2 shrink-0">
                            <div className="text-left md:text-right">
                              <p className="text-xs text-muted-foreground">Compensation</p>
                              <p className="text-xl font-bold text-foreground">{formatCampaignBudget(campaign)}</p>
                            </div>
                            {myApp ? (
                              <div className="flex items-center gap-2">
                                <ApplicationStatusBadge status={myApp.application_status} className="h-9 px-3 flex items-center" />
                              </div>
                            ) : (
                              <Button
                                size="default"
                                disabled={!canApply}
                                onClick={() => setApplyOpen(true)}
                                className="gap-1.5 min-w-[150px]"
                              >
                                {slotsRemaining === 0 ? 'Slots Filled' : expired ? 'Deadline Passed' : (
                                  <>
                                    <CheckCircle2 className="h-4 w-4" />
                                    Apply Now
                                  </>
                                )}
                              </Button>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-border text-xs text-muted-foreground">
                          <span className="inline-flex items-center gap-1.5">
                            {campaign.is_remote ? <Globe className="h-4 w-4" /> : <MapPin className="h-4 w-4" />}
                            {campaign.is_pan_india ? 'Pan India' : campaign.location || (campaign.is_remote ? 'Remote / Online' : 'On-location')}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Calendar className="h-4 w-4" />
                            Apply by {formatDateOrFallback(campaign.application_deadline)}
                          </span>
                          <span className="inline-flex items-center gap-1.5">
                            <Users className="h-4 w-4" />
                            {slotsRemaining} of {campaign.required_influencer_count} creator slots open
                          </span>
                          {campaign.show_applicant_count && (
                            <span>{campaign.applicant_count} total applicants</span>
                          )}
                        </div>
                      </CardContent>
                    </Card>

                    {/* Body Grid */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                      <div className="lg:col-span-2 space-y-5">
                        {/* Campaign Description */}
                        <Card className="border border-border">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">Campaign Overview & Brief</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4 text-sm">
                            <div>
                              <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Description</h4>
                              <p className="text-foreground whitespace-pre-wrap leading-relaxed">{campaign.description}</p>
                            </div>
                            {campaign.objective && (
                              <div>
                                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Campaign Objective</h4>
                                <p className="text-muted-foreground whitespace-pre-wrap">{campaign.objective}</p>
                              </div>
                            )}
                            {campaign.brand_expectations && (
                              <div>
                                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Brand Expectations</h4>
                                <p className="text-muted-foreground whitespace-pre-wrap">{campaign.brand_expectations}</p>
                              </div>
                            )}
                            {campaign.product_service_details && (
                              <div>
                                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Product / Service Details</h4>
                                <p className="text-muted-foreground whitespace-pre-wrap">{campaign.product_service_details}</p>
                              </div>
                            )}
                            {campaign.target_audience && (
                              <div>
                                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Target Audience</h4>
                                <p className="text-muted-foreground">{campaign.target_audience}</p>
                              </div>
                            )}
                            {campaign.instructions && (
                              <div>
                                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Campaign Instructions</h4>
                                <p className="text-muted-foreground whitespace-pre-wrap">{campaign.instructions}</p>
                              </div>
                            )}
                          </CardContent>
                        </Card>

                        {/* Collaboration Details */}
                        <Card className="border border-border">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">Collaboration Details & Deliverables</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-4 text-sm">
                            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                              <div className="rounded-lg border border-border p-3">
                                <span className="text-muted-foreground block">Campaign Type</span>
                                <span className="font-semibold text-foreground mt-0.5 block">
                                  {getCollaborationTypeLabel(campaign.campaign_type)}
                                </span>
                              </div>
                              <div className="rounded-lg border border-border p-3">
                                <span className="text-muted-foreground block">Compensation Type</span>
                                <span className="font-semibold text-foreground capitalize mt-0.5 block">
                                  {campaign.compensation_type} {campaign.allow_fee_negotiation ? '(Negotiable)' : '(Fixed)'}
                                </span>
                              </div>
                              <div className="rounded-lg border border-border p-3">
                                <span className="text-muted-foreground block">Payment Terms</span>
                                <span className="font-semibold text-foreground mt-0.5 block">
                                  {campaign.payment_terms || 'Released on deliverable approval'}
                                </span>
                              </div>
                            </div>

                            <div>
                              <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">Required Platforms</h4>
                              <div className="flex flex-wrap gap-1.5">
                                {campaign.platforms.map((p) => (
                                  <Badge key={p} variant="secondary" className="capitalize">{p}</Badge>
                                ))}
                              </div>
                            </div>

                            <div>
                              <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1.5">Required Deliverables</h4>
                              {campaign.deliverables.length > 0 ? (
                                <div className="space-y-2">
                                  {campaign.deliverables.map((d, idx) => (
                                    <div key={idx} className="flex items-start justify-between gap-2 rounded-lg border border-border/70 p-2.5 text-xs">
                                      <div>
                                        <span className="font-semibold text-foreground">{d.count}× {d.type}</span>
                                        {d.description && <p className="text-muted-foreground mt-0.5">{d.description}</p>}
                                      </div>
                                      {d.platform && <Badge variant="outline" className="capitalize">{d.platform}</Badge>}
                                    </div>
                                  ))}
                                </div>
                              ) : (
                                <p className="text-xs text-muted-foreground">Deliverables discussed upon selection.</p>
                              )}
                            </div>

                            {campaign.content_guidelines && (
                              <div>
                                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Content Guidelines</h4>
                                <p className="text-xs text-muted-foreground whitespace-pre-wrap">{campaign.content_guidelines}</p>
                              </div>
                            )}

                            {campaign.terms_and_conditions && (
                              <div className="pt-2 border-t border-border/60">
                                <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Terms & Conditions</h4>
                                <p className="text-xs text-muted-foreground whitespace-pre-wrap">{campaign.terms_and_conditions}</p>
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      </div>

                      {/* Right Column: Requirements & Timeline */}
                      <div className="space-y-5">
                        <Card className="border border-border">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">Creator Requirements</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2.5 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-border/60">
                              <span className="text-muted-foreground">Follower Range</span>
                              <span className="font-semibold text-foreground">
                                {campaign.creator_requirements.min_followers
                                  ? `${campaign.creator_requirements.min_followers.toLocaleString()}+`
                                  : 'Any'}
                                {campaign.creator_requirements.max_followers
                                  ? ` – ${campaign.creator_requirements.max_followers.toLocaleString()}`
                                  : ''}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/60">
                              <span className="text-muted-foreground">Min. Engagement Rate</span>
                              <span className="font-semibold text-foreground">
                                {campaign.creator_requirements.min_engagement_rate
                                  ? `${campaign.creator_requirements.min_engagement_rate}%`
                                  : 'Not specified'}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/60 gap-2">
                              <span className="text-muted-foreground">Creator Tiers</span>
                              <span className="font-semibold text-foreground text-right">
                                {campaign.creator_requirements.influencer_categories?.join(', ') || 'All tiers'}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/60 gap-2">
                              <span className="text-muted-foreground">Required Niches</span>
                              <span className="font-semibold text-foreground text-right">
                                {campaign.creator_requirements.niches?.join(', ') || campaign.category}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/60 gap-2">
                              <span className="text-muted-foreground">Preferred Languages</span>
                              <span className="font-semibold text-foreground text-right">
                                {campaign.creator_requirements.languages?.join(', ') || 'Any'}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/60 gap-2">
                              <span className="text-muted-foreground">Audience Location</span>
                              <span className="font-semibold text-foreground text-right">
                                {campaign.creator_requirements.audience_locations?.join(', ') || 'Pan India'}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 gap-2">
                              <span className="text-muted-foreground">Creator Location</span>
                              <span className="font-semibold text-foreground text-right">
                                {campaign.creator_requirements.creator_locations?.join(', ') ||
                                  campaign.location ||
                                  'Anywhere'}
                              </span>
                            </div>
                            {campaign.creator_requirements.other_criteria && (
                              <div className="pt-2 border-t border-border/60">
                                <span className="text-muted-foreground block mb-1">Additional Eligibility Criteria</span>
                                <p className="text-foreground">{campaign.creator_requirements.other_criteria}</p>
                              </div>
                            )}
                          </CardContent>
                        </Card>

                        <Card className="border border-border">
                          <CardHeader className="pb-3">
                            <CardTitle className="text-base">Campaign Timeline</CardTitle>
                          </CardHeader>
                          <CardContent className="space-y-2.5 text-xs">
                            <div className="flex justify-between py-1.5 border-b border-border/60">
                              <span className="text-muted-foreground">Application Deadline</span>
                              <span className="font-semibold text-foreground">
                                {formatDateOrFallback(campaign.application_deadline)}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/60">
                              <span className="text-muted-foreground">Campaign Start</span>
                              <span className="font-semibold text-foreground">
                                {formatDateOrFallback(campaign.campaign_start)}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/60">
                              <span className="text-muted-foreground">Content Submission Due</span>
                              <span className="font-semibold text-foreground">
                                {formatDateOrFallback(campaign.content_submission_deadline)}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5 border-b border-border/60">
                              <span className="text-muted-foreground">Publishing Deadline</span>
                              <span className="font-semibold text-foreground">
                                {formatDateOrFallback(campaign.publishing_deadline)}
                              </span>
                            </div>
                            <div className="flex justify-between py-1.5">
                              <span className="text-muted-foreground">Campaign End</span>
                              <span className="font-semibold text-foreground">
                                {formatDateOrFallback(campaign.campaign_end)}
                              </span>
                            </div>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  </>
                );
              })()
            )}
          </div>
        </main>
      </div>
      <MobileBottomNav />

      <CampaignApplyDialog campaign={campaign || null} open={applyOpen} onOpenChange={setApplyOpen} />

      {/* Report Campaign Dialog */}
      <Dialog open={reportOpen} onOpenChange={setReportOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Report Campaign</DialogTitle>
            <DialogDescription>Let our moderation team know if this campaign violates marketplace guidelines.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label className="text-xs">Reason</Label>
              <Select value={reportReason} onValueChange={setReportReason}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="misleading_info">Misleading compensation or brief</SelectItem>
                  <SelectItem value="spam">Spam or scam solicitation</SelectItem>
                  <SelectItem value="inappropriate">Inappropriate or unsafe content</SelectItem>
                  <SelectItem value="duplicate">Duplicate listing</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Details (Optional)</Label>
              <Textarea
                rows={3}
                placeholder="Provide additional context..."
                value={reportDetails}
                onChange={(e) => setReportDetails(e.target.value)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setReportOpen(false)}>Cancel</Button>
            <Button variant="destructive" disabled={reportMutation.isPending} onClick={handleReportSubmit}>
              Submit Report
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CampaignDetailPage;
