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
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import {
  BRAND_INDUSTRIES,
  CAMPAIGN_PLATFORMS,
  COLLABORATION_TYPES,
  INFLUENCER_TIERS,
  type MarketplaceBrand,
} from '@/types/marketplace';
import { useOwnBrandProfile, useUpsertOwnBrandProfile } from '@/hooks/useMarketplace';

interface BrandMarketplaceSettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const BrandMarketplaceSettingsDialog: React.FC<BrandMarketplaceSettingsDialogProps> = ({
  open,
  onOpenChange,
}) => {
  const { data: brand } = useOwnBrandProfile();
  const upsertMutation = useUpsertOwnBrandProfile();

  const [companyName, setCompanyName] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [website, setWebsite] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');
  const [country, setCountry] = useState('India');
  const [industries, setIndustries] = useState<string[]>([]);
  const [productsInput, setProductsInput] = useState('');
  const [instagram, setInstagram] = useState('');
  const [youtube, setYoutube] = useState('');
  const [facebook, setFacebook] = useState('');
  const [twitter, setTwitter] = useState('');
  const [preferredCategories, setPreferredCategories] = useState<string[]>([]);
  const [preferredPlatforms, setPreferredPlatforms] = useState<string[]>([]);
  const [preferredFollowerRanges, setPreferredFollowerRanges] = useState<string[]>([]);
  const [preferredAudienceLocations, setPreferredAudienceLocations] = useState('');
  const [collaborationTypes, setCollaborationTypes] = useState<string[]>([]);
  const [avgBudgetMin, setAvgBudgetMin] = useState('');
  const [avgBudgetMax, setAvgBudgetMax] = useState('');
  const [discloseAvgBudget, setDiscloseAvgBudget] = useState(false);
  const [allowDirectContact, setAllowDirectContact] = useState(false);

  useEffect(() => {
    if (open && brand) {
      setCompanyName(brand.company_name || '');
      setDescription(brand.description || '');
      setLogoUrl(brand.logo_url || '');
      setCoverUrl(brand.cover_image_url || '');
      setWebsite(brand.website || '');
      setCity(brand.city || '');
      setState(brand.state || '');
      setCountry(brand.country || 'India');
      setIndustries(brand.industry || []);
      setProductsInput((brand.products_services || []).join(', '));
      setInstagram(brand.social_links?.instagram || '');
      setYoutube(brand.social_links?.youtube || '');
      setFacebook(brand.social_links?.facebook || '');
      setTwitter(brand.social_links?.twitter || '');
      setPreferredCategories(brand.preferred_categories || []);
      setPreferredPlatforms(brand.preferred_platforms || []);
      setPreferredFollowerRanges(brand.preferred_follower_ranges || []);
      setPreferredAudienceLocations((brand.preferred_audience_locations || []).join(', '));
      setCollaborationTypes(brand.collaboration_types || []);
      setAvgBudgetMin(brand.avg_campaign_budget_min != null ? String(brand.avg_campaign_budget_min) : '');
      setAvgBudgetMax(brand.avg_campaign_budget_max != null ? String(brand.avg_campaign_budget_max) : '');
      setDiscloseAvgBudget(brand.disclose_avg_budget);
      setAllowDirectContact(brand.allow_direct_contact);
    }
  }, [open, brand]);

  const toggle = (list: string[], val: string, setter: React.Dispatch<React.SetStateAction<string[]>>) => {
    setter(list.includes(val) ? list.filter((i) => i !== val) : [...list, val]);
  };

  const handleSubmit = async (publishStatus?: MarketplaceBrand['publication_status']) => {
    if (!companyName.trim()) return;
    const location = [city.trim(), state.trim(), country.trim()].filter(Boolean).join(', ');
    await upsertMutation.mutateAsync({
      company_name: companyName.trim(),
      description: description.trim() || null,
      logo_url: logoUrl.trim() || null,
      cover_image_url: coverUrl.trim() || null,
      website: website.trim() || null,
      city: city.trim() || null,
      state: state.trim() || null,
      country: country.trim() || 'India',
      location: location || null,
      industry: industries,
      products_services: productsInput
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      social_links: {
        ...(instagram.trim() ? { instagram: instagram.trim() } : {}),
        ...(youtube.trim() ? { youtube: youtube.trim() } : {}),
        ...(facebook.trim() ? { facebook: facebook.trim() } : {}),
        ...(twitter.trim() ? { twitter: twitter.trim() } : {}),
      },
      preferred_categories: preferredCategories,
      preferred_platforms: preferredPlatforms,
      preferred_follower_ranges: preferredFollowerRanges,
      preferred_audience_locations: preferredAudienceLocations
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      collaboration_types: collaborationTypes,
      avg_campaign_budget_min: avgBudgetMin ? Number(avgBudgetMin) : null,
      avg_campaign_budget_max: avgBudgetMax ? Number(avgBudgetMax) : null,
      disclose_avg_budget: discloseAvgBudget,
      allow_direct_contact: allowDirectContact,
      ...(publishStatus ? { publication_status: publishStatus } : {}),
    });
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Brand Marketplace Profile</DialogTitle>
          <DialogDescription>
            Configure how your brand appears to creators in the Brand Marketplace. Admin approval is required before
            public publication.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Brand Name *</Label>
              <Input value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Your Brand Name" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Official Website</Label>
              <Input value={website} onChange={(e) => setWebsite(e.target.value)} placeholder="https://yourbrand.com" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Logo Image URL</Label>
              <Input value={logoUrl} onChange={(e) => setLogoUrl(e.target.value)} placeholder="https://..." />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Cover Image URL</Label>
              <Input value={coverUrl} onChange={(e) => setCoverUrl(e.target.value)} placeholder="https://..." />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Brand Description</Label>
            <Textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Tell creators about your brand, mission, and products..."
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">City</Label>
              <Input value={city} onChange={(e) => setCity(e.target.value)} placeholder="Mumbai" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">State</Label>
              <Input value={state} onChange={(e) => setState(e.target.value)} placeholder="Maharashtra" />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Country</Label>
              <Input value={country} onChange={(e) => setCountry(e.target.value)} placeholder="India" />
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Industry / Categories</Label>
            <div className="flex flex-wrap gap-1.5">
              {BRAND_INDUSTRIES.map((ind) => (
                <Badge
                  key={ind}
                  variant={industries.includes(ind) ? 'default' : 'outline'}
                  className="cursor-pointer text-xs"
                  onClick={() => toggle(industries, ind, setIndustries)}
                >
                  {ind}
                </Badge>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs">Products & Services (comma-separated)</Label>
            <Input
              value={productsInput}
              onChange={(e) => setProductsInput(e.target.value)}
              placeholder="Skincare serums, Organic cleansers, Sunscreens"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Instagram URL</Label>
              <Input value={instagram} onChange={(e) => setInstagram(e.target.value)} placeholder="https://instagram.com/..." />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">YouTube URL</Label>
              <Input value={youtube} onChange={(e) => setYoutube(e.target.value)} placeholder="https://youtube.com/..." />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Facebook URL</Label>
              <Input value={facebook} onChange={(e) => setFacebook(e.target.value)} placeholder="https://facebook.com/..." />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Twitter / X URL</Label>
              <Input value={twitter} onChange={(e) => setTwitter(e.target.value)} placeholder="https://x.com/..." />
            </div>
          </div>

          <div className="space-y-2 pt-2 border-t border-border">
            <Label className="text-xs font-semibold uppercase text-muted-foreground">Collaboration Preferences</Label>
            <div className="space-y-1.5">
              <Label className="text-xs">Preferred Platforms</Label>
              <div className="flex flex-wrap gap-1.5">
                {CAMPAIGN_PLATFORMS.map((p) => (
                  <Badge
                    key={p.value}
                    variant={preferredPlatforms.includes(p.value) ? 'default' : 'outline'}
                    className="cursor-pointer text-xs"
                    onClick={() => toggle(preferredPlatforms, p.value, setPreferredPlatforms)}
                  >
                    {p.label}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Preferred Creator Follower Ranges</Label>
              <div className="flex flex-wrap gap-1.5">
                {INFLUENCER_TIERS.map((t) => (
                  <Badge
                    key={t.value}
                    variant={preferredFollowerRanges.includes(t.value) ? 'default' : 'outline'}
                    className="cursor-pointer text-xs"
                    onClick={() => toggle(preferredFollowerRanges, t.value, setPreferredFollowerRanges)}
                  >
                    {t.label}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Collaboration Types</Label>
              <div className="flex flex-wrap gap-1.5">
                {COLLABORATION_TYPES.map((ct) => (
                  <Badge
                    key={ct.value}
                    variant={collaborationTypes.includes(ct.value) ? 'default' : 'outline'}
                    className="cursor-pointer text-xs"
                    onClick={() => toggle(collaborationTypes, ct.value, setCollaborationTypes)}
                  >
                    {ct.label}
                  </Badge>
                ))}
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">Preferred Audience Locations (comma-separated)</Label>
              <Input
                value={preferredAudienceLocations}
                onChange={(e) => setPreferredAudienceLocations(e.target.value)}
                placeholder="Mumbai, Delhi NCR, Bengaluru, Pan India"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
              <div className="space-y-1.5">
                <Label className="text-xs">Avg. Campaign Budget Min (₹)</Label>
                <Input type="number" min={0} value={avgBudgetMin} onChange={(e) => setAvgBudgetMin(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs">Avg. Campaign Budget Max (₹)</Label>
                <Input type="number" min={0} value={avgBudgetMax} onChange={(e) => setAvgBudgetMax(e.target.value)} />
              </div>
            </div>

            <div className="space-y-2.5 pt-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="disclose-budget" className="text-xs">
                  Disclose average campaign budget publicly on Brand Detail page
                </Label>
                <Switch id="disclose-budget" checked={discloseAvgBudget} onCheckedChange={setDiscloseAvgBudget} />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="allow-contact" className="text-xs">
                  Enable direct contact option for influencers on Brand Detail page
                </Label>
                <Switch id="allow-contact" checked={allowDirectContact} onCheckedChange={setAllowDirectContact} />
              </div>
            </div>
          </div>
        </div>

        <DialogFooter className="gap-2 flex-wrap">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            variant="secondary"
            disabled={upsertMutation.isPending || !companyName.trim()}
            onClick={() => handleSubmit(brand?.publication_status === 'published' ? 'published' : 'draft')}
          >
            Save Changes
          </Button>
          {brand?.publication_status !== 'published' && (
            <Button
              disabled={upsertMutation.isPending || !companyName.trim()}
              onClick={() => handleSubmit('pending_approval')}
            >
              Submit for Approval
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default BrandMarketplaceSettingsDialog;
