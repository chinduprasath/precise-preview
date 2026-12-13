import { supabase } from '@/integrations/supabase/client';
import { isMissingSchemaError } from '@/data/marketplaceStore';
import { smmLocalStore } from '@/data/smmLocalStore';
import type {
  SmmAdCampaign,
  SmmBudgetTimelineRequirement,
  SmmBusinessInfo,
  SmmContentApprovalStatus,
  SmmContentItem,
  SmmObjectivesRequirement,
  SmmPlatformAccountDetail,
  SmmProposal,
  SmmRequest,
  SmmRequestStatus,
  SmmServicesRequirement,
  SmmWorkspace,
  SmmWorkspaceBundle,
} from '@/types/smm';

const sb = supabase as any;

const getCurrentUserId = async (): Promise<string | null> => {
  const { data } = await supabase.auth.getSession();
  return data.session?.user?.id || null;
};

export interface SubmitSmmRequestInput {
  business_info: SmmBusinessInfo;
  platforms_data: SmmPlatformAccountDetail[];
  services_data: SmmServicesRequirement;
  objectives_data: SmmObjectivesRequirement;
  budget_timeline_data: SmmBudgetTimelineRequirement;
}

export const submitSmmRequest = async (input: SubmitSmmRequestInput): Promise<SmmRequest> => {
  const userId = await getCurrentUserId();

  const { data, error } = await sb
    .from('smm_requests')
    .insert({
      business_user_id: userId,
      status: 'submitted',
      business_info: input.business_info,
      platforms_data: input.platforms_data,
      services_data: input.services_data,
      objectives_data: input.objectives_data,
      budget_timeline_data: input.budget_timeline_data,
    })
    .select('*')
    .single();

  if (error) {
    if (isMissingSchemaError(error) || !userId) {
      return smmLocalStore.createRequest({
        business_user_id: userId,
        ...input,
      });
    }
    throw error;
  }

  return {
    ...(data as SmmRequest),
    proposals: [],
    workspace_id: null,
  };
};

export const fetchSmmRequests = async (scope: 'mine' | 'all'): Promise<SmmRequest[]> => {
  const userId = await getCurrentUserId();

  let query = sb.from('smm_requests').select('*').order('created_at', { ascending: false });
  if (scope === 'mine' && userId) {
    query = query.eq('business_user_id', userId);
  }

  const { data: reqRows, error } = await query;

  if (error) {
    if (isMissingSchemaError(error)) {
      return smmLocalStore.listRequests();
    }
    throw error;
  }

  if (!reqRows || reqRows.length === 0) {
    const localList = smmLocalStore.listRequests();
    return localList;
  }

  const reqIds = reqRows.map((r: any) => r.id);
  const [{ data: propRows }, { data: wsRows }] = await Promise.all([
    sb.from('smm_proposals').select('*').in('request_id', reqIds).order('version', { ascending: false }),
    sb.from('smm_workspaces').select('id, request_id').in('request_id', reqIds),
  ]);

  const wsMap = new Map<string, string>();
  (wsRows || []).forEach((w: any) => wsMap.set(w.request_id, w.id));

  return reqRows.map((r: any) => ({
    ...r,
    proposals: (propRows || []).filter((p: any) => p.request_id === r.id),
    workspace_id: wsMap.get(r.id) || null,
  }));
};

export const updateSmmRequestStatus = async (
  requestId: string,
  status: SmmRequestStatus,
  internalNotes?: string,
  assignedManager?: string
): Promise<void> => {
  const payload: Record<string, any> = { status };
  if (internalNotes !== undefined) payload.internal_notes = internalNotes;
  if (assignedManager !== undefined) payload.assigned_manager = assignedManager;

  const { error } = await sb.from('smm_requests').update(payload).eq('id', requestId);
  if (error) {
    if (isMissingSchemaError(error) || requestId.startsWith('smm-req-')) {
      smmLocalStore.updateRequestStatus(requestId, status, internalNotes, assignedManager);
      return;
    }
    throw error;
  }
  smmLocalStore.updateRequestStatus(requestId, status, internalNotes, assignedManager);
};

export interface SaveSmmProposalInput {
  request_id: string;
  title: string;
  executive_summary: string;
  deliverables: SmmProposal['deliverables'];
  pricing: SmmProposal['pricing'];
  timeline: SmmProposal['timeline'];
  terms_and_conditions: string;
  sendImmediately: boolean;
}

