import React, { useState } from 'react';
import { format } from 'date-fns';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Building2, CheckCircle2, Megaphone, ShieldCheck, Sparkles, XCircle } from 'lucide-react';
import {
  useAdminBrandsForReview,
  useAdminCampaignsForReview,
  useAdminReviewBrand,
  useAdminReviewCampaign,
} from '@/hooks/useMarketplace';
import { CampaignStatusBadge, VerifiedBrandBadge } from '@/components/marketplace/MarketplaceStatusBadge';
import { formatCampaignBudget, getCollaborationTypeLabel, type MarketplaceBrand, type MarketplaceCampaign } from '@/types/marketplace';

const AdminMarketplaceApprovalsPage: React.FC = () => {
  const { data: brands = [], isLoading: loadingBrands } = useAdminBrandsForReview();
  const { data: campaigns = [], isLoading: loadingCampaigns } = useAdminCampaignsForReview();
  const reviewBrand = useAdminReviewBrand();
  const reviewCampaign = useAdminReviewCampaign();

  const [rejectTarget, setRejectTarget] = useState<
    { type: 'brand'; item: MarketplaceBrand } | { type: 'campaign'; item: MarketplaceCampaign } | null
  >(null);
  const [rejectReason, setRejectReason] = useState('');

  const pendingBrandCount = brands.filter((b) => b.publication_status === 'pending_approval').length;
  const pendingCampaignCount = campaigns.filter(
    (c) => c.approval_status === 'pending' || c.campaign_status === 'pending_approval'
  ).length;

  const handleConfirmReject = async () => {
    if (!rejectTarget) return;
    if (rejectTarget.type === 'brand') {
      await reviewBrand.mutateAsync({
        brandId: rejectTarget.item.id,
        updates: {
          publication_status: 'rejected',
          verification_status: 'rejected',
          rejection_reason: rejectReason.trim() || 'Does not meet marketplace guidelines.',
        },
      });
    } else {
      await reviewCampaign.mutateAsync({
        campaignId: rejectTarget.item.id,
        updates: {
          approval_status: 'rejected',
          campaign_status: 'rejected',
          rejection_reason: rejectReason.trim() || 'Campaign brief requires updates before publishing.',
        },
      });
    }
    setRejectTarget(null);
    setRejectReason('');
  };

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-primary" />
                <span>Marketplace Approvals</span>
              </h1>
              <p className="text-sm text-muted-foreground mt-0.5">
                Review and approve submitted brands and campaigns before they become discoverable in the marketplace.
              </p>
            </div>

            <Tabs defaultValue="campaigns" className="space-y-5">
              <TabsList>
                <TabsTrigger value="campaigns" className="gap-2">
                  <Megaphone className="h-4 w-4" />
                  Campaign Submissions
                  {pendingCampaignCount > 0 && <Badge variant="secondary">{pendingCampaignCount} pending</Badge>}
                </TabsTrigger>
                <TabsTrigger value="brands" className="gap-2">
                  <Building2 className="h-4 w-4" />
                  Brand Submissions
                  {pendingBrandCount > 0 && <Badge variant="secondary">{pendingBrandCount} pending</Badge>}
                </TabsTrigger>
              </TabsList>

              {/* Campaigns Review Tab */}
              <TabsContent value="campaigns" className="space-y-3 mt-0">
                {loadingCampaigns ? (
                  <Skeleton className="h-40 w-full rounded-xl" />
                ) : campaigns.length === 0 ? (
                  <Card className="p-10 text-center text-sm text-muted-foreground">
                    No campaigns found for review.
                  </Card>
                ) : (
                  campaigns.map((c) => (
                    <Card key={c.id} className="border border-border">
                      <CardContent className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-base text-foreground">{c.title}</span>
                            <CampaignStatusBadge status={c.campaign_status} />
                            <Badge variant="outline" className="text-xs capitalize">
                              Approval: {c.approval_status}
                            </Badge>
                            {c.is_featured && (
                              <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-100 text-xs gap-1">
                                <Sparkles className="h-3 w-3" />
                                Featured
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Brand: <strong className="text-foreground">{c.brand?.company_name || c.brand_id}</strong> •{' '}
                            {c.category} • {getCollaborationTypeLabel(c.campaign_type)} • Budget: {formatCampaignBudget(c)} •
                            Slots: {c.required_influencer_count} • Due: {format(new Date(c.application_deadline), 'dd MMM yyyy')}
                          </p>
                          <p className="text-xs text-muted-foreground line-clamp-2">{c.description}</p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1.5 mr-2">
                            <Switch
                              id={`feat-${c.id}`}
                              checked={c.is_featured}
                              onCheckedChange={(checked) =>
                                reviewCampaign.mutate({
                                  campaignId: c.id,
                                  updates: { approval_status: c.approval_status, is_featured: checked },
                                })
                              }
                            />
                            <Label htmlFor={`feat-${c.id}`} className="text-xs">Featured</Label>
                          </div>

                          <Button
                            size="sm"
                            disabled={reviewCampaign.isPending || c.approval_status === 'approved'}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs"
                            onClick={() =>
                              reviewCampaign.mutate({
                                campaignId: c.id,
                                updates: { approval_status: 'approved', campaign_status: 'active', rejection_reason: null },
                              })
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Approve & Publish
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            disabled={reviewCampaign.isPending}
                            className="text-destructive hover:text-destructive gap-1.5 text-xs"
                            onClick={() => { setRejectTarget({ type: 'campaign', item: c }); setRejectReason(''); }}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </TabsContent>

              {/* Brands Review Tab */}
              <TabsContent value="brands" className="space-y-3 mt-0">
                {loadingBrands ? (
                  <Skeleton className="h-40 w-full rounded-xl" />
                ) : brands.length === 0 ? (
                  <Card className="p-10 text-center text-sm text-muted-foreground">
                    No brand profiles found for review.
                  </Card>
                ) : (
                  brands.map((b) => (
                    <Card key={b.id} className="border border-border">
                      <CardContent className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="space-y-1.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-base text-foreground">{b.company_name}</span>
                            <VerifiedBrandBadge verified={b.verification_status === 'verified'} />
                            <Badge variant="outline" className="text-xs capitalize">
                              Publication: {b.publication_status.replace(/_/g, ' ')}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {(b.industry || []).join(', ') || 'No industry set'} • {b.location || 'Location not set'} •{' '}
                            {b.website || 'No website'}
                          </p>
                          {b.description && <p className="text-xs text-muted-foreground line-clamp-2">{b.description}</p>}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <div className="flex items-center gap-1.5 mr-2">
                            <Switch
                              id={`direct-pub-${b.id}`}
                              checked={b.can_direct_publish}
                              onCheckedChange={(checked) =>
                                reviewBrand.mutate({
                                  brandId: b.id,
                                  updates: { can_direct_publish: checked },
                                })
                              }
                            />
                            <Label htmlFor={`direct-pub-${b.id}`} className="text-xs">Direct Publish</Label>
                          </div>

                          <Button
                            size="sm"
                            disabled={
                              reviewBrand.isPending ||
                              (b.publication_status === 'published' && b.verification_status === 'verified')
                            }
                            className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5 text-xs"
                            onClick={() =>
                              reviewBrand.mutate({
                                brandId: b.id,
                                updates: {
                                  publication_status: 'published',
                                  verification_status: 'verified',
                                  rejection_reason: null,
                                },
                              })
                            }
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Verify & Publish
                          </Button>

                          <Button
                            variant="outline"
                            size="sm"
                            disabled={reviewBrand.isPending}
                            className="text-destructive hover:text-destructive gap-1.5 text-xs"
                            onClick={() => { setRejectTarget({ type: 'brand', item: b }); setRejectReason(''); }}
                          >
                            <XCircle className="h-3.5 w-3.5" />
                            Reject
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>

      <Dialog open={Boolean(rejectTarget)} onOpenChange={(o) => !o && setRejectTarget(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject {rejectTarget?.type === 'brand' ? 'Brand Profile' : 'Campaign'}</DialogTitle>
            <DialogDescription>Provide a reason so the business knows what to update before resubmitting.</DialogDescription>
          </DialogHeader>
          <Textarea
            rows={3}
            placeholder="Reason for rejection..."
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
          />
          <DialogFooter>
            <Button variant="outline" onClick={() => setRejectTarget(null)}>Cancel</Button>
            <Button variant="destructive" onClick={handleConfirmReject}>Confirm Rejection</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminMarketplaceApprovalsPage;
