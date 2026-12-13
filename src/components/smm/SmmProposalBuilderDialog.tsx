import React, { useEffect, useState } from 'react';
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Plus, Send, Save, Trash2 } from 'lucide-react';
import type {
  SmmProposalDeliverable,
  SmmProposalTimelinePhase,
  SmmRequest,
} from '@/types/smm';
import { useSaveSmmProposal } from '@/hooks/useSmm';
import { formatINR } from '@/types/marketplace';
import { toast } from '@/hooks/use-toast';

interface SmmProposalBuilderDialogProps {
  request: SmmRequest | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SmmProposalBuilderDialog: React.FC<SmmProposalBuilderDialogProps> = ({
  request,
  open,
  onOpenChange,
}) => {
  const saveMutation = useSaveSmmProposal();

  const [title, setTitle] = useState('');
  const [executiveSummary, setExecutiveSummary] = useState('');
  const [deliverables, setDeliverables] = useState<SmmProposalDeliverable[]>([]);
  const [monthlyRetainer, setMonthlyRetainer] = useState<number>(85000);
  const [setupFee, setSetupFee] = useState<number>(15000);
  const [adManagementFee, setAdManagementFee] = useState<number>(20000);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'quarterly' | 'semi_annual'>('monthly');
  const [timeline, setTimeline] = useState<SmmProposalTimelinePhase[]>([]);
  const [terms, setTerms] = useState(
    'Monthly retainer billed upfront (Net 7). Paid ad budgets are billed directly to the client ad account. Client retains full ownership of all approved creatives.'
  );

  useEffect(() => {
    if (!request || !open) return;
    const latest = request.proposals?.[0];
    if (latest) {
      setTitle(latest.title);
      setExecutiveSummary(latest.executive_summary);
      setDeliverables(latest.deliverables || []);
      setMonthlyRetainer(Number(latest.pricing?.monthly_retainer) || 85000);
      setSetupFee(Number(latest.pricing?.setup_fee) || 0);
      setAdManagementFee(Number(latest.pricing?.ad_management_fee) || 0);
      setBillingCycle(latest.pricing?.billing_cycle || 'monthly');
      setTimeline(latest.timeline || []);
      setTerms(latest.terms_and_conditions || terms);
    } else {
      const plats = request.platforms_data.map((p) => p.platform).join(', ') || 'Instagram';
      setTitle(`${request.business_info.company_name} Social Media Management Retainer`);
      setExecutiveSummary(
        `Dedicated agency team delivering full-funnel content production, monthly calendar approvals, publishing, and performance optimization across ${plats}.`
      );
      setDeliverables([
        {
          service: 'Short-Form Video Reels / Shorts',
          platform: plats,
          quantity: 12,
          frequency: 'Monthly',
          description: 'End-to-end scripting, editing, hooks & captions',
        },
        {
          service: 'Carousels & Static Brand Posts',
          platform: plats,
          quantity: 10,
          frequency: 'Monthly',
          description: 'Custom-designed visual decks aligned with brand guidelines',
        },
        {
          service: 'Monthly Analytics & Strategy Review',
          platform: 'All Managed Channels',
          quantity: 1,
          frequency: 'Monthly',
          description: 'Executive growth report, attribution insights & next-month plan',
        },
      ]);
      setMonthlyRetainer(85000);
      setSetupFee(15000);
      setAdManagementFee(request.services_data.selected_services.includes('paid_advertising') ? 20000 : 0);
      setBillingCycle('monthly');
      setTimeline([
        { phase: 'Week 1: Audit & Onboarding', duration: 'Days 1–7', milestone: 'Account access setup, competitor benchmark & 90-day strategy' },
        { phase: 'Week 2: Content Production', duration: 'Days 8–14', milestone: 'First 2-week batch submitted in Client Workspace for approval' },
        { phase: 'Week 3–4: Go-Live & Optimization', duration: 'Days 15–30', milestone: 'Scheduled publishing live, ads launched & performance tracked' },
      ]);
    }
  }, [request, open]);

  const totalMonthly = (Number(monthlyRetainer) || 0) + (Number(adManagementFee) || 0);

  const handleSubmit = async (sendImmediately: boolean) => {
    if (!request) return;
    if (!title.trim() || !executiveSummary.trim() || deliverables.length === 0) {
      toast({
        title: 'Incomplete Proposal',
        description: 'Add a proposal title, summary, and at least one deliverable.',
        variant: 'destructive',
      });
      return;
    }

    await saveMutation.mutateAsync({
      request_id: request.id,
      title: title.trim(),
      executive_summary: executiveSummary.trim(),
      deliverables,
      pricing: {
        monthly_retainer: Number(monthlyRetainer) || 0,
        setup_fee: Number(setupFee) || 0,
        ad_management_fee: Number(adManagementFee) || 0,
        total_monthly: totalMonthly,
        billing_cycle: billingCycle,
      },
      timeline,
      terms_and_conditions: terms.trim(),
      sendImmediately,
    });
    onOpenChange(false);
  };

  if (!request) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            Prepare Custom Proposal — {request.business_info.company_name} ({request.request_code})
          </DialogTitle>
          <DialogDescription className="text-xs">
            Define deliverables, monthly pricing, and rollout milestones. Saving sets status to{' '}
            <strong>Proposal Prepared</strong>; sending delivers it to the client as{' '}
            <strong>Proposal Sent</strong>.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="space-y-1.5">
            <Label className="text-xs">Proposal Title *</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Executive Summary *</Label>
            <Textarea
              rows={3}
              value={executiveSummary}
              onChange={(e) => setExecutiveSummary(e.target.value)}
            />
          </div>

          {/* Deliverables */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold">Monthly Deliverables</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() =>
                  setDeliverables((prev) => [
                    ...prev,
                    { service: '', platform: 'Instagram', quantity: 4, frequency: 'Monthly', description: '' },
                  ])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Deliverable
              </Button>
            </div>
            <div className="space-y-2">
              {deliverables.map((d, idx) => (
                <div
                  key={idx}
                  className="grid grid-cols-1 sm:grid-cols-12 gap-2 p-3 rounded-lg border border-border bg-muted/20 items-center"
                >
                  <Input
                    className="sm:col-span-4 h-8 text-xs"
                    placeholder="Deliverable name"
                    value={d.service}
                    onChange={(e) =>
                      setDeliverables((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, service: e.target.value } : item))
                      )
                    }
                  />
                  <Input
                    className="sm:col-span-3 h-8 text-xs"
                    placeholder="Platform"
                    value={d.platform}
                    onChange={(e) =>
                      setDeliverables((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, platform: e.target.value } : item))
                      )
                    }
                  />
                  <Input
                    type="number"
                    min={1}
                    className="sm:col-span-2 h-8 text-xs"
                    placeholder="Qty"
                    value={d.quantity}
                    onChange={(e) =>
                      setDeliverables((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, quantity: Number(e.target.value) || 1 } : item))
                      )
                    }
                  />
                  <Input
                    className="sm:col-span-2 h-8 text-xs"
                    placeholder="Frequency"
                    value={d.frequency}
                    onChange={(e) =>
                      setDeliverables((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, frequency: e.target.value } : item))
                      )
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setDeliverables((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                  <Input
                    className="sm:col-span-12 h-8 text-xs"
                    placeholder="Deliverable details / scope notes"
                    value={d.description}
                    onChange={(e) =>
                      setDeliverables((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, description: e.target.value } : item))
                      )
                    }
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Pricing Breakdown */}
          <div className="rounded-xl border border-border p-4 bg-muted/20 space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold">Pricing Structure (INR)</Label>
              <span className="text-sm font-bold text-primary">
                Total Monthly: {formatINR(totalMonthly)}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
              <div className="space-y-1">
                <Label className="text-[11px]">Monthly Retainer (₹)</Label>
                <Input
                  type="number"
                  min={0}
                  value={monthlyRetainer}
                  onChange={(e) => setMonthlyRetainer(Number(e.target.value) || 0)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Ad Mgmt Fee (₹/mo)</Label>
                <Input
                  type="number"
                  min={0}
                  value={adManagementFee}
                  onChange={(e) => setAdManagementFee(Number(e.target.value) || 0)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">One-Time Setup Fee (₹)</Label>
                <Input
                  type="number"
                  min={0}
                  value={setupFee}
                  onChange={(e) => setSetupFee(Number(e.target.value) || 0)}
                  className="h-9 text-xs"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Billing Cycle</Label>
                <Select value={billingCycle} onValueChange={(v) => setBillingCycle(v as any)}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="semi_annual">Semi-Annual</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Rollout Timeline */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <Label className="text-xs font-bold">Implementation Timeline</Label>
              <Button
                type="button"
                size="sm"
                variant="outline"
                className="h-7 text-xs gap-1"
                onClick={() =>
                  setTimeline((prev) => [...prev, { phase: '', duration: '', milestone: '' }])
                }
              >
                <Plus className="h-3.5 w-3.5" />
                Add Phase
              </Button>
            </div>
            <div className="space-y-2">
              {timeline.map((t, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                  <Input
                    className="sm:col-span-3 h-8 text-xs"
                    placeholder="Phase"
                    value={t.phase}
                    onChange={(e) =>
                      setTimeline((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, phase: e.target.value } : item))
                      )
                    }
                  />
                  <Input
                    className="sm:col-span-2 h-8 text-xs"
                    placeholder="Duration"
                    value={t.duration}
                    onChange={(e) =>
                      setTimeline((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, duration: e.target.value } : item))
                      )
                    }
                  />
                  <Input
                    className="sm:col-span-6 h-8 text-xs"
                    placeholder="Key milestone deliverable"
                    value={t.milestone}
                    onChange={(e) =>
                      setTimeline((prev) =>
                        prev.map((item, i) => (i === idx ? { ...item, milestone: e.target.value } : item))
                      )
                    }
                  />
                  <Button
                    type="button"
                    size="icon"
                    variant="ghost"
                    className="h-8 w-8 text-muted-foreground hover:text-destructive"
                    onClick={() => setTimeline((prev) => prev.filter((_, i) => i !== idx))}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Terms &amp; Conditions</Label>
            <Textarea rows={2} value={terms} onChange={(e) => setTerms(e.target.value)} className="text-xs" />
          </div>
        </div>

        <DialogFooter className="gap-2">
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={saveMutation.isPending}
            onClick={() => handleSubmit(false)}
            className="gap-1.5"
          >
            <Save className="h-3.5 w-3.5" />
            Save Draft (Prepared)
          </Button>
          <Button
            size="sm"
            disabled={saveMutation.isPending}
            onClick={() => handleSubmit(true)}
            className="gap-1.5"
          >
            <Send className="h-3.5 w-3.5" />
            Send Proposal to Business
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default SmmProposalBuilderDialog;