export const saveSmmProposal = async (input: SaveSmmProposalInput): Promise<SmmProposal> => {
  const now = new Date().toISOString();
  const { data: existingProps, error: checkErr } = await sb
    .from('smm_proposals')
    .select('version')
    .eq('request_id', input.request_id)
    .order('version', { ascending: false })
    .limit(1);

  if (checkErr) {
    if (isMissingSchemaError(checkErr) || input.request_id.startsWith('smm-req-')) {
      return smmLocalStore.saveProposal(input);
    }
    throw checkErr;
  }

  const nextVersion = existingProps && existingProps.length > 0 ? Number(existingProps[0].version) + 1 : 1;

  const { data, error } = await sb
    .from('smm_proposals')
    .insert({
      request_id: input.request_id,
      version: nextVersion,
      title: input.title,
      executive_summary: input.executive_summary,
      deliverables: input.deliverables,
      pricing: input.pricing,
      timeline: input.timeline,
      terms_and_conditions: input.terms_and_conditions,
      status: input.sendImmediately ? 'sent' : 'draft',
      sent_at: input.sendImmediately ? now : null,
    })
    .select('*')
    .single();

  if (error) {
    if (isMissingSchemaError(error) || input.request_id.startsWith('smm-req-')) {
      return smmLocalStore.saveProposal(input);
    }
    throw error;
  }

  await sb
    .from('smm_requests')
    .update({ status: input.sendImmediately ? 'proposal_sent' : 'proposal_prepared' })
    .eq('id', input.request_id);

  return data as SmmProposal;
};

export const respondToSmmProposal = async (params: {
  proposalId: string;
  requestId: string;
  action: 'accept' | 'request_changes' | 'reject';
  feedback?: string;
}): Promise<{ workspaceId: string | null }> => {
  const now = new Date().toISOString();
  const nextPropStatus =
    params.action === 'accept'
      ? 'accepted'
      : params.action === 'request_changes'
        ? 'changes_requested'
        : 'rejected';

  const { error: propErr } = await sb
    .from('smm_proposals')
    .update({
      status: nextPropStatus,
      client_feedback: params.feedback?.trim() || null,
      responded_at: now,
    })
    .eq('id', params.proposalId);

  if (propErr) {
    if (isMissingSchemaError(propErr) || params.requestId.startsWith('smm-req-')) {
      const res = smmLocalStore.respondToProposal(
        params.proposalId,
        params.requestId,
        params.action,
        params.feedback
      );
      return { workspaceId: res.workspace?.id || null };
    }
    throw propErr;
  }

  let workspaceId: string | null = null;
  if (params.action === 'accept') {
    const [{ data: req }, { data: prop }, { data: existingWs }] = await Promise.all([
      sb.from('smm_requests').select('*').eq('id', params.requestId).maybeSingle(),
      sb.from('smm_proposals').select('*').eq('id', params.proposalId).maybeSingle(),
      sb.from('smm_workspaces').select('id').eq('request_id', params.requestId).maybeSingle(),
    ]);

    if (existingWs?.id) {
      workspaceId = existingWs.id;
    } else if (req) {
      const platforms = Array.isArray(req.platforms_data) ? req.platforms_data : [];
      const deliverables = Array.isArray(prop?.deliverables) ? prop.deliverables : [];

      const { data: createdWs } = await sb
        .from('smm_workspaces')
        .insert({
          request_id: params.requestId,
          proposal_id: params.proposalId,
          business_user_id: req.business_user_id,
          brand_name: req.business_info?.company_name || 'Client Brand',
          account_manager: req.assigned_manager || 'Ananya Verma (Account Lead)',
          strategist: 'Rohan Kulkarni (Social Strategist)',
          status: 'active',
          connected_accounts: platforms.map((pl: any, idx: number) => ({
            id: `acc-${idx + 1}`,
            platform: pl.platform,
            handle: pl.handle || '',
            profile_url: pl.profile_url || '',
            followers: pl.followers || '0',
            access_status: pl.has_ad_account ? 'connected' : 'pending_access',
            ad_account_linked: Boolean(pl.has_ad_account),
          })),
          onboarding_checklist: [
            { id: 'chk-1', title: 'Social Media Admin / Business Manager Access Shared', owner: 'client', completed: false },
            { id: 'chk-2', title: 'Brand Guidelines & Asset Folder Verified', owner: 'client', completed: true },
            { id: 'chk-3', title: 'Account Audit & 90-Day Strategy Finalized', owner: 'marketing_team', completed: true },
            { id: 'chk-4', title: 'First Month Content Calendar Submitted', owner: 'marketing_team', completed: false },
          ],
          monthly_deliverables_summary: deliverables.map((d: any) => ({
            label: d.service,
            platform: d.platform,
            completed: 0,
            target: Math.max(1, Number(d.quantity) || 1),
          })),
        })
        .select('id')
        .single();

      workspaceId = createdWs?.id || null;
    }
  }

  await sb
    .from('smm_requests')
    .update({
      status:
        params.action === 'accept'
          ? 'service_active'
          : params.action === 'request_changes'
            ? 'under_review'
            : 'rejected',
    })
    .eq('id', params.requestId);

  return { workspaceId };
};

export const fetchSmmWorkspaceBundle = async (workspaceId: string): Promise<SmmWorkspaceBundle | null> => {
  const { data: ws, error } = await sb
    .from('smm_workspaces')
    .select('*')
    .eq('id', workspaceId)
    .maybeSingle();

  if (error || !ws) {
    if (!error || isMissingSchemaError(error) || workspaceId.startsWith('smm-ws-')) {
      return smmLocalStore.getWorkspaceBundle(workspaceId);
    }
    throw error;
  }

  const [{ data: req }, { data: prop }, { data: content }, { data: ads }, { data: analytics }] = await Promise.all([
    sb.from('smm_requests').select('*').eq('id', ws.request_id).maybeSingle(),
    ws.proposal_id ? sb.from('smm_proposals').select('*').eq('id', ws.proposal_id).maybeSingle() : Promise.resolve({ data: null }),
    sb.from('smm_content_items').select('*').eq('workspace_id', workspaceId).order('scheduled_for', { ascending: true }),
    sb.from('smm_ad_campaigns').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: false }),
    sb.from('smm_analytics_snapshots').select('*').eq('workspace_id', workspaceId).order('created_at', { ascending: true }),
  ]);

  return {
    workspace: ws as SmmWorkspace,
    request: (req as SmmRequest) || null,
    proposal: (prop as SmmProposal) || null,
    contentItems: (content as SmmContentItem[]) || [],
    adCampaigns: (ads as SmmAdCampaign[]) || [],
    analytics: (analytics as any[]) || [],
  };
};

export const addSmmContentItem = async (
  input: Omit<SmmContentItem, 'id' | 'created_at' | 'updated_at' | 'published_at' | 'published_url' | 'client_feedback'>
): Promise<SmmContentItem> => {
  const { data, error } = await sb.from('smm_content_items').insert(input).select('*').single();
  if (error) {
    if (isMissingSchemaError(error) || input.workspace_id.startsWith('smm-ws-')) {
      return smmLocalStore.addContentItem(input);
    }
    throw error;
  }
  return data as SmmContentItem;
};

export const updateSmmContentStatus = async (params: {
  contentId: string;
  workspaceId: string;
  status: SmmContentApprovalStatus;
  feedback?: string;
  publishedUrl?: string;
}): Promise<void> => {
  const payload: Record<string, any> = { approval_status: params.status };
  if (params.feedback !== undefined) payload.client_feedback = params.feedback;
  if (params.status === 'published') payload.published_at = new Date().toISOString();
  if (params.publishedUrl !== undefined) payload.published_url = params.publishedUrl;

  const { error } = await sb.from('smm_content_items').update(payload).eq('id', params.contentId);
  if (error) {
    if (isMissingSchemaError(error) || params.workspaceId.startsWith('smm-ws-')) {
      smmLocalStore.updateContentStatus(params.contentId, params.status, params.feedback, params.publishedUrl);
      return;
    }
    throw error;
  }
  smmLocalStore.updateContentStatus(params.contentId, params.status, params.feedback, params.publishedUrl);
};

export const addSmmAdCampaign = async (
  input: Omit<SmmAdCampaign, 'id' | 'created_at' | 'updated_at'>
): Promise<SmmAdCampaign> => {
  const { data, error } = await sb.from('smm_ad_campaigns').insert(input).select('*').single();
  if (error) {
    if (isMissingSchemaError(error) || input.workspace_id.startsWith('smm-ws-')) {
      return smmLocalStore.addAdCampaign(input);
    }
    throw error;
  }
  return data as SmmAdCampaign;
};

export const toggleWorkspaceChecklist = async (
  workspaceId: string,
  taskId: string,
  currentChecklist: SmmWorkspace['onboarding_checklist']
): Promise<void> => {
  const nextList = currentChecklist.map((t) => (t.id === taskId ? { ...t, completed: !t.completed } : t));
  const { error } = await sb
    .from('smm_workspaces')
    .update({ onboarding_checklist: nextList })
    .eq('id', workspaceId);
  if (error) {
    if (isMissingSchemaError(error) || workspaceId.startsWith('smm-ws-')) {
      smmLocalStore.toggleChecklistTask(workspaceId, taskId);
      return;
    }
    throw error;
  }
  smmLocalStore.toggleChecklistTask(workspaceId, taskId);
};

export const updateWorkspaceAccountAccess = async (
  workspaceId: string,
  accountId: string,
  status: 'connected' | 'pending_access' | 'action_required',
  currentAccounts: SmmWorkspace['connected_accounts']
): Promise<void> => {
  const nextAccounts = currentAccounts.map((a) => (a.id === accountId ? { ...a, access_status: status } : a));
  const { error } = await sb
    .from('smm_workspaces')
    .update({ connected_accounts: nextAccounts })
    .eq('id', workspaceId);
  if (error) {
    if (isMissingSchemaError(error) || workspaceId.startsWith('smm-ws-')) {
      smmLocalStore.updateAccountAccess(workspaceId, accountId, status);
      return;
    }
    throw error;
  }
  smmLocalStore.updateAccountAccess(workspaceId, accountId, status);
};
