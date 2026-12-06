import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from '@/hooks/use-toast';
import {
  adminReviewBrand,
  adminReviewCampaign,
  createBusinessCampaign,
  deleteUserNotification,
  duplicateBusinessCampaign,
  fetchAdminBrandsForReview,
  fetchAdminCampaignsForReview,
  fetchBrandById,
  fetchBrandCampaigns,
  fetchBusinessCampaigns,
  fetchCampaignApplications,
  fetchCampaignById,
  fetchCampaignCollaborations,
  fetchCreatorEntitlements,
  fetchInfluencerApplications,
  fetchInfluencerContext,
  fetchOwnBrandProfile,
  fetchPublishedBrands,
  fetchPublishedCampaigns,
  fetchSavedBrands,
  fetchSavedCampaigns,
  fetchUserNotifications,
  markAllNotificationsRead,
  markNotificationRead,
  submitCampaignApplication,
  submitCampaignReport,
  toggleBrandPreference,
  toggleSaveCampaign,
  updateApplicationStatus,
  updateBusinessCampaign,
  updateBusinessCampaignStatus,
  updateCollaborationRecord,
  upsertOwnBrandProfile,
  withdrawCampaignApplication,
  type CreateCampaignInput,
  type SubmitApplicationInput,
} from '@/services/marketplaceService';
import type {
  ApplicationStatus,
  BrandFilters,
  CampaignCollaboration,
  CampaignFilters,
  CampaignStatus,
  MarketplaceBrand,
  MarketplaceCampaign,
} from '@/types/marketplace';

export const marketplaceKeys = {
  entitlements: ['marketplace', 'entitlements'] as const,
  influencerCtx: ['marketplace', 'influencer-context'] as const,
  brands: (filters?: Partial<BrandFilters>) => ['marketplace', 'brands', filters] as const,
  brand: (id: string) => ['marketplace', 'brand', id] as const,
  ownBrand: ['marketplace', 'own-brand'] as const,
  brandCampaigns: (brandId: string) => ['marketplace', 'brand-campaigns', brandId] as const,
  campaigns: (filters?: Partial<CampaignFilters>) => ['marketplace', 'campaigns', filters] as const,
  campaign: (id: string) => ['marketplace', 'campaign', id] as const,
  businessCampaigns: ['marketplace', 'business-campaigns'] as const,
  influencerApplications: ['marketplace', 'influencer-applications'] as const,
  campaignApplications: (campaignId: string) => ['marketplace', 'campaign-applications', campaignId] as const,
  collaborations: (campaignId?: string) => ['marketplace', 'collaborations', campaignId || 'all'] as const,
  savedBrands: ['marketplace', 'saved-brands'] as const,
  savedCampaigns: ['marketplace', 'saved-campaigns'] as const,
  adminBrands: ['marketplace', 'admin-brands'] as const,
  adminCampaigns: ['marketplace', 'admin-campaigns'] as const,
  notifications: ['marketplace', 'notifications'] as const,
};

export const useCreatorEntitlements = () =>
  useQuery({
    queryKey: marketplaceKeys.entitlements,
    queryFn: fetchCreatorEntitlements,
    staleTime: 60_000,
  });

export const useInfluencerContext = () =>
  useQuery({
    queryKey: marketplaceKeys.influencerCtx,
    queryFn: fetchInfluencerContext,
    staleTime: 60_000,
  });

export const usePublishedBrands = (filters?: Partial<BrandFilters>) => {
  const { data: ctx } = useInfluencerContext();
  return useQuery({
    queryKey: [...marketplaceKeys.brands(filters), ctx?.userId || 'anon'],
    queryFn: () => fetchPublishedBrands(filters, ctx ?? null),
  });
};

export const useBrandDetail = (brandId: string | undefined) =>
  useQuery({
    queryKey: marketplaceKeys.brand(brandId || ''),
    queryFn: () => fetchBrandById(brandId!),
    enabled: Boolean(brandId),
  });

