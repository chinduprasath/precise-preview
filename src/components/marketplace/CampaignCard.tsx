import React from 'react';
import { formatDistanceToNowStrict, isPast, format } from 'date-fns';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Bookmark,
  Calendar,
  MapPin,
  Users,
  CheckCircle2,
  Layers,
  Globe,
} from 'lucide-react';
import type { ApplicationStatus, MarketplaceCampaign } from '@/types/marketplace';
import { formatCampaignBudget, getCollaborationTypeLabel } from '@/types/marketplace';
import {
  ApplicationStatusBadge,
  CampaignStatusBadge,
  MatchScoreBadge,
  VerifiedBrandBadge,
} from './MarketplaceStatusBadge';
import { cn } from '@/lib/utils';

interface CampaignCardProps {
  campaign: MarketplaceCampaign;
  isSaved?: boolean;
  existingApplicationStatus?: ApplicationStatus | null;
  showMatchScore?: boolean;
  onSaveToggle?: (campaignId: string, shouldSave: boolean) => void;
  onApply?: (campaign: MarketplaceCampaign) => void;
  onViewCampaign: (campaignId: string) => void;
  busy?: boolean;
}

const CampaignCard: React.FC<CampaignCardProps> = ({
  campaign,
  isSaved = false,
  existingApplicationStatus = null,
  showMatchScore = false,
  onSaveToggle,
  onApply,
  onViewCampaign,
  busy = false,
}) => {
  const deadlineDate = new Date(campaign.application_deadline);
  const expired = isPast(deadlineDate);
  const slotsFull = campaign.accepted_count >= campaign.required_influencer_count;
  const canApply = !expired && !slotsFull && campaign.campaign_status === 'active' && !existingApplicationStatus;

  const brandName = campaign.brand?.company_name || 'Brand Partner';
  const brandInitials = brandName.slice(0, 2).toUpperCase();

  const deliverablesText =
    campaign.deliverables.length > 0
      ? campaign.deliverables.map((d) => `${d.count}× ${d.type}`).join(', ')
      : 'See brief for deliverables';

  const eligibilityText = (() => {
    const req = campaign.creator_requirements;
    const parts: string[] = [];
    if (req.influencer_categories?.length) parts.push(req.influencer_categories.slice(0, 2).join('/'));
    if (req.min_followers) parts.push(`${(req.min_followers / 1000).toFixed(0)}K+ followers`);
    if (req.min_engagement_rate) parts.push(`${req.min_engagement_rate}%+ ER`);
    return parts.length > 0 ? parts.join(' • ') : 'All eligible creators';
  })();

  return (
    <Card className="group border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col h-full overflow-hidden">
      {/* Cover image */}
      <div
        onClick={() => onViewCampaign(campaign.id)}
        className="relative h-36 sm:h-40 w-full bg-muted overflow-hidden cursor-pointer"
      >
        {campaign.cover_image_url ? (
          <img
            src={campaign.cover_image_url}
            alt={campaign.title}
            className="h-full w-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
        ) : (
          <div className="h-full w-full bg-primary/5 flex items-center justify-center">
            <Layers className="h-8 w-8 text-primary/40" />
          </div>
        )}

        {/* Top badges */}
        <div className="absolute top-2.5 left-2.5 right-2.5 flex items-start justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <Badge className="bg-background/90 text-foreground border border-border/80 backdrop-blur text-[11px] font-medium hover:bg-background/90">
              {campaign.category}
            </Badge>
            <CampaignStatusBadge
              status={expired ? 'completed' : campaign.campaign_status}
              className="bg-background/90 backdrop-blur"
            />
          </div>

          {onSaveToggle && (
            <Button
              type="button"
              variant="secondary"
              size="icon"
              disabled={busy}
              aria-label={isSaved ? 'Remove saved campaign' : 'Save campaign'}
              onClick={(e) => {
                e.stopPropagation();
                onSaveToggle(campaign.id, !isSaved);
              }}
              className={cn(
                'h-8 w-8 rounded-full bg-background/90 backdrop-blur border border-border/70 shrink-0',
                isSaved && 'text-primary'
              )}
            >
              <Bookmark className={cn('h-4 w-4', isSaved && 'fill-current')} />
            </Button>
          )}
        </div>

        {/* Match score */}
        {showMatchScore && campaign.match_score ? (
          <div className="absolute bottom-2.5 right-2.5">
            <MatchScoreBadge score={campaign.match_score} enabled />
          </div>
        ) : null}
      </div>

      <CardContent className="p-4 flex flex-col flex-1 gap-3">
        {/* Brand Row */}
        <div className="flex items-center gap-2 min-w-0">
          <Avatar className="h-6 w-6 rounded-md border border-border shrink-0">
            <AvatarImage src={campaign.brand?.logo_url || undefined} alt={brandName} />
            <AvatarFallback className="rounded-md bg-primary/10 text-primary text-[10px] font-semibold">
              {brandInitials}
            </AvatarFallback>
          </Avatar>
          <span className="text-xs font-medium text-muted-foreground truncate">{brandName}</span>
          <VerifiedBrandBadge verified={campaign.brand?.verification_status === 'verified'} className="py-0 px-1.5" />
        </div>

        {/* Title */}
        <h3
          onClick={() => onViewCampaign(campaign.id)}
          className="font-semibold text-sm sm:text-base text-foreground line-clamp-2 cursor-pointer hover:text-primary transition-colors leading-snug"
        >
          {campaign.title}
        </h3>

        {/* Budget & Collaboration Type */}
        <div className="flex items-center justify-between gap-2 bg-muted/40 rounded-lg px-3 py-2 border border-border/50">
          <div className="min-w-0">
            <p className="text-[11px] text-muted-foreground uppercase tracking-wide">Compensation</p>
            <p className="text-sm font-bold text-foreground truncate">{formatCampaignBudget(campaign)}</p>
          </div>
          <Badge variant="outline" className="text-[11px] shrink-0 bg-background">
            {getCollaborationTypeLabel(campaign.campaign_type)}
          </Badge>
        </div>

        {/* Platforms & Deliverables */}
        <div className="space-y-1.5 text-xs text-muted-foreground">
          <div className="flex flex-wrap gap-1.5">
            {campaign.platforms.map((platform) => (
              <Badge key={platform} variant="secondary" className="text-[11px] capitalize font-normal">
                {platform}
              </Badge>
            ))}
          </div>
          <p className="line-clamp-1">
            <span className="font-medium text-foreground">Deliverables:</span> {deliverablesText}
          </p>
          <p className="line-clamp-1">
            <span className="font-medium text-foreground">Eligibility:</span> {eligibilityText}
          </p>
        </div>

        {/* Location, Deadline & Applicants */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground pt-2 border-t border-border/60">
          <span className="inline-flex items-center gap-1">
            {campaign.is_remote ? <Globe className="h-3.5 w-3.5" /> : <MapPin className="h-3.5 w-3.5" />}
            {campaign.is_pan_india ? 'Pan India' : campaign.location || (campaign.is_remote ? 'Remote' : 'On-location')}
          </span>
          <span className={cn('inline-flex items-center gap-1', expired && 'text-rose-600 font-medium')}>
            <Calendar className="h-3.5 w-3.5" />
            {expired
              ? 'Closed'
              : `Due ${format(deadlineDate, 'dd MMM')} (${formatDistanceToNowStrict(deadlineDate)})`}
          </span>
          {campaign.show_applicant_count && (
            <span className="inline-flex items-center gap-1">
              <Users className="h-3.5 w-3.5" />
              {campaign.applicant_count} applied
            </span>
          )}
        </div>

        {/* Footer Actions */}
        <div className="flex items-center gap-2 mt-auto pt-1">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => onViewCampaign(campaign.id)}
            className="h-9 text-xs flex-1"
          >
            View Details
          </Button>
          {existingApplicationStatus ? (
            <div className="flex-1 flex justify-end">
              <ApplicationStatusBadge status={existingApplicationStatus} className="h-9 px-3 flex items-center" />
            </div>
          ) : onApply ? (
            <Button
              type="button"
              size="sm"
              disabled={!canApply}
              onClick={(e) => {
                e.stopPropagation();
                onApply(campaign);
              }}
              className="h-9 text-xs flex-1 gap-1"
            >
              {slotsFull ? 'Slots Filled' : expired ? 'Closed' : (
                <>
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Apply Now
                </>
              )}
            </Button>
          ) : null}
        </div>
      </CardContent>
    </Card>
  );
};

export default CampaignCard;
