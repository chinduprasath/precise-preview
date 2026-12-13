import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  addSmmAdCampaign,
  addSmmContentItem,
  fetchSmmRequests,
  fetchSmmWorkspaceBundle,
  respondToSmmProposal,
  saveSmmProposal,
  submitSmmRequest,
  toggleWorkspaceChecklist,
  updateSmmContentStatus,
  updateSmmRequestStatus,
  updateWorkspaceAccountAccess,
  type SaveSmmProposalInput,
  type SubmitSmmRequestInput,
} from '@/services/smmService';
import type { SmmAdCampaign, SmmContentApprovalStatus, SmmContentItem, SmmRequestStatus, SmmWorkspace } from '@/types/smm';
import { toast } from '@/hooks/use-toast';

export const useSmmRequests = (scope: 'mine' | 'all') =>
  useQuery({
    queryKey: ['smm-requests', scope],
    queryFn: () => fetchSmmRequests(scope),
  });

export const useSmmWorkspaceBundle = (workspaceId?: string) =>
  useQuery({
    queryKey: ['smm-workspace', workspaceId],
    queryFn: () => (workspaceId ? fetchSmmWorkspaceBundle(workspaceId) : null),
    enabled: Boolean(workspaceId),
  });

export const useSubmitSmmRequest = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SubmitSmmRequestInput) => submitSmmRequest(input),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: ['smm-requests'] });
      toast({
        title: 'Social Media Management Request Submitted',
        description: `Reference ID: ${created.request_code}. Our Marketing Operations team will review it shortly.`,
      });
    },
    onError: (err: any) => {
      toast({
        title: 'Submission Failed',
        description: err?.message || 'Unable to submit request right now.',
        variant: 'destructive',
      });
    },
  });
};

export const useUpdateSmmRequestStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      requestId: string;
      status: SmmRequestStatus;
      internalNotes?: string;
      assignedManager?: string;
    }) =>
      updateSmmRequestStatus(
        params.requestId,
        params.status,
        params.internalNotes,
        params.assignedManager
      ),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['smm-requests'] });
      toast({ title: 'Request Updated', description: 'Status and operations notes saved.' });
    },
  });
};

export const useSaveSmmProposal = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SaveSmmProposalInput) => saveSmmProposal(input),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['smm-requests'] });
      toast({
        title: vars.sendImmediately ? 'Proposal Sent to Business' : 'Proposal Draft Saved',
        description: vars.sendImmediately
          ? 'The client can now review, accept, or request changes to this proposal.'
          : 'Proposal saved under Proposal Prepared status.',
      });
    },
  });
};

export const useRespondToSmmProposal = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      proposalId: string;
      requestId: string;
      action: 'accept' | 'request_changes' | 'reject';
      feedback?: string;
    }) => respondToSmmProposal(params),
    onSuccess: (_data, vars) => {
      qc.invalidateQueries({ queryKey: ['smm-requests'] });
      qc.invalidateQueries({ queryKey: ['smm-workspace'] });
      if (vars.action === 'accept') {
        toast({
          title: 'Proposal Accepted — Workspace Ready!',
          description: 'Your dedicated Social Media Management workspace is now active.',
        });
      } else if (vars.action === 'request_changes') {
        toast({
          title: 'Change Request Sent',
          description: 'Our Marketing Operations team has received your revision notes.',
        });
      } else {
        toast({
          title: 'Proposal Declined',
          description: 'Your response has been recorded.',
        });
      }
    },
  });
};

export const useAddSmmContentItem = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (
      input: Omit<SmmContentItem, 'id' | 'created_at' | 'updated_at' | 'published_at' | 'published_url' | 'client_feedback'>
    ) => addSmmContentItem(input),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['smm-workspace', vars.workspace_id] });
      toast({ title: 'Content Added', description: 'Added to the workspace calendar & approval queue.' });
    },
  });
};

export const useUpdateSmmContentStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      contentId: string;
      workspaceId: string;
      status: SmmContentApprovalStatus;
      feedback?: string;
      publishedUrl?: string;
    }) => updateSmmContentStatus(params),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['smm-workspace', vars.workspaceId] });
      toast({
        title: 'Content Status Updated',
        description: `Item marked as ${vars.status.replace(/_/g, ' ')}.`,
      });
    },
  });
};

export const useAddSmmAdCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: Omit<SmmAdCampaign, 'id' | 'created_at' | 'updated_at'>) => addSmmAdCampaign(input),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['smm-workspace', vars.workspace_id] });
      toast({ title: 'Ad Campaign Created', description: 'Paid campaign added to the Advertising dashboard.' });
    },
  });
};

export const useToggleWorkspaceChecklist = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      workspaceId: string;
      taskId: string;
      currentChecklist: SmmWorkspace['onboarding_checklist'];
    }) => toggleWorkspaceChecklist(params.workspaceId, params.taskId, params.currentChecklist),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['smm-workspace', vars.workspaceId] });
    },
  });
};

export const useUpdateWorkspaceAccountAccess = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (params: {
      workspaceId: string;
      accountId: string;
      status: 'connected' | 'pending_access' | 'action_required';
      currentAccounts: SmmWorkspace['connected_accounts'];
    }) => updateWorkspaceAccountAccess(params.workspaceId, params.accountId, params.status, params.currentAccounts),
    onSuccess: (_d, vars) => {
      qc.invalidateQueries({ queryKey: ['smm-workspace', vars.workspaceId] });
      toast({ title: 'Account Access Updated' });
    },
  });
};