export const useOwnBrandProfile = () =>
  useQuery({
    queryKey: marketplaceKeys.ownBrand,
    queryFn: fetchOwnBrandProfile,
  });

export const useUpsertOwnBrandProfile = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (updates: Partial<MarketplaceBrand> & { company_name: string }) =>
      upsertOwnBrandProfile(updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.ownBrand });
      qc.invalidateQueries({ queryKey: ['marketplace', 'brands'] });
      toast({ title: 'Brand Profile Saved', description: 'Your marketplace brand settings have been updated.' });
    },
    onError: (err: any) => {
      toast({ title: 'Could not update brand profile', description: err.message, variant: 'destructive' });
    },
  });
};

export const useBrandCampaigns = (brandId: string | undefined) =>
  useQuery({
    queryKey: marketplaceKeys.brandCampaigns(brandId || ''),
    queryFn: () => fetchBrandCampaigns(brandId!),
    enabled: Boolean(brandId),
  });

export const usePublishedCampaigns = (filters?: Partial<CampaignFilters>) => {
  const { data: ctx } = useInfluencerContext();
  return useQuery({
    queryKey: [...marketplaceKeys.campaigns(filters), ctx?.userId || 'anon'],
    queryFn: () => fetchPublishedCampaigns(filters, ctx ?? null),
  });
};

export const useCampaignDetail = (campaignId: string | undefined) =>
  useQuery({
    queryKey: marketplaceKeys.campaign(campaignId || ''),
    queryFn: () => fetchCampaignById(campaignId!),
    enabled: Boolean(campaignId),
  });

// Business Campaign Management Hooks
export const useBusinessCampaigns = () =>
  useQuery({
    queryKey: marketplaceKeys.businessCampaigns,
    queryFn: fetchBusinessCampaigns,
  });

export const useCreateCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateCampaignInput) => createBusinessCampaign(input),
    onSuccess: (created) => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.businessCampaigns });
      qc.invalidateQueries({ queryKey: ['marketplace', 'campaigns'] });
      toast({
        title:
          created.campaign_status === 'active'
            ? 'Campaign Published'
            : created.campaign_status === 'pending_approval'
              ? 'Submitted for Approval'
              : 'Draft Saved',
        description:
          created.campaign_status === 'active'
            ? `"${created.title}" is now live in the Campaign Marketplace.`
            : created.campaign_status === 'pending_approval'
              ? `"${created.title}" was submitted to administrators for approval.`
              : `"${created.title}" has been saved as a draft.`,
      });
    },
    onError: (err: any) => {
      toast({ title: 'Failed to save campaign', description: err.message, variant: 'destructive' });
    },
  });
};

export const useUpdateCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: Partial<CreateCampaignInput> }) =>
      updateBusinessCampaign(id, input),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.businessCampaigns });
      qc.invalidateQueries({ queryKey: marketplaceKeys.campaign(updated.id) });
      qc.invalidateQueries({ queryKey: ['marketplace', 'campaigns'] });
      toast({ title: 'Campaign Updated', description: `"${updated.title}" has been updated.` });
    },
    onError: (err: any) => {
      toast({ title: 'Update Failed', description: err.message, variant: 'destructive' });
    },
  });
};

export const useUpdateCampaignStatus = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: CampaignStatus }) =>
      updateBusinessCampaignStatus(id, status),
    onSuccess: (updated) => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.businessCampaigns });
      qc.invalidateQueries({ queryKey: marketplaceKeys.campaign(updated.id) });
      qc.invalidateQueries({ queryKey: ['marketplace', 'campaigns'] });
      toast({
        title: 'Status Updated',
        description: `Campaign status changed to ${updated.campaign_status.replace(/_/g, ' ')}.`,
      });
    },
    onError: (err: any) => {
      toast({ title: 'Status Update Failed', description: err.message, variant: 'destructive' });
    },
  });
};

