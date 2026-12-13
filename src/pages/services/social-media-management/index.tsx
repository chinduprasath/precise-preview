import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft,
  ArrowRight,
  Briefcase,
  Calendar,
  CheckCircle2,
  FileText,
  Layers,
  MessageSquare,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { useRespondToSmmProposal, useSmmRequests } from '@/hooks/useSmm';
import { SmmStatusBadge } from '@/components/smm/SmmStatusBadge';
import { SMM_SERVICES_CATALOG, SMM_STATUS_META, type SmmProposal, type SmmRequest } from '@/types/smm';
import { formatINR } from '@/types/marketplace';

const SmmBusinessRequestsPage: React.FC = () => {
  const navigate = useNavigate();
  const { data: requests = [], isLoading } = useSmmRequests('mine');
  const respondMutation = useRespondToSmmProposal();

  const [reviewContext, setReviewContext] = useState<{ request: SmmRequest; proposal: SmmProposal } | null>(null);
  const [changeDialog, setChangeDialog] = useState<{ request: SmmRequest; proposal: SmmProposal } | null>(null);
  const [changeFeedback, setChangeFeedback] = useState('');

  const handleAcceptProposal = async (req: SmmRequest, prop: SmmProposal) => {
    const res = await respondMutation.mutateAsync({
      proposalId: prop.id,
      requestId: req.id,
      action: 'accept',
      feedback: 'Accepted via Business Portal',
    });
    setReviewContext(null);
    if (res.workspaceId) {
      navigate(`/services/social-media-management/workspace/${res.workspaceId}`);
    }
  };

  const handleSubmitChangeRequest = async () => {
    if (!changeDialog || !changeFeedback.trim()) return;
    await respondMutation.mutateAsync({
      proposalId: changeDialog.proposal.id,
      requestId: changeDialog.request.id,
      action: 'request_changes',
      feedback: changeFeedback.trim(),
    });
    setChangeFeedback('');
    setChangeDialog(null);
    setReviewContext(null);
  };

  const handleRejectProposal = async (req: SmmRequest, prop: SmmProposal) => {
    await respondMutation.mutateAsync({
      proposalId: prop.id,
      requestId: req.id,
      action: 'reject',
      feedback: 'Declined by business',
    });
    setReviewContext(null);
  };

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 md:pb-8">
          <div className="max-w-6xl mx-auto space-y-6">
            {/* Top Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => navigate('/services')}
                  className="gap-1.5 -ml-2 mb-1 h-8 text-xs text-muted-foreground"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Services
                </Button>
                <h1 className="text-xl sm:text-2xl font-bold text-foreground flex items-center gap-2">
                  <Briefcase className="h-6 w-6 text-primary" />
                  <span>Social Media Management Requests &amp; Workspaces</span>
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  Track your agency service requests, review customized proposals from our marketing team, and access your active client workspace.
                </p>
              </div>

              <Button
                onClick={() => navigate('/services/social-media-management/request')}
                className="gap-2 font-semibold shadow-sm"
              >
                <Sparkles className="h-4 w-4" />
                Request Social Media Management
              </Button>
            </div>

            {isLoading ? (
              <div className="space-y-4">
                <Skeleton className="h-40 rounded-xl" />
                <Skeleton className="h-40 rounded-xl" />
              </div>
            ) : requests.length === 0 ? (
              <Card className="border border-border p-12 text-center space-y-3">
                <Briefcase className="h-10 w-10 text-muted-foreground/40 mx-auto" />
                <h3 className="font-semibold text-foreground">No Social Media Management Requests Yet</h3>
                <p className="text-xs text-muted-foreground max-w-md mx-auto">
                  Submit a Social Media Management request to let our in-house marketing team handle your content
                  creation, calendars, publishing, paid ads, and analytics.
                </p>
                <Button onClick={() => navigate('/services/social-media-management/request')} className="mt-2">
                  Request Social Media Management
                </Button>
              </Card>
            ) : (
              <div className="space-y-4">
                {requests.map((req) => {
                  const latestProposal = req.proposals?.[0] || null;
                  const meta = SMM_STATUS_META[req.status];
                  return (
                    <Card key={req.id} className="border border-border overflow-hidden">
                      <CardHeader className="pb-3 bg-muted/20 border-b border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                              {req.request_code}
                            </span>
                            <CardTitle className="text-base">{req.business_info.company_name}</CardTitle>
                            <SmmStatusBadge status={req.status} />
                          </div>
                          <CardDescription className="text-xs">
                            {meta.description} • Submitted {format(new Date(req.created_at), 'dd MMM yyyy')}
                          </CardDescription>
                        </div>

                        <div className="flex items-center gap-2 flex-wrap">
                          {latestProposal && (req.status === 'proposal_sent' || latestProposal.status === 'sent') && (
                            <Button
                              size="sm"
                              onClick={() => setReviewContext({ request: req, proposal: latestProposal })}
                              className="gap-1.5 text-xs bg-purple-600 hover:bg-purple-700 text-white"
                            >
                              <FileText className="h-3.5 w-3.5" />
                              Review Custom Proposal (v{latestProposal.version})
                            </Button>
                          )}

                          {req.workspace_id && (req.status === 'service_active' || req.status === 'accepted') && (
                            <Button
                              size="sm"
                              onClick={() =>
                                navigate(`/services/social-media-management/workspace/${req.workspace_id}`)
                              }
                              className="gap-1.5 text-xs"
                            >
                              <span>Open Client Workspace</span>
                              <ArrowRight className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
                      </CardHeader>

                      <CardContent className="p-4 sm:p-5 space-y-4">
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                          <div>
                            <p className="text-muted-foreground mb-1">Platforms ({req.platforms_data.length})</p>
                            <div className="flex flex-wrap gap-1.5">
                              {req.platforms_data.map((p) => (
                                <Badge key={p.platform} variant="secondary" className="capitalize text-[11px]">
                                  {p.platform} {p.handle ? `(${p.handle})` : ''}
                                </Badge>
                              ))}
                            </div>
                          </div>

                          <div>
                            <p className="text-muted-foreground mb-1">Requested Services</p>
                            <div className="flex flex-wrap gap-1.5">
                              {req.services_data.selected_services.slice(0, 4).map((sid) => {
                                const label = SMM_SERVICES_CATALOG.find((s) => s.id === sid)?.label || sid;
                                return (
                                  <Badge key={sid} variant="outline" className="text-[10px]">
                                    {label}
                                  </Badge>
                                );
                              })}
                              {req.services_data.selected_services.length > 4 && (
                                <Badge variant="outline" className="text-[10px]">
                                  +{req.services_data.selected_services.length - 4} more
                                </Badge>
                              )}
                            </div>
                          </div>

                          <div>
                            <p className="text-muted-foreground mb-1">Budget &amp; Timeline</p>
                            <p className="font-semibold text-foreground">
                              {req.budget_timeline_data.monthly_budget_range}
                            </p>
                            <p className="text-muted-foreground mt-0.5 flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              {req.budget_timeline_data.contract_duration}
                            </p>
                          </div>
                        </div>

                        {/* Latest Proposal Strip if prepared/accepted/revision */}
                        {latestProposal && (
                          <div className="rounded-lg border border-border bg-muted/30 p-3.5 flex flex-wrap items-center justify-between gap-3 text-xs">
                            <div className="space-y-0.5">
                              <p className="font-semibold text-foreground flex items-center gap-2">
                                <Layers className="h-3.5 w-3.5 text-primary" />
                                {latestProposal.title} (v{latestProposal.version})
                              </p>
                              <p className="text-muted-foreground">
                                Monthly Investment: <strong>{formatINR(latestProposal.pricing.total_monthly)}</strong>
                                {latestProposal.pricing.setup_fee > 0
                                  ? ` + ${formatINR(latestProposal.pricing.setup_fee)} onboarding`
                                  : ''}{' '}
                                • {latestProposal.deliverables.length} deliverables
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="outline"
                              className="h-8 text-xs"
                              onClick={() => setReviewContext({ request: req, proposal: latestProposal })}
                            >
                              View Proposal Details
                            </Button>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Proposal Full Review Dialog */}
      <Dialog open={Boolean(reviewContext)} onOpenChange={(o) => !o && setReviewContext(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {reviewContext && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="outline" className="font-mono text-xs">
                    {reviewContext.request.request_code}
                  </Badge>
                  <Badge variant="secondary" className="text-xs">
                    Proposal v{reviewContext.proposal.version}
                  </Badge>
                </div>
                <DialogTitle className="pt-1">{reviewContext.proposal.title}</DialogTitle>
                <DialogDescription className="text-xs leading-relaxed">
                  {reviewContext.proposal.executive_summary}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5 py-2 text-xs">
                {/* Pricing Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="p-3 rounded-lg border border-border bg-muted/30">
                    <p className="text-muted-foreground">Monthly Retainer</p>
                    <p className="text-base font-bold text-foreground mt-0.5">
                      {formatINR(reviewContext.proposal.pricing.monthly_retainer)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/30">
                    <p className="text-muted-foreground">Ad Management</p>
                    <p className="text-base font-bold text-foreground mt-0.5">
                      {formatINR(reviewContext.proposal.pricing.ad_management_fee)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-border bg-muted/30">
                    <p className="text-muted-foreground">One-Time Setup</p>
                    <p className="text-base font-bold text-foreground mt-0.5">
                      {formatINR(reviewContext.proposal.pricing.setup_fee)}
                    </p>
                  </div>
                  <div className="p-3 rounded-lg border border-primary/30 bg-primary/5">
                    <p className="text-primary font-medium">Total Monthly</p>
                    <p className="text-base font-bold text-primary mt-0.5">
                      {formatINR(reviewContext.proposal.pricing.total_monthly)}
                    </p>
                  </div>
                </div>

                {/* Deliverables */}
                <div className="space-y-2">
                  <h4 className="font-bold text-foreground text-sm">Included Monthly Deliverables</h4>
                  <div className="divide-y divide-border rounded-xl border border-border overflow-hidden">
                    {reviewContext.proposal.deliverables.map((d, idx) => (
                      <div key={idx} className="p-3 flex items-start justify-between gap-3 bg-card">
                        <div>
                          <p className="font-semibold text-foreground">{d.service}</p>
                          <p className="text-muted-foreground mt-0.5">{d.description}</p>
                        </div>
                        <div className="text-right shrink-0">
                          <Badge variant="secondary" className="text-[11px]">
                            {d.quantity} / {d.frequency}
                          </Badge>
                          <p className="text-[10px] text-muted-foreground mt-1">{d.platform}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Timeline */}
                {reviewContext.proposal.timeline.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-bold text-foreground text-sm">Onboarding &amp; Delivery Timeline</h4>
                    <div className="space-y-2">
                      {reviewContext.proposal.timeline.map((t, idx) => (
                        <div key={idx} className="p-3 rounded-lg border border-border bg-muted/20 flex flex-wrap justify-between gap-2">
                          <div>
                            <p className="font-semibold text-foreground">{t.phase}</p>
                            <p className="text-muted-foreground">{t.milestone}</p>
                          </div>
                          <Badge variant="outline" className="h-fit text-[10px]">
                            {t.duration}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {reviewContext.proposal.terms_and_conditions && (
                  <div className="p-3 rounded-lg bg-muted/30 border border-border text-muted-foreground">
                    <span className="font-semibold text-foreground">Terms: </span>
                    {reviewContext.proposal.terms_and_conditions}
                  </div>
                )}
              </div>

              <DialogFooter className="gap-2 flex-wrap">
                {reviewContext.proposal.status === 'sent' ? (
                  <>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-destructive hover:text-destructive gap-1"
                      disabled={respondMutation.isPending}
                      onClick={() => handleRejectProposal(reviewContext.request, reviewContext.proposal)}
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Decline
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="gap-1.5"
                      onClick={() => setChangeDialog(reviewContext)}
                    >
                      <MessageSquare className="h-3.5 w-3.5" />
                      Request Changes
                    </Button>
                    <Button
                      size="sm"
                      disabled={respondMutation.isPending}
                      onClick={() => handleAcceptProposal(reviewContext.request, reviewContext.proposal)}
                      className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Accept Proposal &amp; Activate Workspace
                    </Button>
                  </>
                ) : (
                  <Button variant="outline" size="sm" onClick={() => setReviewContext(null)}>
                    Close
                  </Button>
                )}
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Request Proposal Changes Dialog */}
      <Dialog open={Boolean(changeDialog)} onOpenChange={(o) => !o && setChangeDialog(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Request Proposal Changes</DialogTitle>
            <DialogDescription className="text-xs">
              Tell our Marketing Operations team what pricing, deliverables, or timeline adjustments you would like.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={4}
            value={changeFeedback}
            onChange={(e) => setChangeFeedback(e.target.value)}
            placeholder="e.g., Could we start with 12 Reels/month and add LinkedIn company page management?"
            className="text-xs"
          />
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setChangeDialog(null)}>
              Cancel
            </Button>
            <Button
              size="sm"
              disabled={!changeFeedback.trim() || respondMutation.isPending}
              onClick={handleSubmitChangeRequest}
            >
              Send Revision Request
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <MobileBottomNav />
    </div>
  );
};

export default SmmBusinessRequestsPage;
