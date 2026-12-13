import React, { useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Sheet, SheetContent } from '@/components/ui/sheet';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import {
  BarChart3,
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  Eye,
  Facebook,
  Globe,
  Heart,
  Instagram,
  LayoutGrid,
  Map as MapIcon,
  MapPin,
  MessageCircle,
  MessageSquare,
  Play,
  Search,
  Send,
  Share2,
  ShieldCheck,
  SlidersHorizontal,
  TrendingUp,
  Twitter,
  UserCheck,
  UserPlus,
  Users,
  X,
  Youtube,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  useBrandCampaigns,
  useInfluencerApplications,
  usePublishedBrands,
  useSavedBrands,
  useToggleBrandPreference,
} from '@/hooks/useMarketplace';
import { VerifiedBrandBadge } from '@/components/marketplace/MarketplaceStatusBadge';
import CampaignApplyDialog from '@/components/marketplace/CampaignApplyDialog';
import BrandsInteractiveMap from '@/components/marketplace/BrandsInteractiveMap';
import {
  BRAND_INDUSTRIES,
  COLLABORATION_TYPES,
  formatCampaignBudget,
  formatINR,
  getCollaborationTypeLabel,
  type MarketplaceBrand,
  type MarketplaceCampaign,
} from '@/types/marketplace';
import { toast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { trackInfluencerAnalyticsEvent } from '@/services/influencerAnalyticsService';
import { getWishlistedBrands, toggleBrandWishlist } from '@/utils/brandWishlist';

interface BrandServiceMediaCard {
  id: string;
  title: string;
  description: string;
  media_url: string;
  media_type: 'image' | 'video';
  platforms: string[];
  metrics: {
    likes: number;
    comments: number;
    shares: number;
    views: number;
  };
  campaign?: MarketplaceCampaign;
}

const PLATFORM_COLORS: Record<string, string> = {
  instagram: '#e1306c',
  youtube: '#ff0000',
  facebook: '#1877f2',
  twitter: '#1da1f2',
};

const INDUSTRY_MEDIA_FALLBACKS: Record<string, string[]> = {
  beauty: [
    'https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1612817288484-6f916006741a?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1512496015851-a90fb38ba796?q=80&w=800&auto=format&fit=crop',
  ],
  fashion: [
    'https://images.unsplash.com/photo-1441986300917-64674bd600d8?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1523381210434-271e8be1f52b?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1483985988355-763728e1935b?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1558769132-cb1aea458c5e?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1490481651871-ab68de25d43d?q=80&w=800&auto=format&fit=crop',
  ],
  food: [
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1461023058943-07fcbe16d735?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1514432324607-a09d9b4aefdd?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1504674900247-0877df9cc836?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1498804103079-a6351b050096?q=80&w=800&auto=format&fit=crop',
  ],
  tech: [
    'https://images.unsplash.com/photo-1546435770-a3e426bf472b?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1519389950473-47ba0277781c?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?q=80&w=800&auto=format&fit=crop',
  ],
  travel: [
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1566073771259-6a8506099945?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?q=80&w=800&auto=format&fit=crop',
  ],
  fitness: [
    'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1518611012118-696072aa579a?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1540497077202-7c8a3999166f?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1599058917212-d750089bc07e?q=80&w=800&auto=format&fit=crop',
  ],
  default: [
    'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1542744173-8e7e53415bb0?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?q=80&w=800&auto=format&fit=crop',
    'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?q=80&w=800&auto=format&fit=crop',
  ],
};

const getIndustryImages = (brand: MarketplaceBrand): string[] => {
  const joined = (brand.industry || []).join(' ').toLowerCase();
  if (joined.includes('beauty') || joined.includes('skin')) return INDUSTRY_MEDIA_FALLBACKS.beauty;
  if (joined.includes('fashion') || joined.includes('apparel')) return INDUSTRY_MEDIA_FALLBACKS.fashion;
  if (joined.includes('food') || joined.includes('beverage') || joined.includes('coffee')) return INDUSTRY_MEDIA_FALLBACKS.food;
  if (joined.includes('tech') || joined.includes('audio') || joined.includes('electronic')) return INDUSTRY_MEDIA_FALLBACKS.tech;
  if (joined.includes('travel') || joined.includes('tourism')) return INDUSTRY_MEDIA_FALLBACKS.travel;
  if (joined.includes('fitness') || joined.includes('health')) return INDUSTRY_MEDIA_FALLBACKS.fitness;
  return INDUSTRY_MEDIA_FALLBACKS.default;
};

const formatCompact = (num: number): string => {
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(num);
};

const renderPlatformBadge = (platform: string) => {
  const key = platform.toLowerCase();
  if (key.includes('insta')) {
    return (
      <div key={platform} className="w-6 h-6 rounded-full bg-black/70 backdrop-blur-xs flex items-center justify-center shadow-xs" title="Instagram">
        <Instagram className="w-3.5 h-3.5 text-white" />
      </div>
    );
  }
  if (key.includes('face')) {
    return (
      <div key={platform} className="w-6 h-6 rounded-full bg-black/70 backdrop-blur-xs flex items-center justify-center shadow-xs" title="Facebook">
        <Facebook className="w-3.5 h-3.5 text-white" />
      </div>
    );
  }
  if (key.includes('you')) {
    return (
      <div key={platform} className="w-6 h-6 rounded-full bg-black/70 backdrop-blur-xs flex items-center justify-center shadow-xs" title="YouTube">
        <Youtube className="w-3.5 h-3.5 text-white" />
      </div>
    );
  }
  if (key.includes('twit') || key === 'x') {
    return (
      <div key={platform} className="w-6 h-6 rounded-full bg-black/70 backdrop-blur-xs flex items-center justify-center shadow-xs" title="Twitter / X">
        <Twitter className="w-3.5 h-3.5 text-white" />
      </div>
    );
  }
  return null;
};

const BrandMarketplacePage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const initialSelectedBrandId = (location.state as { selectedBrandId?: string } | null)?.selectedBrandId || null;

  const { data: brandsRes, isLoading, isError, refetch } = usePublishedBrands({ page: 1, pageSize: 100 });
  const allBrands = brandsRes?.items || [];

  const { data: savedBrands = [] } = useSavedBrands();
  const { data: myApplications = [] } = useInfluencerApplications();
  const toggleBrandPref = useToggleBrandPreference();

  const [selectedBrandId, setSelectedBrandId] = useState<string | null>(initialSelectedBrandId);
  const [localWishlistedIds, setLocalWishlistedIds] = useState<string[]>(() =>
    getWishlistedBrands().map((b) => b.id)
  );
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState<'normal' | 'map'>('normal');
  const [activeTab, setActiveTab] = useState<'overview' | 'services' | 'data' | 'gallery'>('overview');
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  // Applied filters
  const [selectedCountry, setSelectedCountry] = useState<string>('all');
  const [selectedState, setSelectedState] = useState<string>('all');
  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedCollabType, setSelectedCollabType] = useState<string>('all');
  const [verifiedOnly, setVerifiedOnly] = useState<boolean>(false);
  const [withActiveCampaignsOnly, setWithActiveCampaignsOnly] = useState<boolean>(false);

  // Temp filter state inside right drawer
  const [tempCountry, setTempCountry] = useState<string>('all');
  const [tempState, setTempState] = useState<string>('all');
  const [tempCity, setTempCity] = useState<string>('all');
  const [tempCategory, setTempCategory] = useState<string>('all');
  const [tempCollabType, setTempCollabType] = useState<string>('all');
  const [tempVerifiedOnly, setTempVerifiedOnly] = useState<boolean>(false);
  const [tempWithActiveCampaignsOnly, setTempWithActiveCampaignsOnly] = useState<boolean>(false);

  // Dialogs
  const [isProposalOpen, setIsProposalOpen] = useState(false);
  const [proposalMessage, setProposalMessage] = useState('');
  const [applyTarget, setApplyTarget] = useState<MarketplaceCampaign | null>(null);
  const [previewServiceItem, setPreviewServiceItem] = useState<BrandServiceMediaCard | null>(null);
  const [previewGalleryPhoto, setPreviewGalleryPhoto] = useState<{ url: string; alt: string } | null>(null);

  // Location options derived from live brands
  const countries = useMemo(() => {
    const set = new Set<string>();
    allBrands.forEach((b) => {
      if (b.country) set.add(b.country);
    });
    return Array.from(set).sort();
  }, [allBrands]);

  const availableStates = useMemo(() => {
    const set = new Set<string>();
    allBrands
      .filter((b) => tempCountry === 'all' || b.country === tempCountry)
      .forEach((b) => {
        if (b.state) set.add(b.state);
      });
    return Array.from(set).sort();
  }, [allBrands, tempCountry]);

  const availableCities = useMemo(() => {
    const set = new Set<string>();
    allBrands
      .filter((b) => {
        const cMatch = tempCountry === 'all' || b.country === tempCountry;
        const sMatch = tempState === 'all' || b.state === tempState;
        return cMatch && sMatch;
      })
      .forEach((b) => {
        if (b.city) set.add(b.city);
      });
    return Array.from(set).sort();
  }, [allBrands, tempCountry, tempState]);

  const filteredBrands = useMemo(() => {
    return allBrands.filter((brand) => {
      if (searchTerm.trim()) {
        const q = searchTerm.trim().toLowerCase();
        const matches =
          brand.company_name.toLowerCase().includes(q) ||
          (brand.description || '').toLowerCase().includes(q) ||
          (brand.location || '').toLowerCase().includes(q) ||
          (brand.industry || []).some((ind) => ind.toLowerCase().includes(q));
        if (!matches) return false;
      }
      if (selectedCountry !== 'all' && brand.country !== selectedCountry) return false;
      if (selectedState !== 'all' && brand.state !== selectedState) return false;
      if (selectedCity !== 'all' && brand.city !== selectedCity) return false;
      if (selectedCategory !== 'all' && !(brand.industry || []).includes(selectedCategory)) return false;
      if (selectedCollabType !== 'all' && !(brand.collaboration_types || []).includes(selectedCollabType)) return false;
      if (verifiedOnly && brand.verification_status !== 'verified') return false;
      if (withActiveCampaignsOnly && (brand.active_campaigns_count || 0) <= 0) return false;
      return true;
    });
  }, [
    allBrands,
    searchTerm,
    selectedCountry,
    selectedState,
    selectedCity,
    selectedCategory,
    selectedCollabType,
    verifiedOnly,
    withActiveCampaignsOnly,
  ]);

  // Auto-select first brand when list loads or current selection is filtered out
  useEffect(() => {
    if (filteredBrands.length === 0) {
      setSelectedBrandId(null);
      return;
    }
    if (!selectedBrandId || !filteredBrands.some((b) => b.id === selectedBrandId)) {
      setSelectedBrandId(filteredBrands[0].id);
    }
  }, [filteredBrands, selectedBrandId]);

  const selectedBrand: MarketplaceBrand | null = useMemo(
    () => filteredBrands.find((b) => b.id === selectedBrandId) || null,
    [filteredBrands, selectedBrandId]
  );

  const { data: brandCampaigns = [], isLoading: loadingBrandCampaigns } = useBrandCampaigns(selectedBrand?.id);

  // Track brand profile view event for influencer analytics
  useEffect(() => {
    if (!selectedBrand?.id) return;
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user?.id;
      if (!active || !uid) return;
      trackInfluencerAnalyticsEvent({
        domain: 'brand_outreach',
        influencerId: uid,
        eventType: 'brand_profile_view',
        eventSource: 'brand_marketplace',
        relatedEntityId: selectedBrand.id,
      });
    });
    return () => {
      active = false;
    };
  }, [selectedBrand?.id]);

  const savedRecord = useMemo(
    () => savedBrands.find((s) => s.brand_id === selectedBrand?.id),
    [savedBrands, selectedBrand?.id]
  );

  const isSelectedBrandWishlisted = Boolean(
    selectedBrand &&
      (localWishlistedIds.includes(selectedBrand.id) || savedRecord?.is_saved)
  );

  const appliedCampaignSet = useMemo(
    () => new Set(myApplications.map((a) => a.campaign_id)),
    [myApplications]
  );

  // Build 3-column media cards for the Services tab matching Business Users style
  const serviceMediaCards: BrandServiceMediaCard[] = useMemo(() => {
    if (!selectedBrand) return [];
    const fallbackImages = getIndustryImages(selectedBrand);
    const preferredPlats =
      selectedBrand.preferred_platforms && selectedBrand.preferred_platforms.length > 0
        ? selectedBrand.preferred_platforms
        : ['instagram', 'youtube'];

    const cards: BrandServiceMediaCard[] = [];

    // 1. Live brand campaigns first
    brandCampaigns.forEach((camp, idx) => {
      const base = Math.max(120, (camp.applicant_count || 5) * 45 + idx * 85);
      cards.push({
        id: camp.id,
        title: camp.title,
        description: camp.description,
        media_url: camp.cover_image_url || fallbackImages[idx % fallbackImages.length],
        media_type: camp.platforms.includes('youtube') || idx % 3 === 1 ? 'video' : 'image',
        platforms: camp.platforms.length > 0 ? camp.platforms : preferredPlats,
        metrics: {
          likes: base,
          comments: Math.round(base * 0.22),
          shares: Math.round(base * 0.08),
          views: Math.round(base * 2.6),
        },
        campaign: camp,
      });
    });

    // 2. Brand products & services cards to fill out a rich 6-card visual showcase
    const products = selectedBrand.products_services || [];
    const needed = Math.max(0, 6 - cards.length);
    for (let i = 0; i < needed; i++) {
      const idx = cards.length;
      const productName = products[i] || `${selectedBrand.company_name} Collaboration #${i + 1}`;
      const platSlice =
        idx % 3 === 0
          ? preferredPlats.slice(0, 2)
          : idx % 3 === 1
            ? [preferredPlats[1] || preferredPlats[0] || 'youtube']
            : [preferredPlats[0] || 'instagram'];
      const likes = 180 + ((idx + 1) * 65) % 290;
      cards.push({
        id: `${selectedBrand.id}-svc-${i}`,
        title: productName,
        description: `Creator collaboration showcase featuring ${productName} by ${selectedBrand.company_name}.`,
        media_url: fallbackImages[idx % fallbackImages.length],
        media_type: idx % 3 === 1 ? 'video' : 'image',
        platforms: platSlice,
        metrics: {
          likes,
          comments: Math.round(likes * 0.24),
          shares: Math.round(likes * 0.09),
          views: Math.round(likes * 2.5),
        },
      });
    }

    return cards;
  }, [selectedBrand, brandCampaigns]);

  // Pure business-related photos for the Gallery tab (equal height, images only)
  const businessGalleryImages = useMemo(() => {
    if (!selectedBrand) return [];
    const industryPhotos = getIndustryImages(selectedBrand);
    const urls = new Set<string>();
    if (selectedBrand.cover_image_url) urls.add(selectedBrand.cover_image_url);
    brandCampaigns.forEach((c) => {
      if (c.cover_image_url) urls.add(c.cover_image_url);
    });
    industryPhotos.forEach((u) => urls.add(u));
    return Array.from(urls)
      .slice(0, 6)
      .map((url, idx) => ({
        id: `${selectedBrand.id}-gal-${idx}`,
        url,
        alt: `${selectedBrand.company_name} gallery image ${idx + 1}`,
      }));
  }, [selectedBrand, brandCampaigns]);

  const handleOpenFilters = () => {
    setTempCountry(selectedCountry);
    setTempState(selectedState);
    setTempCity(selectedCity);
    setTempCategory(selectedCategory);
    setTempCollabType(selectedCollabType);
    setTempVerifiedOnly(verifiedOnly);
    setTempWithActiveCampaignsOnly(withActiveCampaignsOnly);
    setIsFilterOpen(true);
  };

  const handleApplyFilters = () => {
    setSelectedCountry(tempCountry);
    setSelectedState(tempState);
    setSelectedCity(tempCity);
    setSelectedCategory(tempCategory);
    setSelectedCollabType(tempCollabType);
    setVerifiedOnly(tempVerifiedOnly);
    setWithActiveCampaignsOnly(tempWithActiveCampaignsOnly);
    setIsFilterOpen(false);
    toast({ title: 'Filters Updated', description: 'Brand marketplace list updated.' });
  };

  const handleResetFilters = () => {
    setTempCountry('all');
    setTempState('all');
    setTempCity('all');
    setTempCategory('all');
    setTempCollabType('all');
    setTempVerifiedOnly(false);
    setTempWithActiveCampaignsOnly(false);

    setSelectedCountry('all');
    setSelectedState('all');
    setSelectedCity('all');
    setSelectedCategory('all');
    setSelectedCollabType('all');
    setVerifiedOnly(false);
    setWithActiveCampaignsOnly(false);
    setSearchTerm('');
  };

  const hasActiveFilters =
    selectedCountry !== 'all' ||
    selectedState !== 'all' ||
    selectedCity !== 'all' ||
    selectedCategory !== 'all' ||
    selectedCollabType !== 'all' ||
    verifiedOnly ||
    withActiveCampaignsOnly ||
    Boolean(searchTerm.trim());

  const handleTogglePref = (field: 'is_following' | 'is_saved') => {
    if (!selectedBrand) return;

    if (field === 'is_saved') {
      const { saved, items } = toggleBrandWishlist(selectedBrand);
      setLocalWishlistedIds(items.map((b) => b.id));
      toggleBrandPref.mutate({ brandId: selectedBrand.id, field: 'is_saved', nextValue: saved });
      if (saved) {
        supabase.auth.getSession().then(({ data }) => {
          const uid = data.session?.user?.id;
          if (uid) {
            trackInfluencerAnalyticsEvent({
              domain: 'brand_outreach',
              influencerId: uid,
              eventType: 'brand_saved',
              eventSource: 'brand_marketplace',
              relatedEntityId: selectedBrand.id,
            });
          }
        });
      }
      return;
    }

    const nextValue = !savedRecord?.is_following;
    toggleBrandPref.mutate({ brandId: selectedBrand.id, field, nextValue });
    if (nextValue) {
      supabase.auth.getSession().then(({ data }) => {
        const uid = data.session?.user?.id;
        if (uid) {
          trackInfluencerAnalyticsEvent({
            domain: 'brand_outreach',
            influencerId: uid,
            eventType: 'brand_followed',
            eventSource: 'brand_marketplace',
            relatedEntityId: selectedBrand.id,
          });
        }
      });
    }
  };

  const handleSendProposal = () => {
    if (!selectedBrand || !proposalMessage.trim()) return;
    supabase.auth.getSession().then(({ data }) => {
      const uid = data.session?.user?.id;
      if (uid) {
        trackInfluencerAnalyticsEvent({
          domain: 'brand_outreach',
          influencerId: uid,
          eventType: 'collaboration_proposal_sent',
          eventSource: 'brand_marketplace',
          relatedEntityId: selectedBrand.id,
          metadata: { note: proposalMessage.trim() },
        });
      }
    });
    toast({
      title: 'Proposal Sent',
      description: `Your collaboration proposal has been sent to ${selectedBrand.company_name}.`,
    });
    setProposalMessage('');
    setIsProposalOpen(false);
  };

  // Data tab charts derived from selectedBrand
  const platformDistribution = useMemo(() => {
    if (!selectedBrand) return [];
    const plats =
      selectedBrand.preferred_platforms && selectedBrand.preferred_platforms.length > 0
        ? selectedBrand.preferred_platforms
        : ['instagram', 'youtube'];
    const baseWeight = Math.round(100 / plats.length);
    return plats.map((p, idx) => ({
      name: p.charAt(0).toUpperCase() + p.slice(1),
      value: idx === 0 ? 100 - baseWeight * (plats.length - 1) : baseWeight,
      color: PLATFORM_COLORS[p.toLowerCase()] || '#4f46e5',
    }));
  }, [selectedBrand]);

  const campaignActivityTrend = useMemo(() => {
    const base = Math.max(1, selectedBrand?.active_campaigns_count || 1);
    const followers = Math.max(20, selectedBrand?.follower_count || 50);
    return [
      { month: 'Jul', campaigns: base, interest: Math.round(followers * 0.55) },
      { month: 'Aug', campaigns: base + 1, interest: Math.round(followers * 0.68) },
      { month: 'Sep', campaigns: base, interest: Math.round(followers * 0.74) },
      { month: 'Oct', campaigns: base + 1, interest: Math.round(followers * 0.85) },
      { month: 'Nov', campaigns: base + 2, interest: Math.round(followers * 0.93) },
      { month: 'Dec', campaigns: base + 2, interest: followers },
    ];
  }, [selectedBrand]);

  return (
    <div className="flex h-screen bg-background">
      <div className="hidden md:flex">
        <Sidebar />
      </div>

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />

        <main className="flex-1 overflow-auto p-4 sm:p-6 pb-24 md:pb-6 relative">
          {/* Top Bar: Active Filter Chips & Right Normal/Map View Toggle + Filter Button */}
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              {selectedCountry !== 'all' && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-muted/80 text-foreground text-xs rounded-full border border-border">
                  <span>Country: {selectedCountry}</span>
                  <button onClick={() => setSelectedCountry('all')} className="hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {selectedState !== 'all' && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-muted/80 text-foreground text-xs rounded-full border border-border">
                  <span>State: {selectedState}</span>
                  <button onClick={() => setSelectedState('all')} className="hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {selectedCity !== 'all' && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-muted/80 text-foreground text-xs rounded-full border border-border">
                  <span>City: {selectedCity}</span>
                  <button onClick={() => setSelectedCity('all')} className="hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {selectedCategory !== 'all' && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-muted/80 text-foreground text-xs rounded-full border border-border">
                  <span>Category: {selectedCategory}</span>
                  <button onClick={() => setSelectedCategory('all')} className="hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {selectedCollabType !== 'all' && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-muted/80 text-foreground text-xs rounded-full border border-border">
                  <span>Collaboration: {getCollaborationTypeLabel(selectedCollabType)}</span>
                  <button onClick={() => setSelectedCollabType('all')} className="hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {verifiedOnly && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-muted/80 text-foreground text-xs rounded-full border border-border">
                  <span>Verified Only</span>
                  <button onClick={() => setVerifiedOnly(false)} className="hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {withActiveCampaignsOnly && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-muted/80 text-foreground text-xs rounded-full border border-border">
                  <span>Hiring Creators</span>
                  <button onClick={() => setWithActiveCampaignsOnly(false)} className="hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {searchTerm.trim() && (
                <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-muted/80 text-foreground text-xs rounded-full border border-border">
                  <span>Search: &ldquo;{searchTerm}&rdquo;</span>
                  <button onClick={() => setSearchTerm('')} className="hover:text-destructive">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              )}
              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs text-muted-foreground hover:text-foreground"
                  onClick={handleResetFilters}
                >
                  Clear all
                </Button>
              )}
            </div>

            {/* Right: Normal View / Map View Toggle & Filter Button */}
            <div className="flex items-center gap-2.5 shrink-0 ml-auto">
              <div className="flex items-center bg-muted/70 p-1 rounded-lg border border-border">
                <Button
                  size="sm"
                  variant={viewMode === 'normal' ? 'default' : 'ghost'}
                  onClick={() => setViewMode('normal')}
                  className="h-8 px-3 gap-1.5 text-xs font-medium"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span>Normal View</span>
                </Button>
                <Button
                  size="sm"
                  variant={viewMode === 'map' ? 'default' : 'ghost'}
                  onClick={() => setViewMode('map')}
                  className="h-8 px-3 gap-1.5 text-xs font-medium"
                >
                  <MapIcon className="w-3.5 h-3.5" />
                  <span>Map View</span>
                </Button>
              </div>

              <Button
                onClick={handleOpenFilters}
                className="shrink-0 h-8 gap-1.5 text-xs font-medium bg-primary text-primary-foreground hover:bg-primary/90"
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filter</span>
              </Button>
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100vh-180px)]">
              <Skeleton className="h-full rounded-xl" />
              <Skeleton className="md:col-span-2 h-full rounded-xl" />
            </div>
          ) : isError ? (
            <div className="bg-card rounded-xl border border-border p-10 text-center space-y-3">
              <Building2 className="h-10 w-10 text-muted-foreground/50 mx-auto" />
              <p className="font-semibold text-foreground">Unable to load Brand Marketplace</p>
              <Button variant="outline" size="sm" onClick={() => refetch()}>
                Try Again
              </Button>
            </div>
          ) : (
            /* SHARED MASTER-DETAIL SPLIT: Left = Brands List, Right = Brand Profile (Normal View) OR Interactive Map Only (Map View) */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-[calc(100vh-180px)] min-h-[560px]">
              {/* LEFT COLUMN: Clean Brands List (shared in both Normal View & Map View) */}
              <div className="bg-card rounded-xl shadow-xs border border-border flex flex-col h-full overflow-hidden">
                <div className="p-4 border-b border-border space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xl font-bold tracking-tight text-foreground">
                      Brand Marketplace
                    </h2>
                    <Badge variant="secondary" className="text-[11px]">
                      {filteredBrands.length}
                    </Badge>
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Search brands..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className="pl-9 h-9 text-xs bg-muted/40"
                    />
                  </div>
                </div>

                <div className="flex-1 overflow-y-auto divide-y divide-border">
                  {filteredBrands.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground text-sm">
                      No brands match your current filters.
                    </div>
                  ) : (
                    filteredBrands.map((brand) => {
                      const isSelected = selectedBrand?.id === brand.id;
                      return (
                        <div
                          key={brand.id}
                          onClick={() => setSelectedBrandId(brand.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') setSelectedBrandId(brand.id);
                          }}
                          className={`p-4 transition-all duration-150 cursor-pointer flex items-start gap-3 text-left hover:bg-muted/50 ${
                            isSelected ? 'bg-primary/10 border-l-4 border-l-primary shadow-xs' : ''
                          }`}
                        >
                          <Avatar className="h-12 w-12 shrink-0 border border-border/80">
                            <AvatarImage src={brand.logo_url || undefined} alt={brand.company_name} className="h-full w-full object-cover" />
                            <AvatarFallback>{brand.company_name.slice(0, 2).toUpperCase()}</AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              <h3 className="font-semibold text-sm text-foreground truncate leading-snug">
                                {brand.company_name}
                              </h3>
                              {brand.verification_status === 'verified' && (
                                <CheckCircle2 className="w-3.5 h-3.5 text-primary shrink-0" />
                              )}
                            </div>
                            <p className="text-xs text-muted-foreground truncate">
                              {(brand.industry || []).join(' & ') || 'Brand Partner'}
                            </p>
                            <div className="flex items-center gap-2 mt-1 text-[11px] text-muted-foreground">
                              {brand.city && (
                                <span className="truncate flex items-center gap-0.5">
                                  <MapPin className="w-3 h-3 shrink-0" />
                                  {brand.city}
                                </span>
                              )}
                              {(brand.active_campaigns_count || 0) > 0 && (
                                <span className="text-emerald-600 dark:text-emerald-400 font-medium shrink-0">
                                  • {brand.active_campaigns_count} active
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: Map Only in Map View, Brand Profile in Normal View */}
              <div className="md:col-span-2 h-full flex flex-col overflow-hidden">
                {viewMode === 'map' ? (
                  <BrandsInteractiveMap
                    brands={filteredBrands}
                    selectedBrandId={selectedBrand?.id || null}
                    onSelectBrand={(brand) => setSelectedBrandId(brand.id)}
                    onOpenBrandProfile={(brand) => {
                      setSelectedBrandId(brand.id);
                      setActiveTab('overview');
                      setViewMode('normal');
                    }}
                  />
                ) : !selectedBrand ? (
                  <div className="bg-card rounded-xl shadow-xs border border-border p-6 flex items-center justify-center h-full">
                    <p className="text-muted-foreground text-sm font-medium">
                      Select a brand to view its complete profile and services
                    </p>
                  </div>
                ) : (
                  <div className="bg-card rounded-xl shadow-xs border border-border p-5 sm:p-6 flex-1 overflow-y-auto flex flex-col">
                    {/* Header: Title & Primary Action */}
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-border/80">
                      <div>
                        <h2 className="text-2xl font-bold text-foreground">Business Profile</h2>
                        <p className="text-xs text-muted-foreground">
                          {selectedBrand.company_name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          onClick={() => setIsProposalOpen(true)}
                          className="bg-primary text-primary-foreground hover:bg-primary/90 px-5 h-9 text-xs font-semibold shadow-xs gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>Send Proposal</span>
                        </Button>
                      </div>
                    </div>

                    {/* Brand Identity & Social Icons Row */}
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-5">
                      <div className="flex items-center gap-4">
                        <Avatar className="h-20 w-20 ring-2 ring-border shadow-xs shrink-0">
                          <AvatarImage
                            src={selectedBrand.logo_url || undefined}
                            alt={selectedBrand.company_name}
                            className="h-full w-full object-cover"
                          />
                          <AvatarFallback className="text-lg font-bold">
                            {selectedBrand.company_name.slice(0, 2).toUpperCase()}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="text-xl font-bold text-foreground">
                              {selectedBrand.company_name}
                            </h3>
                            <VerifiedBrandBadge verified={selectedBrand.verification_status === 'verified'} />
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => handleTogglePref('is_saved')}
                              className="h-8 w-8"
                              title={isSelectedBrandWishlisted ? 'Remove from Saved' : 'Save brand'}
                            >
                              <Bookmark
                                className={`h-4 w-4 transition-colors ${
                                  isSelectedBrandWishlisted
                                    ? 'fill-primary text-primary'
                                    : 'text-muted-foreground hover:text-primary'
                                }`}
                              />
                            </Button>
                            {selectedBrand.allow_direct_contact && (
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={() => navigate('/chats')}
                                className="h-8 w-8"
                                title="Direct Chat"
                              >
                                <MessageCircle className="h-4 w-4" />
                              </Button>
                            )}
                          </div>

                          <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground flex-wrap">
                            <span className="font-medium text-foreground">
                              {(selectedBrand.industry || []).join(' & ') || 'Brand'}
                            </span>
                            {(selectedBrand.city || selectedBrand.location) && (
                              <>
                                <span>•</span>
                                <button
                                  type="button"
                                  onClick={() => setViewMode('map')}
                                  className="flex items-center gap-1 hover:text-primary transition-colors"
                                  title="Locate on Map"
                                >
                                  <MapPin className="w-3 h-3 text-primary" />
                                  {selectedBrand.city && selectedBrand.state
                                    ? `${selectedBrand.city}, ${selectedBrand.state}`
                                    : selectedBrand.location}
                                </button>
                              </>
                            )}
                            {selectedBrand.website && (
                              <>
                                <span>•</span>
                                <a
                                  href={
                                    selectedBrand.website.startsWith('http')
                                      ? selectedBrand.website
                                      : `https://${selectedBrand.website}`
                                  }
                                  target="_blank"
                                  rel="noreferrer"
                                  className="text-primary hover:underline inline-flex items-center gap-0.5"
                                >
                                  website <ExternalLink className="w-2.5 h-2.5" />
                                </a>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      {/* Right-aligned Social Media Icons */}
                      <div className="flex items-center gap-2.5 sm:self-center shrink-0">
                        {selectedBrand.social_links?.instagram && (
                          <a
                            href={selectedBrand.social_links.instagram}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-full bg-muted/60 hover:bg-muted transition-colors"
                            title="Instagram"
                          >
                            <Instagram className="h-4 w-4 text-pink-600" />
                          </a>
                        )}
                        {selectedBrand.social_links?.facebook && (
                          <a
                            href={selectedBrand.social_links.facebook}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-full bg-muted/60 hover:bg-muted transition-colors"
                            title="Facebook"
                          >
                            <Facebook className="h-4 w-4 text-blue-600" />
                          </a>
                        )}
                        {selectedBrand.social_links?.youtube && (
                          <a
                            href={selectedBrand.social_links.youtube}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-full bg-muted/60 hover:bg-muted transition-colors"
                            title="YouTube"
                          >
                            <Youtube className="h-4 w-4 text-red-600" />
                          </a>
                        )}
                        {selectedBrand.social_links?.twitter && (
                          <a
                            href={selectedBrand.social_links.twitter}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-full bg-muted/60 hover:bg-muted transition-colors"
                            title="Twitter / X"
                          >
                            <Twitter className="h-4 w-4 text-sky-500" />
                          </a>
                        )}
                      </div>
                    </div>

                    {/* TABS: Overview (left of Services) | Services | Data | Gallery */}
                    <Tabs
                      value={activeTab}
                      onValueChange={(val) => setActiveTab(val as any)}
                      className="w-full flex-1 flex flex-col"
                    >
                      <TabsList className="grid w-full grid-cols-4 bg-muted/70 p-1 rounded-xl mb-5">
                        <TabsTrigger
                          value="overview"
                          className="data-[state=active]:bg-background data-[state=active]:text-foreground font-semibold text-xs py-2 rounded-lg"
                        >
                          Overview
                        </TabsTrigger>
                        <TabsTrigger
                          value="services"
                          className="data-[state=active]:bg-background data-[state=active]:text-foreground font-semibold text-xs py-2 rounded-lg"
                        >
                          Services
                        </TabsTrigger>
                        <TabsTrigger
                          value="data"
                          className="data-[state=active]:bg-background data-[state=active]:text-foreground font-semibold text-xs py-2 rounded-lg"
                        >
                          Data
                        </TabsTrigger>
                        <TabsTrigger
                          value="gallery"
                          className="data-[state=active]:bg-background data-[state=active]:text-foreground font-semibold text-xs py-2 rounded-lg"
                        >
                          Gallery
                        </TabsTrigger>
                      </TabsList>

                      {/* TAB 1: OVERVIEW — Complete Business Details (No Cover Banner) */}
                      <TabsContent value="overview" className="m-0 flex-1 space-y-5">
                        {/* 4 Key Business Snapshot Cards */}
                        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                          <div className="bg-muted/35 rounded-xl p-3.5 border border-border">
                            <p className="text-[11px] text-muted-foreground">Active Campaigns</p>
                            <p className="text-lg font-bold text-foreground mt-1">
                              {selectedBrand.active_campaigns_count || brandCampaigns.length}
                            </p>
                          </div>
                          <div className="bg-muted/35 rounded-xl p-3.5 border border-border">
                            <p className="text-[11px] text-muted-foreground">Brand Followers</p>
                            <p className="text-lg font-bold text-foreground mt-1">
                              {selectedBrand.follower_count.toLocaleString()}
                            </p>
                          </div>
                          <div className="bg-muted/35 rounded-xl p-3.5 border border-border">
                            <p className="text-[11px] text-muted-foreground">Avg. Campaign Budget</p>
                            <p className="text-sm font-bold text-foreground mt-1.5">
                              {selectedBrand.disclose_avg_budget &&
                              (selectedBrand.avg_campaign_budget_min || selectedBrand.avg_campaign_budget_max)
                                ? `${formatINR(selectedBrand.avg_campaign_budget_min || 0)} – ${formatINR(
                                    selectedBrand.avg_campaign_budget_max || 0
                                  )}`
                                : 'Shared on Proposal'}
                            </p>
                          </div>
                          <div className="bg-muted/35 rounded-xl p-3.5 border border-border">
                            <p className="text-[11px] text-muted-foreground">Verification Status</p>
                            <p className="text-sm font-bold text-foreground mt-1.5 capitalize flex items-center gap-1">
                              <ShieldCheck className="w-4 h-4 text-emerald-600" />
                              {selectedBrand.verification_status}
                            </p>
                          </div>
                        </div>

                        {/* About the Business */}
                        <div className="rounded-xl border border-border p-4 space-y-2 bg-card">
                          <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                            <Building2 className="w-4 h-4 text-primary" />
                            About {selectedBrand.company_name}
                          </h4>
                          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            {selectedBrand.description || 'No business description provided yet.'}
                          </p>
                        </div>

                        {/* Business Details & Headquarters + Collaboration Preferences */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="rounded-xl border border-border p-4 space-y-3 bg-card">
                            <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                              <Globe className="w-4 h-4 text-primary" />
                              Business &amp; Headquarters Details
                            </h4>
                            <div className="space-y-2 text-xs">
                              <div className="flex justify-between gap-3 py-1 border-b border-border/50">
                                <span className="text-muted-foreground">Headquarters</span>
                                <span className="font-medium text-foreground text-right">
                                  {selectedBrand.location || [selectedBrand.city, selectedBrand.state, selectedBrand.country].filter(Boolean).join(', ') || 'India'}
                                </span>
                              </div>
                              <div className="flex justify-between gap-3 py-1 border-b border-border/50">
                                <span className="text-muted-foreground">Industries</span>
                                <span className="font-medium text-foreground text-right">
                                  {(selectedBrand.industry || []).join(', ') || '—'}
                                </span>
                              </div>
                              <div className="flex justify-between gap-3 py-1 border-b border-border/50">
                                <span className="text-muted-foreground">Official Website</span>
                                {selectedBrand.website ? (
                                  <a
                                    href={
                                      selectedBrand.website.startsWith('http')
                                        ? selectedBrand.website
                                        : `https://${selectedBrand.website}`
                                    }
                                    target="_blank"
                                    rel="noreferrer"
                                    className="font-medium text-primary hover:underline truncate max-w-[200px]"
                                  >
                                    {selectedBrand.website}
                                  </a>
                                ) : (
                                  <span className="text-muted-foreground">—</span>
                                )}
                              </div>
                              <div className="flex justify-between gap-3 py-1 border-b border-border/50">
                                <span className="text-muted-foreground">Direct Contact</span>
                                <span className="font-medium text-foreground">
                                  {selectedBrand.allow_direct_contact ? 'Enabled' : 'Via Campaign Application'}
                                </span>
                              </div>
                              {selectedBrand.social_presence && Object.keys(selectedBrand.social_presence).length > 0 && (
                                <div className="flex justify-between gap-3 py-1">
                                  <span className="text-muted-foreground">Verified Social Reach</span>
                                  <span className="font-medium text-foreground text-right">
                                    {[
                                      selectedBrand.social_presence.instagram_followers
                                        ? `IG ${formatCompact(Number(selectedBrand.social_presence.instagram_followers))}`
                                        : null,
                                      selectedBrand.social_presence.youtube_subscribers
                                        ? `YT ${formatCompact(Number(selectedBrand.social_presence.youtube_subscribers))}`
                                        : null,
                                    ]
                                      .filter(Boolean)
                                      .join(' • ') || 'Verified'}
                                  </span>
                                </div>
                              )}
                            </div>
                          </div>

                          <div className="rounded-xl border border-border p-4 space-y-3 bg-card">
                            <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                              <Users className="w-4 h-4 text-primary" />
                              Collaboration Preferences
                            </h4>
                            <div className="space-y-3 text-xs">
                              <div>
                                <p className="text-muted-foreground mb-1.5">Preferred Creator Categories</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(selectedBrand.preferred_categories || []).length > 0 ? (
                                    selectedBrand.preferred_categories.map((cat) => (
                                      <Badge key={cat} variant="secondary" className="text-[11px]">
                                        {cat}
                                      </Badge>
                                    ))
                                  ) : (
                                    <span className="text-muted-foreground">Open to all categories</span>
                                  )}
                                </div>
                              </div>

                              <div>
                                <p className="text-muted-foreground mb-1.5">Collaboration Types</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(selectedBrand.collaboration_types || []).length > 0 ? (
                                    selectedBrand.collaboration_types.map((ct) => (
                                      <Badge key={ct} variant="outline" className="text-[11px]">
                                        {getCollaborationTypeLabel(ct)}
                                      </Badge>
                                    ))
                                  ) : (
                                    <span className="text-muted-foreground">Paid &amp; Custom</span>
                                  )}
                                </div>
                              </div>

                              <div>
                                <p className="text-muted-foreground mb-1.5">Preferred Follower Ranges</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(selectedBrand.preferred_follower_ranges || []).length > 0 ? (
                                    selectedBrand.preferred_follower_ranges.map((rng) => (
                                      <Badge key={rng} variant="secondary" className="text-[11px]">
                                        {rng}
                                      </Badge>
                                    ))
                                  ) : (
                                    <span className="text-muted-foreground">All creator tiers</span>
                                  )}
                                </div>
                              </div>

                              <div>
                                <p className="text-muted-foreground mb-1.5">Target Audience Locations</p>
                                <div className="flex flex-wrap gap-1.5">
                                  {(selectedBrand.preferred_audience_locations || []).length > 0 ? (
                                    selectedBrand.preferred_audience_locations.map((loc) => (
                                      <Badge key={loc} variant="outline" className="text-[11px]">
                                        {loc}
                                      </Badge>
                                    ))
                                  ) : (
                                    <span className="text-muted-foreground">Pan India</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Products & Services Tags */}
                        {(selectedBrand.products_services || []).length > 0 && (
                          <div className="rounded-xl border border-border p-4 space-y-2.5 bg-card">
                            <h4 className="text-sm font-bold text-foreground flex items-center gap-2">
                              <Briefcase className="w-4 h-4 text-primary" />
                              Products &amp; Services
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {selectedBrand.products_services.map((ps) => (
                                <Badge key={ps} variant="secondary" className="px-3 py-1 text-xs">
                                  {ps}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}
                      </TabsContent>

                      {/* TAB 2: SERVICES — Fixed-Height 3-Column Media Cards with Top-Right Social Icons & Bottom Metrics Bar */}
                      <TabsContent value="services" className="m-0 flex-1">
                        {loadingBrandCampaigns ? (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {Array.from({ length: 6 }).map((_, i) => (
                              <Skeleton key={i} className="h-[224px] rounded-xl" />
                            ))}
                          </div>
                        ) : (
                          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                            {serviceMediaCards.map((item) => (
                              <div
                                key={item.id}
                                onClick={() => setPreviewServiceItem(item)}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                  if (e.key === 'Enter' || e.key === ' ') setPreviewServiceItem(item);
                                }}
                                className="group cursor-pointer h-[224px] rounded-xl overflow-hidden bg-card border border-border shadow-2xs hover:shadow-md transition-all duration-200 flex flex-col text-left focus:outline-none focus:ring-2 focus:ring-primary/40"
                              >
                                {/* Fixed-Height Media Thumbnail Container */}
                                <div className="relative h-[180px] w-full shrink-0 bg-slate-900 overflow-hidden">
                                  <img
                                    src={item.media_url}
                                    alt={item.title}
                                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                                  />

                                  {item.media_type === 'video' && (
                                    <div className="absolute inset-0 flex items-center justify-center">
                                      <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                                        <Play className="w-4 h-4 fill-white ml-0.5" />
                                      </div>
                                    </div>
                                  )}

                                  {/* Top-Right Circular Dark Social Badges */}
                                  <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5 z-10 pointer-events-none">
                                    {item.platforms.map((p) => renderPlatformBadge(p))}
                                  </div>
                                </div>

                                {/* Fixed-Height Bottom Engagement Metrics Bar */}
                                <div className="h-[44px] shrink-0 px-3.5 bg-card border-t border-border flex items-center justify-between text-muted-foreground text-xs">
                                  <div className="flex items-center gap-1" title="Likes">
                                    <Heart className="w-3.5 h-3.5 text-red-500" />
                                    <span className="font-semibold text-foreground">
                                      {formatCompact(item.metrics.likes)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1" title="Comments">
                                    <MessageSquare className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="font-semibold text-foreground">
                                      {formatCompact(item.metrics.comments)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1" title="Shares">
                                    <Share2 className="w-3.5 h-3.5 text-blue-500" />
                                    <span className="font-semibold text-foreground">
                                      {formatCompact(item.metrics.shares)}
                                    </span>
                                  </div>
                                  <div className="flex items-center gap-1" title="Views">
                                    <Eye className="w-3.5 h-3.5 text-slate-500" />
                                    <span className="font-semibold text-foreground">
                                      {formatCompact(item.metrics.views)}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </TabsContent>

                      {/* TAB 3: DATA — Brand Collaboration Metrics & Charts */}
                      <TabsContent value="data" className="m-0 flex-1 space-y-5">
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          <div className="bg-muted/40 rounded-xl p-3.5 border border-border text-center">
                            <span className="text-2xl font-black text-foreground block">
                              {selectedBrand.active_campaigns_count || brandCampaigns.length}
                            </span>
                            <span className="text-xs text-muted-foreground font-medium">
                              Active Campaigns
                            </span>
                          </div>
                          <div className="bg-muted/40 rounded-xl p-3.5 border border-border text-center">
                            <span className="text-2xl font-black text-foreground block">
                              {selectedBrand.follower_count}
                            </span>
                            <span className="text-xs text-muted-foreground font-medium">
                              Creator Followers
                            </span>
                          </div>
                          <div className="bg-muted/40 rounded-xl p-3.5 border border-border text-center">
                            <span className="text-2xl font-black text-foreground block">
                              {(selectedBrand.preferred_platforms || []).length || 2}
                            </span>
                            <span className="text-xs text-muted-foreground font-medium">
                              Active Platforms
                            </span>
                          </div>
                          <div className="bg-muted/40 rounded-xl p-3.5 border border-border text-center">
                            <span className="text-2xl font-black text-foreground block">
                              {selectedBrand.match_score || 82}%
                            </span>
                            <span className="text-xs text-muted-foreground font-medium">
                              Profile Match
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                          <div className="bg-card p-4 rounded-xl border border-border">
                            <h4 className="text-xs font-bold text-foreground mb-3 flex items-center gap-2">
                              <TrendingUp className="w-4 h-4 text-primary" />
                              Creator Interest &amp; Follower Growth
                            </h4>
                            <div className="h-48 w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={campaignActivityTrend}>
                                  <defs>
                                    <linearGradient id="brandInterestGrad" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.35} />
                                      <stop offset="95%" stopColor="#4f46e5" stopOpacity={0.0} />
                                    </linearGradient>
                                  </defs>
                                  <XAxis dataKey="month" stroke="#888888" fontSize={11} />
                                  <YAxis stroke="#888888" fontSize={11} />
                                  <Tooltip />
                                  <Area
                                    type="monotone"
                                    dataKey="interest"
                                    name="Creator Interest"
                                    stroke="#4f46e5"
                                    strokeWidth={2}
                                    fillOpacity={1}
                                    fill="url(#brandInterestGrad)"
                                  />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                          </div>

                          <div className="bg-card p-4 rounded-xl border border-border">
                            <h4 className="text-xs font-bold text-foreground mb-3 flex items-center gap-2">
                              <BarChart3 className="w-4 h-4 text-primary" />
                              Preferred Platform Mix
                            </h4>
                            <div className="h-48 w-full">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={platformDistribution}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={45}
                                    outerRadius={68}
                                    paddingAngle={3}
                                    dataKey="value"
                                  >
                                    {platformDistribution.map((entry, idx) => (
                                      <Cell key={idx} fill={entry.color} />
                                    ))}
                                  </Pie>
                                  <Tooltip formatter={(val: number) => `${val}%`} />
                                  <Legend wrapperStyle={{ fontSize: '11px' }} />
                                </PieChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        </div>
                      </TabsContent>

                      {/* TAB 4: GALLERY — Equal-Height Business Images Only */}
                      <TabsContent value="gallery" className="m-0 flex-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                          {businessGalleryImages.map((photo) => (
                            <div
                              key={photo.id}
                              onClick={() => setPreviewGalleryPhoto({ url: photo.url, alt: photo.alt })}
                              role="button"
                              tabIndex={0}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  setPreviewGalleryPhoto({ url: photo.url, alt: photo.alt });
                                }
                              }}
                              className="group cursor-pointer h-[195px] w-full rounded-xl overflow-hidden bg-muted border border-border shadow-2xs hover:shadow-md transition-all focus:outline-none focus:ring-2 focus:ring-primary/40"
                            >
                              <img
                                src={photo.url}
                                alt={photo.alt}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              />
                            </div>
                          ))}
                        </div>
                      </TabsContent>
                    </Tabs>
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* RIGHT SIDEBAR FILTER SHEET */}
      <Sheet open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <SheetContent
          side="right"
          className="sm:max-w-[390px] w-full p-0 flex flex-col justify-between bg-background border-l border-border shadow-2xl"
        >
          <div className="p-5 pb-4 border-b border-border flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsFilterOpen(false)}
                className="p-1.5 rounded-lg text-foreground hover:bg-muted transition-colors"
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
              <h2 className="text-xl font-bold tracking-tight text-foreground">Filters</h2>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={handleResetFilters}
              className="text-xs h-8 px-3 rounded-lg font-semibold hover:bg-muted"
            >
              Reset Filters
            </Button>
          </div>

          <div className="p-6 space-y-6 overflow-y-auto flex-1">
            <div>
              <h3 className="text-sm font-bold text-foreground mb-3">Location</h3>
              <div className="space-y-3">
                <select
                  value={tempCountry}
                  onChange={(e) => {
                    setTempCountry(e.target.value);
                    setTempState('all');
                    setTempCity('all');
                  }}
                  className="w-full h-11 rounded-xl border border-input bg-background px-3 text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                >
                  <option value="all">Select Country</option>
                  {countries.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>

                <select
                  value={tempState}
                  onChange={(e) => {
                    setTempState(e.target.value);
                    setTempCity('all');
                  }}
                  className="w-full h-11 rounded-xl border border-input bg-background px-3 text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                >
                  <option value="all">Select State</option>
                  {availableStates.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>

                <select
                  value={tempCity}
                  onChange={(e) => setTempCity(e.target.value)}
                  className="w-full h-11 rounded-xl border border-input bg-background px-3 text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
                >
                  <option value="all">Select City</option>
                  {availableCities.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-bold text-foreground mb-2">Category</h3>
              <select
                value={tempCategory}
                onChange={(e) => setTempCategory(e.target.value)}
                className="w-full h-11 rounded-xl border border-input bg-background px-3 text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
              >
                <option value="all">All Categories</option>
                {BRAND_INDUSTRIES.map((cat) => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>

            <div>
              <h3 className="text-sm font-bold text-foreground mb-2">Collaboration Type</h3>
              <select
                value={tempCollabType}
                onChange={(e) => setTempCollabType(e.target.value)}
                className="w-full h-11 rounded-xl border border-input bg-background px-3 text-xs text-foreground focus:ring-2 focus:ring-primary/40 focus:outline-none"
              >
                <option value="all">All Collaboration Types</option>
                {COLLABORATION_TYPES.map((ct) => (
                  <option key={ct.value} value={ct.value}>{ct.label}</option>
                ))}
              </select>
            </div>

            <div className="space-y-4 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <Label htmlFor="verified-only-switch" className="text-xs font-semibold text-foreground cursor-pointer">
                  Verified Brands Only
                </Label>
                <Switch
                  id="verified-only-switch"
                  checked={tempVerifiedOnly}
                  onCheckedChange={setTempVerifiedOnly}
                />
              </div>

              <div className="flex items-center justify-between">
                <Label htmlFor="hiring-only-switch" className="text-xs font-semibold text-foreground cursor-pointer">
                  Brands With Active Campaigns
                </Label>
                <Switch
                  id="hiring-only-switch"
                  checked={tempWithActiveCampaignsOnly}
                  onCheckedChange={setTempWithActiveCampaignsOnly}
                />
              </div>
            </div>
          </div>

          <div className="p-5 border-t border-border bg-muted/20">
            <Button onClick={handleApplyFilters} className="w-full h-10 text-xs font-semibold">
              Apply Filters
            </Button>
          </div>
        </SheetContent>
      </Sheet>

      {/* Send Collaboration Proposal Dialog */}
      <Dialog open={isProposalOpen} onOpenChange={setIsProposalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send Proposal to {selectedBrand?.company_name}</DialogTitle>
            <DialogDescription className="text-xs">
              Pitch your content format, audience fit, and collaboration idea directly to this brand.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Textarea
              rows={4}
              value={proposalMessage}
              onChange={(e) => setProposalMessage(e.target.value)}
              placeholder="Hi team, I'd love to collaborate on a creator reel series showcasing your products..."
              className="text-xs"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setIsProposalOpen(false)}>
              Cancel
            </Button>
            <Button size="sm" disabled={!proposalMessage.trim()} onClick={handleSendProposal}>
              Send Proposal
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Service / Media Preview Modal */}
      <Dialog open={Boolean(previewServiceItem)} onOpenChange={(o) => !o && setPreviewServiceItem(null)}>
        <DialogContent className="sm:max-w-xl p-0 overflow-hidden">
          {previewServiceItem && (
            <div>
              <div className="relative aspect-video bg-slate-900">
                <img
                  src={previewServiceItem.media_url}
                  alt={previewServiceItem.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute top-3 right-3 flex items-center gap-1.5">
                  {previewServiceItem.platforms.map((p) => renderPlatformBadge(p))}
                </div>
              </div>
              <div className="p-5 space-y-3">
                <div>
                  <h4 className="font-bold text-base text-foreground">{previewServiceItem.title}</h4>
                  <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                    {previewServiceItem.description}
                  </p>
                </div>

                {previewServiceItem.campaign && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge variant="secondary">{getCollaborationTypeLabel(previewServiceItem.campaign.campaign_type)}</Badge>
                    <span className="font-semibold text-foreground">
                      {formatCampaignBudget(previewServiceItem.campaign)}
                    </span>
                  </div>
                )}

                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3.5 h-3.5 text-red-500" />
                      {formatCompact(previewServiceItem.metrics.likes)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MessageSquare className="w-3.5 h-3.5" />
                      {formatCompact(previewServiceItem.metrics.comments)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Share2 className="w-3.5 h-3.5 text-blue-500" />
                      {formatCompact(previewServiceItem.metrics.shares)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5" />
                      {formatCompact(previewServiceItem.metrics.views)}
                    </span>
                  </div>

                  {previewServiceItem.campaign ? (
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-8 text-xs"
                        onClick={() => {
                          const cid = previewServiceItem.campaign!.id;
                          setPreviewServiceItem(null);
                          navigate(`/discover/campaigns/${cid}`);
                        }}
                      >
                        Details
                      </Button>
                      <Button
                        size="sm"
                        className="h-8 text-xs"
                        disabled={appliedCampaignSet.has(previewServiceItem.campaign.id)}
                        onClick={() => {
                          const camp = previewServiceItem.campaign!;
                          setPreviewServiceItem(null);
                          setApplyTarget(camp);
                        }}
                      >
                        {appliedCampaignSet.has(previewServiceItem.campaign.id) ? 'Applied' : 'Apply Now'}
                      </Button>
                    </div>
                  ) : (
                    <Button
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => {
                        setPreviewServiceItem(null);
                        setIsProposalOpen(true);
                      }}
                    >
                      Send Proposal
                    </Button>
                  )}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Gallery Photo Lightbox */}
      <Dialog open={Boolean(previewGalleryPhoto)} onOpenChange={(o) => !o && setPreviewGalleryPhoto(null)}>
        <DialogContent className="sm:max-w-2xl p-0 overflow-hidden bg-black/95 border-border">
          {previewGalleryPhoto && (
            <img
              src={previewGalleryPhoto.url}
              alt={previewGalleryPhoto.alt}
              className="w-full max-h-[80vh] object-contain"
            />
          )}
        </DialogContent>
      </Dialog>

      {/* Campaign Application Dialog */}
      {applyTarget && (
        <CampaignApplyDialog
          campaign={applyTarget}
          open={Boolean(applyTarget)}
          onOpenChange={(open) => {
            if (!open) setApplyTarget(null);
          }}
        />
      )}

      <MobileBottomNav />
    </div>
  );
};

export default BrandMarketplacePage;