export const useDuplicateCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (campaign: MarketplaceCampaign) => duplicateBusinessCampaign(campaign),
    onSuccess: (copy) => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.businessCampaigns });
      toast({ title: 'Campaign Duplicated', description: `Created draft "${copy.title}".` });
    },
    onError: (err: any) => {
      toast({ title: 'Duplicate Failed', description: err.message, variant: 'destructive' });
    },
  });
};

// Applications & Collaborations Hooks
export const useInfluencerApplications = () =>
  useQuery({
    queryKey: marketplaceKeys.influencerApplications,
    queryFn: fetchInfluencerApplications,
  });

export const useSubmitApplication = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (input: SubmitApplicationInput) => submitCampaignApplication(input),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.influencerApplications });
      qc.invalidateQueries({ queryKey: marketplaceKeys.campaign(vars.campaign_id) });
      qc.invalidateQueries({ queryKey: ['marketplace', 'campaigns'] });
      toast({
        title: 'Application Submitted',
        description: 'The brand has been notified. Track your status in Applications.',
      });
    },
    onError: (err: any) => {
      toast({ title: 'Application Failed', description: err.message, variant: 'destructive' });
    },
  });
};

export const useWithdrawApplication = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (applicationId: string) => withdrawCampaignApplication(applicationId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.influencerApplications });
      toast({ title: 'Application Withdrawn', description: 'Your application has been withdrawn.' });
    },
    onError: (err: any) => {
      toast({ title: 'Unable to withdraw', description: err.message, variant: 'destructive' });
    },
  });
};

export const useCampaignApplications = (campaignId: string | undefined) =>
  useQuery({
    queryKey: marketplaceKeys.campaignApplications(campaignId || ''),
    queryFn: () => fetchCampaignApplications(campaignId!),
    enabled: Boolean(campaignId),
  });

export const useUpdateApplicationStatus = (campaignId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      applicationId,
      status,
      decisionNote,
    }: {
      applicationId: string;
      status: ApplicationStatus;
      decisionNote?: string;
    }) => updateApplicationStatus(applicationId, status, decisionNote),
    onSuccess: (_, vars) => {
      if (campaignId) {
        qc.invalidateQueries({ queryKey: marketplaceKeys.campaignApplications(campaignId) });
        qc.invalidateQueries({ queryKey: marketplaceKeys.campaign(campaignId) });
        qc.invalidateQueries({ queryKey: marketplaceKeys.collaborations(campaignId) });
      }
      qc.invalidateQueries({ queryKey: marketplaceKeys.businessCampaigns });
      toast({
        title: 'Application Updated',
        description:
          vars.status === 'accepted'
            ? 'Creator accepted! A collaboration record has been created and the creator has been notified.'
            : `Application marked as ${vars.status.replace(/_/g, ' ')}.`,
      });
    },
    onError: (err: any) => {
      toast({ title: 'Action Failed', description: err.message, variant: 'destructive' });
    },
  });
};

export const useCampaignCollaborations = (campaignId?: string) =>
  useQuery({
    queryKey: marketplaceKeys.collaborations(campaignId),
    queryFn: () => fetchCampaignCollaborations(campaignId),
  });

export const useUpdateCollaboration = (campaignId?: string) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      updates,
    }: {
      id: string;
      updates: Partial<
        Pick<
          CampaignCollaboration,
          'completed_deliverables_count' | 'collaboration_status' | 'payment_status' | 'metrics'
        >
      >;
    }) => updateCollaborationRecord(id, updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.collaborations(campaignId) });
      toast({ title: 'Collaboration Updated', description: 'Deliverable and performance progress saved.' });
    },
    onError: (err: any) => {
      toast({ title: 'Update Failed', description: err.message, variant: 'destructive' });
    },
  });
};

// Saved Items Hooks
export const useSavedBrands = () =>
  useQuery({
    queryKey: marketplaceKeys.savedBrands,
    queryFn: fetchSavedBrands,
  });

