import React, { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { format } from 'date-fns';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  ArrowUpRight,
  Briefcase,
  Building2,
  FileText,
  Search,
  Sparkles,
  UserCog,
} from 'lucide-react';
import { useSmmRequests, useUpdateSmmRequestStatus } from '@/hooks/useSmm';
import { SmmStatusBadge } from '@/components/smm/SmmStatusBadge';
import SmmProposalBuilderDialog from '@/components/smm/SmmProposalBuilderDialog';
import { SMM_SERVICES_CATALOG, SMM_STATUS_META, type SmmRequest, type SmmRequestStatus } from '@/types/smm';
import { formatINR } from '@/types/marketplace';

const ALL_STATUSES: Array<'all' | SmmRequestStatus> = [
  'all',
  'submitted',
  'under_review',
  'proposal_prepared',
  'proposal_sent',
  'accepted',
  'service_active',
  'rejected',
];

const SmmOperationsWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const { data: requests = [], isLoading } = useSmmRequests('all');
  const updateStatusMutation = useUpdateSmmRequestStatus();

  const [statusFilter, setStatusFilter] = useState<'all' | SmmRequestStatus>('all');
  const [search, setSearch] = useState('');
  const [selectedReq, setSelectedReq] = useState<SmmRequest | null>(null);
  const [proposalTarget, setProposalTarget] = useState<SmmRequest | null>(null);
  const [editStatus, setEditStatus] = useState<SmmRequestStatus>('under_review');
  const [editManager, setEditManager] = useState('');
  const [editNotes, setEditNotes] = useState('');

  const openInspector = (req: SmmRequest) => {
    setSelectedReq(req);
    setEditStatus(req.status);
    setEditManager(req.assigned_manager || 'Ananya Verma (Account Lead)');
    setEditNotes(req.internal_notes || '');
  };

  const counts = useMemo(() => {
    const map: Record<string, number> = { all: requests.length };
    requests.forEach((r) => {
      map[r.status] = (map[r.status] || 0) + 1;
    });
    return map;
  }, [requests]);

  const filtered = useMemo(() => {
    return requests.filter((r) => {
      if (statusFilter !== 'all' && r.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const hit =
          r.request_code.toLowerCase().includes(q) ||
          r.business_info.company_name.toLowerCase().includes(q) ||
          r.business_info.contact_name.toLowerCase().includes(q) ||
          r.business_info.industry.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [requests, statusFilter, search]);

  const handleSaveOpsUpdate = async () => {
    if (!selectedReq) return;
    await updateStatusMutation.mutateAsync({
      requestId: selectedReq.id,
      status: editStatus,
      assignedManager: editManager,
      internalNotes: editNotes,
    });
    setSelectedReq((prev) =>
      prev ? { ...prev, status: editStatus, assigned_manager: editManager, internal_notes: editNotes } : null
    );
  };

  return (
    <div className="space-y-6">
      {/* KPI Pipeline Row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {[
          { label: 'Total Requests', value: counts.all || 0 },
          { label: 'Submitted', value: counts.submitted || 0 },
          { label: 'Under Review', value: counts.under_review || 0 },
          { label: 'Prepared', value: counts.proposal_prepared || 0 },
          { label: 'Proposal Sent', value: counts.proposal_sent || 0 },
          { label: 'Service Active', value: (counts.service_active || 0) + (counts.accepted || 0) },
          { label: 'Rejected', value: counts.rejected || 0 },
        ].map((k) => (
          <Card key={k.label} className="border border-border">
            <CardContent className="p-3.5">
              <p className="text-[11px] text-muted-foreground">{k.label}</p>
              <p className="text-xl font-bold text-foreground mt-1">{k.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
          {ALL_STATUSES.map((st) => (
            <Button
              key={st}
              size="sm"
              variant={statusFilter === st ? 'default' : 'outline'}
              onClick={() => setStatusFilter(st)}
              className="h-8 text-xs shrink-0"
            >
              {st === 'all' ? 'All' : SMM_STATUS_META[st].label} ({counts[st] || 0})
            </Button>
          ))}
        </div>

        <div className="relative w-full md:w-72">
          <Search className="h-3.5 w-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search request ID, brand, contact..."
            className="pl-8 h-9 text-xs"
          />
        </div>
      </div>

      {/* Requests List */}
      {isLoading ? (
        <Card className="p-8 text-center text-xs text-muted-foreground">Loading SMM operations queue...</Card>
      ) : filtered.length === 0 ? (
        <Card className="p-10 text-center space-y-2">
          <Briefcase className="h-8 w-8 text-muted-foreground/40 mx-auto" />
          <p className="text-sm font-semibold text-foreground">No Social Media Management requests match</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((req) => {
            const latestProp = req.proposals?.[0];
            return (
              <Card key={req.id} className="border border-border hover:border-primary/40 transition-colors">
                <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded">
                        {req.request_code}
                      </span>
                      <span className="font-bold text-sm text-foreground">{req.business_info.company_name}</span>
                      <SmmStatusBadge status={req.status} />
                      {latestProp?.status === 'changes_requested' && (
                        <Badge variant="outline" className="text-[10px] bg-amber-50 text-amber-700 border-amber-300">
                          Client Requested Changes
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {req.business_info.contact_name} ({req.business_info.email}) • {req.business_info.industry} •{' '}
                      {req.budget_timeline_data.monthly_budget_range}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                      {req.platforms_data.map((p) => (
                        <Badge key={p.platform} variant="secondary" className="text-[10px] capitalize">
                          {p.platform}
                        </Badge>
                      ))}
                      <span className="text-[11px] text-muted-foreground ml-1">
                        Submitted {format(new Date(req.created_at), 'dd MMM yyyy')}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 flex-wrap shrink-0">
                    <Button size="sm" variant="outline" className="h-8 text-xs" onClick={() => openInspector(req)}>
                      Inspect Brief
                    </Button>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="h-8 text-xs gap-1.5"
                      onClick={() => setProposalTarget(req)}
                    >
                      <FileText className="h-3.5 w-3.5" />
                      {latestProp ? `Revise Proposal (v${latestProp.version})` : 'Prepare Proposal'}
                    </Button>
                    {req.workspace_id && (
                      <Button
                        size="sm"
                        className="h-8 text-xs gap-1"
                        onClick={() =>
                          navigate(`/services/social-media-management/workspace/${req.workspace_id}`)
                        }
                      >
                        <span>Workspace</span>
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Full Brief Inspector & Operations Status Drawer */}
      <Dialog open={Boolean(selectedReq)} onOpenChange={(o) => !o && setSelectedReq(null)}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          {selectedReq && (
            <>
              <DialogHeader>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-mono text-xs font-bold text-primary">{selectedReq.request_code}</span>
                  <SmmStatusBadge status={selectedReq.status} />
                </div>
                <DialogTitle className="flex items-center gap-2">
                  <Building2 className="h-5 w-5 text-primary" />
                  {selectedReq.business_info.company_name}
                </DialogTitle>
                <DialogDescription className="text-xs">
                  {selectedReq.business_info.contact_name} • {selectedReq.business_info.email} •{' '}
                  {selectedReq.business_info.phone || 'No phone provided'}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-2 text-xs">
                {/* Operations Controls */}
                <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-3">
                  <p className="font-bold text-foreground flex items-center gap-1.5">
                    <UserCog className="h-4 w-4 text-primary" />
                    Marketing Operations Controls
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-[11px]">Workflow Status</Label>
                      <Select value={editStatus} onValueChange={(v) => setEditStatus(v as SmmRequestStatus)}>
                        <SelectTrigger className="h-9 text-xs bg-background">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {ALL_STATUSES.filter((s) => s !== 'all').map((s) => (
                            <SelectItem key={s} value={s} className="text-xs">
                              {SMM_STATUS_META[s as SmmRequestStatus].label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-[11px]">Assigned Account Manager</Label>
                      <Input
                        value={editManager}
                        onChange={(e) => setEditManager(e.target.value)}
                        className="h-9 text-xs bg-background"
                      />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <Label className="text-[11px]">Internal Operations Notes</Label>
                    <Textarea
                      rows={2}
                      value={editNotes}
                      onChange={(e) => setEditNotes(e.target.value)}
                      className="text-xs bg-background"
                    />
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        const target = selectedReq;
                        setSelectedReq(null);
                        setProposalTarget(target);
                      }}
                      className="gap-1.5 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5" />
                      Open Proposal Builder
                    </Button>
                    <Button
                      size="sm"
                      disabled={updateStatusMutation.isPending}
                      onClick={handleSaveOpsUpdate}
                      className="text-xs"
                    >
                      Save Status &amp; Notes
                    </Button>
                  </div>
                </div>

                {/* Client Feedback on Latest Proposal if any */}
                {selectedReq.proposals?.[0]?.client_feedback && (
                  <div className="rounded-lg border border-amber-300 bg-amber-50/70 dark:bg-amber-950/30 p-3">
                    <p className="font-semibold text-amber-800 dark:text-amber-300">
                      Client Feedback (Proposal v{selectedReq.proposals[0].version}):
                    </p>
                    <p className="text-amber-900 dark:text-amber-200 mt-1">
                      {selectedReq.proposals[0].client_feedback}
                    </p>
                  </div>
                )}

                {/* Brief Breakdown */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl border border-border space-y-1.5">
                    <p className="font-bold text-foreground">Platforms &amp; Accounts</p>
                    {selectedReq.platforms_data.map((p) => (
                      <div key={p.platform} className="py-1 border-b border-border/50 last:border-0">
                        <span className="font-semibold capitalize">{p.platform}</span>{' '}
                        <span className="text-muted-foreground">
                          {p.handle} • {p.followers || 'N/A'} followers • {p.has_ad_account ? 'Ad Account Ready' : 'No Ad Account'}
                        </span>
                        {p.profile_url && (
                          <div className="text-[11px] text-primary truncate">{p.profile_url}</div>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="p-3.5 rounded-xl border border-border space-y-1.5">
                    <p className="font-bold text-foreground">Required Marketing Services</p>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedReq.services_data.selected_services.map((sid) => (
                        <Badge key={sid} variant="secondary" className="text-[10px]">
                          {SMM_SERVICES_CATALOG.find((s) => s.id === sid)?.label || sid}
                        </Badge>
                      ))}
                    </div>
                    {selectedReq.services_data.paid_ad_spend && (
                      <p className="text-muted-foreground pt-1">
                        Ad Spend: <strong>{selectedReq.services_data.paid_ad_spend}</strong> ({selectedReq.services_data.target_roas_or_cpa || 'No target ROAS'})
                      </p>
                    )}
                    {selectedReq.services_data.monthly_deliverables_volume && (
                      <p className="text-muted-foreground">
                        Expected Volume: <strong>{selectedReq.services_data.monthly_deliverables_volume}</strong>
                      </p>
                    )}
                  </div>
                </div>

                <div className="p-3.5 rounded-xl border border-border space-y-1.5">
                  <p className="font-bold text-foreground">Objectives, Audience &amp; Budget</p>
                  <p className="text-muted-foreground">
                    <strong>Objectives:</strong> {selectedReq.objectives_data.primary_objectives.join(', ')}
                  </p>
                  <p className="text-muted-foreground">
                    <strong>Target Audience:</strong> Age {selectedReq.objectives_data.target_audience_age},{' '}
                    {selectedReq.objectives_data.target_audience_gender}, Locations:{' '}
                    {selectedReq.objectives_data.target_locations || 'Pan India'}
                  </p>
                  <p className="text-muted-foreground">
                    <strong>Budget &amp; Duration:</strong> {selectedReq.budget_timeline_data.monthly_budget_range} •{' '}
                    {selectedReq.budget_timeline_data.contract_duration}
                  </p>
                  {selectedReq.budget_timeline_data.additional_notes && (
                    <p className="text-muted-foreground">
                      <strong>Notes:</strong> {selectedReq.budget_timeline_data.additional_notes}
                    </p>
                  )}
                  {selectedReq.budget_timeline_data.attachments.length > 0 && (
                    <div className="pt-1 flex flex-wrap gap-1.5">
                      {selectedReq.budget_timeline_data.attachments.map((a, idx) => (
                        <Badge key={idx} variant="outline" className="text-[10px] gap-1">
                          <FileText className="h-3 w-3" />
                          {a.name}
                        </Badge>
                      ))}
                    </div>
                  )}
                </div>

                {selectedReq.proposals && selectedReq.proposals.length > 0 && (
                  <div className="p-3.5 rounded-xl border border-border space-y-1.5">
                    <p className="font-bold text-foreground">Proposal History</p>
                    {selectedReq.proposals.map((p) => (
                      <div key={p.id} className="flex items-center justify-between py-1 border-b border-border/50 last:border-0">
                        <span>
                          <strong>v{p.version}</strong> — {p.title} ({formatINR(p.pricing.total_monthly)}/mo)
                        </span>
                        <Badge variant="outline" className="capitalize text-[10px]">
                          {p.status.replace(/_/g, ' ')}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Proposal Builder Modal */}
      <SmmProposalBuilderDialog
        request={proposalTarget}
        open={Boolean(proposalTarget)}
        onOpenChange={(o) => !o && setProposalTarget(null)}
      />
    </div>
  );
};

export default SmmOperationsWorkspace;
