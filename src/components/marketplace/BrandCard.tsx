import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  Bookmark,
  ExternalLink,
  Globe,
  Instagram,
  MapPin,
  Megaphone,
  UserPlus,
  UserCheck,
  Youtube,
  Facebook,
  Twitter,
} from 'lucide-react';
import type { MarketplaceBrand } from '@/types/marketplace';
import { MatchScoreBadge, VerifiedBrandBadge } from './MarketplaceStatusBadge';
import { cn } from '@/lib/utils';

interface BrandCardProps {
  brand: MarketplaceBrand;
  isSaved?: boolean;
  isFollowing?: boolean;
  showMatchScore?: boolean;
  onSaveToggle?: (brandId: string, nextSaved: boolean) => void;
  onFollowToggle?: (brandId: string, nextFollowing: boolean) => void;
  onViewBrand: (brandId: string) => void;
  busy?: boolean;
}

const BrandCard: React.FC<BrandCardProps> = ({
  brand,
  isSaved = false,
  isFollowing = false,
  showMatchScore = false,
  onSaveToggle,
  onFollowToggle,
  onViewBrand,
  busy = false,
}) => {
  const initials = brand.company_name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const primaryIndustry = brand.industry?.[0] || 'Brand';
  const socialLinks = brand.social_links || {};

  return (
    <Card className="group border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all flex flex-col h-full overflow-hidden">
      <CardContent className="p-4 sm:p-5 flex flex-col flex-1 gap-3.5">
        {/* Header: Logo, Name, Verification, Save */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar className="h-12 w-12 rounded-xl border border-border shrink-0">
              <AvatarImage src={brand.logo_url || undefined} alt={brand.company_name} className="object-cover" />
              <AvatarFallback className="rounded-xl bg-primary/10 text-primary font-semibold text-sm">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <h3
                  onClick={() => onViewBrand(brand.id)}
                  className="font-semibold text-foreground text-sm sm:text-base truncate cursor-pointer hover:text-primary transition-colors"
                >
                  {brand.company_name}
                </h3>
                <VerifiedBrandBadge verified={brand.verification_status === 'verified'} />
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap">
                <Badge variant="outline" className="text-[11px] font-normal">
                  {primaryIndustry}
                </Badge>
                <MatchScoreBadge score={brand.match_score} enabled={showMatchScore} />
              </div>
            </div>
          </div>

          {onSaveToggle && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              disabled={busy}
              aria-label={isSaved ? 'Remove saved brand' : 'Save brand'}
              onClick={(e) => {
                e.stopPropagation();
                onSaveToggle(brand.id, !isSaved);
              }}
              className={cn('h-8 w-8 shrink-0', isSaved && 'text-primary bg-primary/10')}
            >
              <Bookmark className={cn('h-4 w-4', isSaved && 'fill-current')} />
            </Button>
          )}
        </div>

        {/* Short description */}
        <p className="text-xs sm:text-sm text-muted-foreground line-clamp-2 min-h-[2.5rem]">
          {brand.description || 'Approved brand partner looking for authentic creator collaborations.'}
        </p>

        {/* Location & Active Campaigns */}
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted-foreground">
          {brand.location && (
            <span className="inline-flex items-center gap-1 truncate max-w-[200px]">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{brand.location}</span>
            </span>
          )}
          <span className="inline-flex items-center gap-1 font-medium text-foreground">
            <Megaphone className="h-3.5 w-3.5 text-primary shrink-0" />
            {brand.active_campaigns_count || 0} active{' '}
            {(brand.active_campaigns_count || 0) === 1 ? 'campaign' : 'campaigns'}
          </span>
        </div>

        {/* Website & Social Links */}
        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
          <div className="flex items-center gap-2 min-w-0">
            {brand.website && (
              <a
                href={brand.website.startsWith('http') ? brand.website : `https://${brand.website}`}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary truncate max-w-[140px]"
              >
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Website</span>
                <ExternalLink className="h-3 w-3 shrink-0" />
              </a>
            )}
          </div>
          <div className="flex items-center gap-1.5">
            {socialLinks.instagram && (
              <a
                href={socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Instagram"
                className="p-1.5 rounded-md bg-muted/60 hover:bg-pink-50 text-pink-600 transition-colors"
              >
                <Instagram className="h-3.5 w-3.5" />
              </a>
            )}
            {socialLinks.youtube && (
              <a
                href={socialLinks.youtube}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="YouTube"
                className="p-1.5 rounded-md bg-muted/60 hover:bg-red-50 text-red-600 transition-colors"
              >
                <Youtube className="h-3.5 w-3.5" />
              </a>
            )}
            {socialLinks.facebook && (
              <a
                href={socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Facebook"
                className="p-1.5 rounded-md bg-muted/60 hover:bg-blue-50 text-blue-600 transition-colors"
              >
                <Facebook className="h-3.5 w-3.5" />
              </a>
            )}
            {socialLinks.twitter && (
              <a
                href={socialLinks.twitter}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label="Twitter"
                className="p-1.5 rounded-md bg-muted/60 hover:bg-sky-50 text-sky-500 transition-colors"
              >
                <Twitter className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-2 mt-auto pt-1">
          {onFollowToggle && (
            <Button
              type="button"
              variant={isFollowing ? 'secondary' : 'outline'}
              size="sm"
              disabled={busy}
              onClick={(e) => {
                e.stopPropagation();
                onFollowToggle(brand.id, !isFollowing);
              }}
              className="flex-1 h-9 text-xs gap-1.5"
            >
              {isFollowing ? <UserCheck className="h-3.5 w-3.5" /> : <UserPlus className="h-3.5 w-3.5" />}
              {isFollowing ? 'Following' : 'Follow'}
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            onClick={() => onViewBrand(brand.id)}
            className="flex-1 h-9 text-xs"
          >
            View Brand
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default BrandCard;
