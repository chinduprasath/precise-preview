import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { CheckCircle2, Plus, Trash2, ArrowLeft, Send } from 'lucide-react';
import type { MarketplaceCampaign } from '@/types/marketplace';
import { formatCampaignBudget, formatINR, getCollaborationTypeLabel } from '@/types/marketplace';
import { useInfluencerContext, useSubmitApplication } from '@/hooks/useMarketplace';

interface CampaignApplyDialogProps {
  campaign: MarketplaceCampaign | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onApplied?: () => void;
}

const CampaignApplyDialog: React.FC<CampaignApplyDialogProps> = ({
  campaign,
  open,
  onOpenChange,
  onApplied,
}) => {
  const { data: influencerCtx } = useInfluencerContext();
  const submitMutation = useSubmitApplication();

  const [step, setStep] = useState<'form' | 'summary' | 'confirmed'>('form');
  const [selectedAccountId, setSelectedAccountId] = useState<string>('');
  const [selectedPlatform, setSelectedPlatform] = useState<string>('instagram');
  const [socialHandle, setSocialHandle] = useState<string>('');
  const [portfolioUrls, setPortfolioUrls] = useState<string[]>([]);
  const [newPortfolioUrl, setNewPortfolioUrl] = useState<string>('');
  const [proposedFee, setProposedFee] = useState<string>('');
  const [introduction, setIntroduction] = useState<string>('');
  const [suitabilityNote, setSuitabilityNote] = useState<string>('');
  const [additionalMessage, setAdditionalMessage] = useState<string>('');
  const [confirmedTerms, setConfirmedTerms] = useState<boolean>(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (open && campaign) {
      setStep('form');
      setValidationError(null);
      setSelectedPlatform(campaign.platforms[0] || 'instagram');
      const firstAccount = influencerCtx?.socialAccounts?.[0];
      if (firstAccount) {
        setSelectedAccountId(firstAccount.id);
        setSelectedPlatform(firstAccount.platform);
        setSocialHandle(firstAccount.username);
      } else {
        setSelectedAccountId('');
      }
      setPortfolioUrls(influencerCtx?.portfolioUrls?.slice(0, 3) || []);
      setProposedFee(
        campaign.allow_fee_negotiation
          ? String(campaign.budget_max || campaign.budget_min || '')
          : ''
      );
      setIntroduction('');
      setSuitabilityNote('');
      setAdditionalMessage('');
      setConfirmedTerms(false);
    }
  }, [open, campaign, influencerCtx]);

  if (!campaign) return null;

  const isNegotiable = campaign.allow_fee_negotiation;
  const fixedOfferedFee =
    campaign.compensation_type === 'barter'
      ? 0
      : Math.max(campaign.budget_min, campaign.budget_max);

  const handleAddPortfolio = () => {
    const trimmed = newPortfolioUrl.trim();
    if (!trimmed) return;
    if (!portfolioUrls.includes(trimmed)) {
      setPortfolioUrls((prev) => [...prev, trimmed]);
    }
    setNewPortfolioUrl('');
  };

  const handleContinueToSummary = () => {
    setValidationError(null);
    if (!selectedPlatform) {
      setValidationError('Please select a social media platform.');
      return;
    }
    if (introduction.trim().length < 10) {
      setValidationError('Please write a short introduction (at least 10 characters).');
      return;
    }
    if (suitabilityNote.trim().length < 10) {
      setValidationError('Please explain why you are suitable for this campaign.');
      return;
    }
    if (isNegotiable) {
      const feeNum = Number(proposedFee);
      if (Number.isNaN(feeNum) || feeNum < 0) {
        setValidationError('Please enter a valid proposed collaboration fee.');
        return;
      }
    }
    if (!confirmedTerms) {
      setValidationError('Please confirm that you agree to the deliverables and campaign terms.');
      return;
    }
    setStep('summary');
  };

  const handleFinalSubmit = async () => {
    try {
      await submitMutation.mutateAsync({
        campaign_id: campaign.id,
        social_account_id: selectedAccountId && selectedAccountId !== 'manual' ? selectedAccountId : null,
        selected_platform: selectedPlatform,
        social_handle: socialHandle.trim() || undefined,
        proposed_fee: isNegotiable ? Number(proposedFee) : fixedOfferedFee,
        introduction: introduction.trim(),
        suitability_note: suitabilityNote.trim(),
        additional_message: additionalMessage.trim() || undefined,
        portfolio_urls: portfolioUrls,
        confirmed_terms: confirmedTerms,
      });
      setStep('confirmed');
      onApplied?.();
    } catch {
      // Handled via mutation onError toast
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl max-h-[90vh] overflow-y-auto">
        {step === 'confirmed' ? (
          <div className="py-8 text-center space-y-4">
            <div className="mx-auto w-14 h-14 rounded-full bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h3 className="text-xl font-bold text-foreground">Application Submitted!</h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Your application for <span className="font-semibold text-foreground">{campaign.title}</span> has been
                sent to {campaign.brand?.company_name || 'the brand'}. Status is now <Badge variant="secondary">Applied</Badge>.
              </p>
            </div>
            <div className="pt-2">
              <Button onClick={() => onOpenChange(false)} className="w-full sm:w-auto">
                Done
              </Button>
            </div>
          </div>
        ) : step === 'summary' ? (
          <>
            <DialogHeader>
              <DialogTitle>Review Your Application</DialogTitle>
              <DialogDescription>
                Double-check your details before submitting to {campaign.brand?.company_name || 'the brand'}.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2 text-sm">
              <div className="rounded-lg border border-border bg-muted/30 p-3.5 space-y-1.5">
                <p className="font-semibold text-foreground">{campaign.title}</p>
                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">{getCollaborationTypeLabel(campaign.campaign_type)}</Badge>
                  <span>Compensation: {isNegotiable ? formatINR(Number(proposedFee)) : formatCampaignBudget(campaign)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-lg border border-border p-3">
                  <span className="text-muted-foreground block">Platform & Account</span>
                  <span className="font-semibold text-foreground capitalize mt-0.5 block">
                    {selectedPlatform} {socialHandle ? `(@${socialHandle.replace(/^@/, '')})` : ''}
                  </span>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <span className="text-muted-foreground block">
                    {isNegotiable ? 'Proposed Fee' : 'Offered Compensation'}
                  </span>
                  <span className="font-semibold text-foreground mt-0.5 block">
                    {isNegotiable ? formatINR(Number(proposedFee)) : formatCampaignBudget(campaign)}
                  </span>
                </div>
              </div>

              <div className="space-y-2 rounded-lg border border-border p-3 text-xs">
                <div>
                  <span className="font-semibold text-foreground block">Short Introduction</span>
                  <p className="text-muted-foreground mt-0.5 whitespace-pre-wrap">{introduction}</p>
                </div>
                <div className="pt-2 border-t border-border/60">
                  <span className="font-semibold text-foreground block">Why You Are Suitable</span>
                  <p className="text-muted-foreground mt-0.5 whitespace-pre-wrap">{suitabilityNote}</p>
                </div>
                {additionalMessage.trim() && (
                  <div className="pt-2 border-t border-border/60">
                    <span className="font-semibold text-foreground block">Additional Message</span>
                    <p className="text-muted-foreground mt-0.5 whitespace-pre-wrap">{additionalMessage}</p>
                  </div>
                )}
                {portfolioUrls.length > 0 && (
                  <div className="pt-2 border-t border-border/60">
                    <span className="font-semibold text-foreground block">Portfolio Samples ({portfolioUrls.length})</span>
                    <ul className="list-disc pl-4 text-primary space-y-0.5 mt-1">
                      {portfolioUrls.map((url) => (
                        <li key={url} className="truncate">{url}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => setStep('form')} disabled={submitMutation.isPending}>
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                Edit Application
              </Button>
              <Button onClick={handleFinalSubmit} disabled={submitMutation.isPending} className="gap-1.5">
                <Send className="h-4 w-4" />
                {submitMutation.isPending ? 'Submitting...' : 'Confirm & Submit'}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Apply for Campaign</DialogTitle>
              <DialogDescription>
                {campaign.title} • {campaign.brand?.company_name || 'Brand Partner'}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-2">
              {/* Compensation Banner */}
              <div className="rounded-lg border border-border bg-muted/40 p-3 flex items-center justify-between gap-2">
                <div>
                  <p className="text-xs text-muted-foreground">
                    {isNegotiable ? 'Campaign Budget (Negotiable)' : 'Fixed Campaign Compensation'}
                  </p>
                  <p className="text-sm font-bold text-foreground">{formatCampaignBudget(campaign)}</p>
                </div>
                <Badge variant="outline">{getCollaborationTypeLabel(campaign.campaign_type)}</Badge>
              </div>

              {/* Social Account Selection */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label className="text-xs">Social Media Account</Label>
                  {influencerCtx?.socialAccounts && influencerCtx.socialAccounts.length > 0 ? (
                    <Select
                      value={selectedAccountId || 'manual'}
                      onValueChange={(val) => {
                        setSelectedAccountId(val);
                        const found = influencerCtx.socialAccounts.find((a) => a.id === val);
                        if (found) {
                          setSelectedPlatform(found.platform);
                          setSocialHandle(found.username);
                        }
                      }}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Choose connected account" />
                      </SelectTrigger>
                      <SelectContent>
                        {influencerCtx.socialAccounts.map((acc) => (
                          <SelectItem key={acc.id} value={acc.id}>
                            {acc.platform} — @{acc.username}
                          </SelectItem>
                        ))}
                        <SelectItem value="manual">Enter another handle</SelectItem>
                      </SelectContent>
                    </Select>
                  ) : (
                    <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select platform" />
                      </SelectTrigger>
                      <SelectContent>
                        {(campaign.platforms.length > 0 ? campaign.platforms : ['instagram', 'youtube', 'facebook', 'twitter']).map((p) => (
                          <SelectItem key={p} value={p} className="capitalize">
                            {p}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="apply-handle" className="text-xs">Account Handle</Label>
                  <Input
                    id="apply-handle"
                    placeholder="@yourhandle"
                    value={socialHandle}
                    onChange={(e) => setSocialHandle(e.target.value)}
                  />
                </div>
              </div>

              {/* Proposed Fee ONLY if negotiable */}
              {isNegotiable && (
                <div className="space-y-1.5">
                  <Label htmlFor="apply-fee" className="text-xs">
                    Proposed Collaboration Fee (₹) *
                  </Label>
                  <Input
                    id="apply-fee"
                    type="number"
                    min={0}
                    placeholder="Enter your proposed fee in INR"
                    value={proposedFee}
                    onChange={(e) => setProposedFee(e.target.value)}
                  />
                </div>
              )}

              {/* Portfolio / Content Samples */}
              <div className="space-y-1.5">
                <Label className="text-xs">Relevant Portfolio / Content Samples</Label>
                <div className="flex gap-2">
                  <Input
                    placeholder="https://instagram.com/reel/... or portfolio URL"
                    value={newPortfolioUrl}
                    onChange={(e) => setNewPortfolioUrl(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddPortfolio();
                      }
                    }}
                  />
                  <Button type="button" variant="outline" size="sm" onClick={handleAddPortfolio}>
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {portfolioUrls.length > 0 && (
                  <div className="space-y-1.5 pt-1">
                    {portfolioUrls.map((url) => (
                      <div
                        key={url}
                        className="flex items-center justify-between gap-2 text-xs bg-muted/50 px-2.5 py-1.5 rounded-md border border-border/60"
                      >
                        <span className="truncate text-foreground">{url}</span>
                        <button
                          type="button"
                          onClick={() => setPortfolioUrls((prev) => prev.filter((u) => u !== url))}
                          className="text-muted-foreground hover:text-destructive shrink-0"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Short Introduction */}
              <div className="space-y-1.5">
                <Label htmlFor="apply-intro" className="text-xs">Short Introduction *</Label>
                <Textarea
                  id="apply-intro"
                  rows={2}
                  placeholder="Introduce yourself, your niche, and audience..."
                  value={introduction}
                  onChange={(e) => setIntroduction(e.target.value)}
                />
              </div>

              {/* Why are you suitable */}
              <div className="space-y-1.5">
                <Label htmlFor="apply-suitability" className="text-xs">
                  Why are you suitable for this campaign? *
                </Label>
                <Textarea
                  id="apply-suitability"
                  rows={3}
                  placeholder="Highlight relevant past work, audience match, and creative idea..."
                  value={suitabilityNote}
                  onChange={(e) => setSuitabilityNote(e.target.value)}
                />
              </div>

              {/* Additional message */}
              <div className="space-y-1.5">
                <Label htmlFor="apply-msg" className="text-xs">Additional Message (Optional)</Label>
                <Textarea
                  id="apply-msg"
                  rows={2}
                  placeholder="Availability, questions, or turnaround notes..."
                  value={additionalMessage}
                  onChange={(e) => setAdditionalMessage(e.target.value)}
                />
              </div>

              {/* Confirm Deliverables & Terms */}
              <div className="flex items-start gap-2.5 rounded-lg border border-border p-3 bg-muted/20">
                <Checkbox
                  id="confirm-terms"
                  checked={confirmedTerms}
                  onCheckedChange={(checked) => setConfirmedTerms(Boolean(checked))}
                  className="mt-0.5"
                />
                <Label htmlFor="confirm-terms" className="text-xs text-muted-foreground leading-relaxed cursor-pointer">
                  I confirm that I can complete the required deliverables within the campaign timeline and accept the
                  campaign terms and guidelines.
                </Label>
              </div>

              {validationError && (
                <p className="text-xs text-destructive font-medium">{validationError}</p>
              )}
            </div>

            <DialogFooter className="gap-2">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Cancel
              </Button>
              <Button onClick={handleContinueToSummary}>Review Application</Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default CampaignApplyDialog;