export const useToggleBrandPreference = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      brandId,
      field,
      nextValue,
    }: {
      brandId: string;
      field: 'is_saved' | 'is_following';
      nextValue: boolean;
    }) => toggleBrandPreference(brandId, field, nextValue),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.savedBrands });
      qc.invalidateQueries({ queryKey: ['marketplace', 'brands'] });
      qc.invalidateQueries({ queryKey: marketplaceKeys.brand(vars.brandId) });
      toast({
        title: vars.field === 'is_following'
          ? (vars.nextValue ? 'Following Brand' : 'Unfollowed Brand')
          : (vars.nextValue ? 'Brand Saved' : 'Removed from Saved Brands'),
      });
    },
    onError: (err: any) => {
      toast({ title: 'Could not update brand', description: err.message, variant: 'destructive' });
    },
  });
};

export const useSavedCampaigns = () =>
  useQuery({
    queryKey: marketplaceKeys.savedCampaigns,
    queryFn: fetchSavedCampaigns,
  });

export const useToggleSaveCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ campaignId, shouldSave }: { campaignId: string; shouldSave: boolean }) =>
      toggleSaveCampaign(campaignId, shouldSave),
    onSuccess: (_, vars) => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.savedCampaigns });
      toast({
        title: vars.shouldSave ? 'Campaign Saved' : 'Removed from Saved Campaigns',
      });
    },
    onError: (err: any) => {
      toast({ title: 'Could not update saved campaigns', description: err.message, variant: 'destructive' });
    },
  });
};

export const useSubmitCampaignReport = () =>
  useMutation({
    mutationFn: ({ campaignId, reason, details }: { campaignId: string; reason: string; details?: string }) =>
      submitCampaignReport(campaignId, reason, details),
    onSuccess: () => {
      toast({ title: 'Report Submitted', description: 'Thank you. Our moderation team will review this campaign.' });
    },
    onError: (err: any) => {
      toast({ title: 'Report Failed', description: err.message, variant: 'destructive' });
    },
  });

// Admin Approvals Hooks
export const useAdminBrandsForReview = () =>
  useQuery({
    queryKey: marketplaceKeys.adminBrands,
    queryFn: fetchAdminBrandsForReview,
  });

export const useAdminReviewBrand = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      brandId,
      updates,
    }: {
      brandId: string;
      updates: Parameters<typeof adminReviewBrand>[1];
    }) => adminReviewBrand(brandId, updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.adminBrands });
      qc.invalidateQueries({ queryKey: ['marketplace', 'brands'] });
      toast({ title: 'Brand Status Updated' });
    },
    onError: (err: any) => {
      toast({ title: 'Admin Action Failed', description: err.message, variant: 'destructive' });
    },
  });
};

export const useAdminCampaignsForReview = () =>
  useQuery({
    queryKey: marketplaceKeys.adminCampaigns,
    queryFn: fetchAdminCampaignsForReview,
  });

export const useAdminReviewCampaign = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({
      campaignId,
      updates,
    }: {
      campaignId: string;
      updates: Parameters<typeof adminReviewCampaign>[1];
    }) => adminReviewCampaign(campaignId, updates),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: marketplaceKeys.adminCampaigns });
      qc.invalidateQueries({ queryKey: ['marketplace', 'campaigns'] });
      toast({ title: 'Campaign Review Saved' });
    },
    onError: (err: any) => {
      toast({ title: 'Admin Action Failed', description: err.message, variant: 'destructive' });
    },
  });
};

// Notifications Hooks
export const useNotifications = () =>
  useQuery({
    queryKey: marketplaceKeys.notifications,
    queryFn: fetchUserNotifications,
  });

export const useMarkNotificationRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: markNotificationRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: marketplaceKeys.notifications }),
  });
};

export const useMarkAllNotificationsRead = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: markAllNotificationsRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: marketplaceKeys.notifications }),
  });
};

export const useDeleteNotification = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: deleteUserNotification,
    onSuccess: () => qc.invalidateQueries({ queryKey: marketplaceKeys.notifications }),
  });
};
