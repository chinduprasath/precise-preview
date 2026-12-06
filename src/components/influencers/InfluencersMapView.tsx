import React, { useEffect, useRef, useState, useMemo } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Influencer } from '@/types/location';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar } from '@/components/ui/avatar';
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { 
  Search, 
  MapPin, 
  Crosshair, 
  Instagram, 
  Facebook, 
  Twitter, 
  Youtube, 
  X, 
  ExternalLink,
  Heart,
  MessageCircle,
  Share2,
  PanelRightOpen,
  Radio,
  ChevronRight,
  Sparkles,
  Plus,
  Minus,
  Layers,
  Maximize2,
  Minimize2,
  Scan,
  Compass
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import PricesTabContent from '@/components/influencers/PricesTabContent';
import DataTabContent from '@/components/influencers/DataTabContent';
import ServicesTabContent from '@/components/influencers/ServicesTabContent';
import { useToast } from '@/hooks/use-toast';

interface InfluencersMapViewProps {
  influencers: Influencer[];
  selectedInfluencer: Influencer | null;
  onSelectInfluencer: (influencer: Influencer) => void;
  onBookInfluencer: (influencer: Influencer) => void;
}

// Coordinate mapping for Indian cities and major hubs
const CITY_COORDINATES: Record<string, [number, number]> = {
  // Delhi NCR
  'south delhi': [28.5402, 77.2065],
  'delhi': [28.6139, 77.2090],
  'new delhi': [28.6139, 77.2090],
  'north delhi': [28.7041, 77.1025],
  'west delhi': [28.6667, 77.0833],
  'east delhi': [28.6279, 77.2784],
  'noida': [28.5355, 77.3910],
  'gurgaon': [28.4595, 77.0266],
  'gurugram': [28.4595, 77.0266],
  'faridabad': [28.4089, 77.3178],

  // Maharashtra
  'mumbai': [19.0760, 72.8777],
  'pune': [18.5204, 73.8567],
  'nagpur': [21.1458, 79.0882],
  'thane': [19.2183, 72.9781],

  // Karnataka
  'bangalore': [12.9716, 77.5946],
  'bengaluru': [12.9716, 77.5946],
  'mysore': [12.2958, 76.6394],

  // Telangana & AP
  'hyderabad': [17.3850, 78.4867],
  'visakhapatnam': [17.6868, 83.2185],

  // Tamil Nadu
  'chennai': [13.0827, 80.2707],
  'coimbatore': [11.0168, 76.9558],

  // West Bengal
  'kolkata': [22.5726, 88.3639],

  // Gujarat
  'ahmedabad': [23.0225, 72.5714],
  'surat': [21.1702, 72.8311],

  // Rajasthan
  'jaipur': [26.9124, 75.7873],
  'udaipur': [24.5854, 73.7125],

  // Punjab & Haryana
  'chandigarh': [30.7333, 76.7794],
  'amritsar': [31.6340, 74.8723],

  // Goa
  'goa': [15.2993, 74.1240],

  // Kerala
  'kochi': [9.9312, 76.2673],
  
  // Others
  'lucknow': [26.8467, 80.9462],
  'indore': [22.7196, 75.8577],
};

type MapLayerType = 'street' | 'satellite' | 'canvas';

const MAP_LAYERS: Record<
  MapLayerType,
  { name: string; label: string; url: string; attribution: string; maxZoom: number; subdomains?: string[] }
> = {
  street: {
    name: 'Street View',
    label: 'Google Streets',
    url: 'https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}',
    attribution: '&copy; Google Maps',
    maxZoom: 20,
    subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
  },
  satellite: {
    name: 'Satellite',
    label: 'Hybrid Aerial',
    url: 'https://{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
    attribution: '&copy; Google Maps',
    maxZoom: 20,
    subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
  },
  canvas: {
    name: 'Light Canvas',
    label: 'Minimalist Gray',
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}',
    attribution: 'Tiles &copy; Esri &mdash; HERE, Garmin, METI/NASA',
    maxZoom: 16,
  },
};

const POPULAR_LOCATIONS = [
  'All',
  'Delhi',
  'Mumbai',
  'Bangalore',
  'Hyderabad',
  'Pune',
  'Goa',
  'Jaipur',
];

const formatNumber = (num?: number): string => {
  if (!num) return '0';
  if (num >= 1000000) return (num / 1000000).toFixed(1) + 'M';
  if (num >= 1000) return (num / 1000).toFixed(1) + 'K';
  return num.toString();
};

// Deterministic jitter helper so overlapping pins spread out nicely
function getInfluencerCoords(influencer: Influencer, index: number): [number, number] {
  let baseCoords: [number, number] | undefined;
  
  const cityName = influencer.city?.name?.toLowerCase().trim();
  if (cityName && CITY_COORDINATES[cityName]) {
    baseCoords = CITY_COORDINATES[cityName];
  } else if (cityName) {
    const match = Object.keys(CITY_COORDINATES).find(key => cityName.includes(key) || key.includes(cityName));
    if (match) baseCoords = CITY_COORDINATES[match];
  }

  if (!baseCoords) {
    const stateName = influencer.state?.name?.toLowerCase().trim();
    if (stateName && CITY_COORDINATES[stateName]) {
      baseCoords = CITY_COORDINATES[stateName];
    }
  }

  if (!baseCoords) {
    const fallbackCities: [number, number][] = [
      [28.5402, 77.2065], // South Delhi
      [19.0760, 72.8777], // Mumbai
      [12.9716, 77.5946], // Bangalore
      [17.3850, 78.4867], // Hyderabad
      [18.5204, 73.8567], // Pune
      [26.9124, 75.7873], // Jaipur
      [22.5726, 88.3639], // Kolkata
      [13.0827, 80.2707], // Chennai
    ];
    baseCoords = fallbackCities[index % fallbackCities.length];
  }

  const jitterLat = (((index * 17) % 19) - 9) * 0.007;
  const jitterLng = (((index * 23) % 19) - 9) * 0.007;

  return [baseCoords[0] + jitterLat, baseCoords[1] + jitterLng];
}

export default function InfluencersMapView({
  influencers,
  selectedInfluencer,
  onSelectInfluencer,
  onBookInfluencer,
}: InfluencersMapViewProps) {
  const navigate = useNavigate();
  const { toast } = useToast();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Record<string, L.Marker>>({});
  const userMarkerRef = useRef<L.Marker | null>(null);
  const audienceCircleRef = useRef<L.Circle | null>(null);

  const [locationSearch, setLocationSearch] = useState('');
  const [selectedTag, setSelectedTag] = useState('All');
  const [userCoords, setUserCoords] = useState<[number, number] | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [activeInfluencer, setActiveInfluencer] = useState<Influencer | null>(null);
  
  const [sideProfileInfluencer, setSideProfileInfluencer] = useState<Influencer | null>(null);
  // Currently highlighted audience circle influencer ID
  const [highlightedAudienceId, setHighlightedAudienceId] = useState<string | null>(null);

  // Full Functional Map states & refs
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const hasCenteredInitialViewRef = useRef(false);
  const [currentLayer, setCurrentLayer] = useState<MapLayerType>('street');
  const [isLayerMenuOpen, setIsLayerMenuOpen] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Sync activeInfluencer with parent's selectedInfluencer
  useEffect(() => {
    if (selectedInfluencer) {
      setActiveInfluencer(selectedInfluencer);
    }
  }, [selectedInfluencer]);

  // Filter influencers based on search query or selected tag
  const filteredInfluencers = useMemo(() => {
    return influencers.filter((inf) => {
      const locationText = `${inf.city?.name || ''} ${inf.state?.name || ''} ${inf.country?.name || ''}`.toLowerCase();
      const nameText = `${inf.name || ''} ${inf.username || ''} ${inf.niche?.name || ''}`.toLowerCase();
      
      const query = locationSearch.toLowerCase().trim();

      if (selectedTag !== 'All') {
        const tag = selectedTag.toLowerCase();
        const matchesTag = locationText.includes(tag) || (tag === 'delhi' && locationText.includes('delhi'));
        if (!matchesTag) return false;
      }

      if (!query) return true;
      return locationText.includes(query) || nameText.includes(query);
    });
  }, [influencers, locationSearch, selectedTag]);

  // Close layer menu on outside click
  useEffect(() => {
    if (!isLayerMenuOpen) return;
    const handleOutsideClick = () => setIsLayerMenuOpen(false);
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, [isLayerMenuOpen]);

  // Request user's location on mount
  useEffect(() => {
    if ('geolocation' in navigator) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          setUserCoords(coords);
          setIsLocating(false);
        },
        (err) => {
          console.warn('Geolocation access not available or denied:', err.message);
          setUserCoords([28.5402, 77.2065]);
          setIsLocating(false);
        },
        { timeout: 7000 }
      );
    } else {
      setUserCoords([28.5402, 77.2065]);
    }
  }, []);

  // Initialize Leaflet Map with full functional zoom and interaction
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapInstanceRef.current) return;

    const defaultCenter: [number, number] = [28.5402, 77.2065];
    const map = L.map(mapContainerRef.current, {
      center: defaultCenter,
      zoom: 11,
      minZoom: 3,
      maxZoom: 19,
      zoomControl: false, // Replaced with custom sleek floating controls
      scrollWheelZoom: true,
      doubleClickZoom: true,
      touchZoom: true,
      boxZoom: true,
      keyboard: true,
      dragging: true,
    });

    // Add initial tile layer
    const initialConfig = MAP_LAYERS.street;
    tileLayerRef.current = L.tileLayer(initialConfig.url, {
      attribution: initialConfig.attribution,
      maxZoom: initialConfig.maxZoom,
      ...(initialConfig.subdomains ? { subdomains: initialConfig.subdomains } : {}),
    }).addTo(map);

    mapInstanceRef.current = map;

    // Invalidate size once DOM stabilizes
    setTimeout(() => {
      map.invalidateSize();
    }, 150);

    return () => {
      map.remove();
      mapInstanceRef.current = null;
      tileLayerRef.current = null;
    };
  }, []);

  // Dynamic Tile Layer Switcher (Street, Satellite, Light Canvas)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      tileLayerRef.current.remove();
    }

    const config = MAP_LAYERS[currentLayer];
    tileLayerRef.current = L.tileLayer(config.url, {
      attribution: config.attribution,
      maxZoom: config.maxZoom,
      ...(config.subdomains ? { subdomains: config.subdomains } : {}),
    }).addTo(map);
  }, [currentLayer]);

  // Automatic Viewport Resizing (Fixes Leaflet canvas misalignment when drawers open/close)
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const resizeObserver = new ResizeObserver(() => {
      mapInstanceRef.current?.invalidateSize();
    });

    resizeObserver.observe(mapContainerRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 250);
    return () => clearTimeout(timer);
  }, [sideProfileInfluencer, isFullscreen]);

  // Update User Location Marker on the Map
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map || !userCoords) return;

    if (userMarkerRef.current) {
      userMarkerRef.current.setLatLng(userCoords);
    } else {
      const userIcon = L.divIcon({
        className: 'user-location-marker',
        html: `
          <div class="relative flex items-center justify-center">
            <span class="absolute w-8 h-8 rounded-full bg-blue-500/30 animate-ping"></span>
            <div class="w-5 h-5 rounded-full bg-blue-600 border-2 border-white shadow-md flex items-center justify-center">
              <div class="w-2 h-2 rounded-full bg-white"></div>
            </div>
          </div>
        `,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker(userCoords, { icon: userIcon, zIndexOffset: 1000 });
      marker.bindTooltip('Your Location', { direction: 'top', offset: [0, -10] });
      marker.addTo(map);
      userMarkerRef.current = marker;

      // Only set initial view once on startup so user's manual zoom out / pan isn't overwritten
      if (!hasCenteredInitialViewRef.current && !selectedInfluencer) {
        map.setView(userCoords, 11);
        hasCenteredInitialViewRef.current = true;
      }
    }
  }, [userCoords, selectedInfluencer]);

  // Open profile page in new tab
  const handleOpenProfileInNewTab = (influencerId: string) => {
    window.open(`/influencers/${influencerId}`, '_blank', 'noopener,noreferrer');
  };

  // Consistent coordinate map keyed by influencer ID (ensures pin & audience circle always align)
  const coordsById = useMemo(() => {
    const map: Record<string, [number, number]> = {};
    influencers.forEach((inf, idx) => {
      map[inf.id] = getInfluencerCoords(inf, idx);
    });
    return map;
  }, [influencers]);

  const buildPinIcon = (inf: Influencer, isSelected: boolean) => {
    const avatarUrl =
      inf.image_url || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200';
    return L.divIcon({
      className: `influencer-pin-marker ${isSelected ? 'pin-active' : ''}`,
      html: `
        <div style="position:relative;display:flex;flex-direction:column;align-items:center;cursor:pointer;transition:transform 0.2s ease;${
          isSelected ? 'transform:scale(1.14);' : ''
        }">
          <div style="width:44px;height:44px;border-radius:9999px;padding:2px;background:#ffffff;border:3px solid ${
            isSelected ? '#4f46e5' : '#ffffff'
          };box-shadow:${
            isSelected
              ? '0 0 0 5px rgba(79,70,229,0.28), 0 8px 18px rgba(15,23,42,0.32)'
              : '0 4px 12px rgba(15,23,42,0.28)'
          };overflow:hidden;">
            <img src="${avatarUrl}" alt="${inf.name}" style="width:100%;height:100%;border-radius:9999px;object-fit:cover;display:block;" />
          </div>
          <div style="width:10px;height:10px;transform:rotate(45deg);margin-top:-5px;background:${
            isSelected ? '#4f46e5' : '#1f2937'
          };box-shadow:0 2px 4px rgba(0,0,0,0.25);"></div>
          ${
            inf.is_verified
              ? `<div style="position:absolute;top:-2px;right:-2px;width:16px;height:16px;border-radius:9999px;background:#3b82f6;color:#ffffff;display:flex;align-items:center;justify-content:center;font-size:10px;font-weight:700;border:1.5px solid #ffffff;">✓</div>`
              : ''
          }
        </div>
      `,
      iconSize: [44, 52],
      iconAnchor: [22, 50],
      tooltipAnchor: [0, -46],
    });
  };

  // Highlight Audience Location Circle Area on the Map (centered on exact pin coordinates)
  const highlightAudienceArea = (inf: Influencer) => {
    const map = mapInstanceRef.current;
    if (!map) return;

    const coords = coordsById[inf.id] || getInfluencerCoords(inf, 0);

    // Remove any existing audience circle
    if (audienceCircleRef.current) {
      audienceCircleRef.current.remove();
      audienceCircleRef.current = null;
    }

    const locationName = inf.city?.name
      ? `${inf.city.name}${inf.state?.name ? `, ${inf.state.name}` : ''}`
      : inf.state?.name || 'Primary Region';

    // Draw radius circle highlighting the influencer's core audience zone (~16km radius)
    const circle = L.circle(coords, {
      radius: 16000,
      color: '#2563eb',
      weight: 2.5,
      dashArray: '6, 8',
      fillColor: '#3b82f6',
      fillOpacity: 0.2,
    }).addTo(map);

    circle.bindTooltip(
      `<div style="font-size:11px;font-weight:600;padding:5px 10px;background:#2563eb;color:#ffffff;border-radius:8px;box-shadow:0 6px 16px rgba(37,99,235,0.35);border:1px solid #60a5fa;white-space:nowrap;">
         📍 ${inf.name}'s Audience Area (~16 km radius • ${locationName})
       </div>`,
      { permanent: true, direction: 'top', className: 'audience-circle-tooltip', offset: [0, -14] }
    );

    audienceCircleRef.current = circle;
    setHighlightedAudienceId(inf.id);

    // Fit circle comfortably with extra bottom padding so the selected bottom card never covers the pin/circle
    map.fitBounds(circle.getBounds(), {
      paddingTopLeft: [60, 70],
      paddingBottomRight: [60, 170],
      maxZoom: 12,
      animate: true,
    });
  };

  const removeAudienceHighlight = () => {
    if (audienceCircleRef.current) {
      audienceCircleRef.current.remove();
      audienceCircleRef.current = null;
    }
    setHighlightedAudienceId(null);
  };

  // Render Influencer Markers (only rebuild when filtered list changes — prevents flicker & broken hover!)
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Clear old markers
    Object.values(markersRef.current).forEach((m) => m.remove());
    markersRef.current = {};

    filteredInfluencers.forEach((inf, idx) => {
      const coords = coordsById[inf.id] || getInfluencerCoords(inf, idx);
      const isSelected = activeInfluencer?.id === inf.id || sideProfileInfluencer?.id === inf.id;
      const avatarUrl = inf.image_url || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200';
      const handleName = inf.username || `@${inf.name.toLowerCase().replace(/\s+/g, '_')}`;
      const locationText = inf.city?.name
        ? `${inf.city.name}${inf.state?.name ? `, ${inf.state.name}` : ''}`
        : inf.state?.name || 'India';

      // Crisp fixed-width hover card so text never clips or overflows
      const tooltipContent = `
        <div style="width:280px;background:#ffffff;color:#0f172a;padding:14px;border-radius:14px;box-shadow:0 16px 36px rgba(15,23,42,0.22);border:1px solid #e2e8f0;text-align:left;white-space:normal;font-family:Inter,system-ui,sans-serif;">
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:10px;padding-bottom:10px;border-bottom:1px solid #f1f5f9;">
            <img src="${avatarUrl}" alt="${inf.name}" style="width:44px;height:44px;border-radius:9999px;object-fit:cover;border:1px solid #e2e8f0;flex-shrink:0;" />
            <div style="min-width:0;flex:1;">
              <div style="font-weight:700;font-size:13.5px;color:#0f172a;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${inf.name}</div>
              <div style="font-size:11.5px;color:#4f46e5;font-weight:500;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${handleName}</div>
              <div style="font-size:11px;color:#64748b;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">📍 ${locationText}</div>
            </div>
          </div>

          <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;font-size:11.5px;">
            <div style="display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:8px;background:rgba(236,72,153,0.10);border:1px solid rgba(236,72,153,0.22);color:#db2777;font-weight:600;">
              <span>IG</span>
              <span style="margin-left:auto;">${formatNumber(inf.followers_instagram)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:8px;background:rgba(59,130,246,0.10);border:1px solid rgba(59,130,246,0.22);color:#2563eb;font-weight:600;">
              <span>FB</span>
              <span style="margin-left:auto;">${formatNumber(inf.followers_facebook)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:8px;background:rgba(239,68,68,0.10);border:1px solid rgba(239,68,68,0.22);color:#dc2626;font-weight:600;">
              <span>YT</span>
              <span style="margin-left:auto;">${formatNumber(inf.followers_youtube)}</span>
            </div>
            <div style="display:flex;align-items:center;gap:6px;padding:6px 8px;border-radius:8px;background:rgba(14,165,233,0.10);border:1px solid rgba(14,165,233,0.22);color:#0284c7;font-weight:600;">
              <span>TW</span>
              <span style="margin-left:auto;">${formatNumber(inf.followers_twitter)}</span>
            </div>
          </div>

          <div style="margin-top:10px;padding-top:8px;border-top:1px solid #f1f5f9;display:flex;align-items:center;justify-content:space-between;font-size:11px;">
            <span style="display:inline-flex;align-items:center;gap:5px;font-weight:600;color:#059669;">
              <span style="width:6px;height:6px;border-radius:9999px;background:#10b981;display:inline-block;"></span>
              Available
            </span>
            <span style="font-weight:600;color:#4f46e5;">Click pin for audience zone →</span>
          </div>
        </div>
      `;

      const marker = L.marker(coords, {
        icon: buildPinIcon(inf, isSelected),
        zIndexOffset: isSelected ? 600 : 100,
      });

      marker.bindTooltip(tooltipContent, {
        direction: 'top',
        className: 'influencer-map-tooltip',
        offset: [0, -48],
        opacity: 1,
        sticky: false,
      });

      marker.on('mouseover', () => {
        Object.values(markersRef.current).forEach((m) => {
          if (m !== marker) m.closeTooltip();
        });
        marker.openTooltip();
      });

      marker.on('mouseout', () => {
        marker.closeTooltip();
      });

      marker.on('click', () => {
        marker.closeTooltip();
        setActiveInfluencer(inf);
        onSelectInfluencer(inf);
        highlightAudienceArea(inf);
      });

      marker.addTo(map);
      markersRef.current[inf.id] = marker;
    });
  }, [filteredInfluencers, coordsById]);

  // Update active marker pin icon in-place without tearing down markers or breaking hover!
  useEffect(() => {
    filteredInfluencers.forEach((inf) => {
      const marker = markersRef.current[inf.id];
      if (!marker) return;
      const isSelected = activeInfluencer?.id === inf.id || sideProfileInfluencer?.id === inf.id;
      marker.setIcon(buildPinIcon(inf, isSelected));
      marker.setZIndexOffset(isSelected ? 600 : 100);
    });
  }, [activeInfluencer?.id, sideProfileInfluencer?.id, filteredInfluencers]);

  // Toggle or highlight audience location circle on map (Item 2)
  const handleToggleAudienceCircle = (inf: Influencer, e: React.MouseEvent) => {
    e.stopPropagation();
    if (highlightedAudienceId === inf.id && audienceCircleRef.current) {
      removeAudienceHighlight();
      toast({
        title: "Audience Circle Cleared",
        description: `Closed audience area circle for ${inf.name}.`,
      });
    } else {
      highlightAudienceArea(inf);
      setActiveInfluencer(inf);
      onSelectInfluencer(inf);
      toast({
        title: "Audience Location Highlighted",
        description: `Highlighting ${inf.name}'s core audience zone on the map.`,
      });
    }
  };

  // When card right-end profile drawer icon is clicked: open side profile section & highlight audience zone
  const handleOpenSideProfileSection = (inf: Influencer) => {
    setSideProfileInfluencer(inf);
    setActiveInfluencer(inf);
    onSelectInfluencer(inf);
    highlightAudienceArea(inf);
  };

  const handleCloseSideProfileSection = () => {
    setSideProfileInfluencer(null);
  };

  // Handle Location Search / Tag Selection
  const handleLocationSearch = (query: string) => {
    setLocationSearch(query);
    const map = mapInstanceRef.current;
    if (!map) return;

    const trimmed = query.toLowerCase().trim();
    if (!trimmed) {
      if (userCoords) map.setView(userCoords, 11);
      return;
    }

    let targetCoords = CITY_COORDINATES[trimmed];
    if (!targetCoords) {
      const match = Object.keys(CITY_COORDINATES).find(key => key.includes(trimmed) || trimmed.includes(key));
      if (match) targetCoords = CITY_COORDINATES[match];
    }

    if (targetCoords) {
      map.flyTo(targetCoords, 12, { duration: 1.2 });
    }
  };

  const handleSelectTag = (tag: string) => {
    setSelectedTag(tag);
    if (tag === 'All') {
      setLocationSearch('');
      if (mapInstanceRef.current && userCoords) {
        mapInstanceRef.current.setView(userCoords, 11);
      }
      return;
    }

    handleLocationSearch(tag);
  };

  const handleRecenterUserLocation = () => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (userCoords) {
      map.flyTo(userCoords, 12, { duration: 1 });
    } else if ('geolocation' in navigator) {
      setIsLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          setUserCoords(coords);
          setIsLocating(false);
          map.flyTo(coords, 12, { duration: 1 });
        },
        () => setIsLocating(false)
      );
    }
  };

  const handleCardClick = (inf: Influencer) => {
    setActiveInfluencer(inf);
    onSelectInfluencer(inf);
    Object.values(markersRef.current).forEach((m) => m.closeTooltip());
    highlightAudienceArea(inf);
  };

  const handleZoomIn = () => {
    mapInstanceRef.current?.zoomIn();
  };

  const handleZoomOut = () => {
    mapInstanceRef.current?.zoomOut();
  };

  const handleFitAllMarkers = () => {
    const map = mapInstanceRef.current;
    if (!map || filteredInfluencers.length === 0) return;
    const coordsList = filteredInfluencers.map((inf, idx) => coordsById[inf.id] || getInfluencerCoords(inf, idx));
    const bounds = L.latLngBounds(coordsList);
    map.fitBounds(bounds, { padding: [60, 60], maxZoom: 14 });
    toast({
      title: "View Adjusted",
      description: `Showing all ${filteredInfluencers.length} visible creators on the map.`,
    });
  };

  const handleToggleFullscreen = () => {
    setIsFullscreen((prev) => !prev);
    setTimeout(() => {
      mapInstanceRef.current?.invalidateSize();
    }, 250);
  };

  const getSocialMediaPageName = (influencer: Influencer) => {
    if (influencer.followers_instagram && influencer.followers_instagram > 0) {
      return `@${influencer.name.toLowerCase().replace(/\s+/g, '_')}`;
    }
    if (influencer.followers_facebook && influencer.followers_facebook > 0) {
      return `${influencer.name.replace(/\s+/g, '_')} on Facebook`;
    }
    if (influencer.followers_youtube && influencer.followers_youtube > 0) {
      return `${influencer.name.replace(/\s+/g, '_')} YouTube`;
    }
    return `@${influencer.name.toLowerCase().replace(/\s+/g, '_')}`;
  };

  return (
    <div className={`relative w-full ${
      isFullscreen 
        ? 'fixed inset-0 z-[9990] h-screen w-screen rounded-none bg-background' 
        : 'h-[calc(100vh-170px)] min-h-[620px] rounded-2xl border border-border shadow-sm bg-background'
    } overflow-hidden flex flex-col md:flex-row transition-all duration-300`}>
      {/* SECTION 1 (LEFT SIDE): Location Search & Influencers List */}
      <div className="w-full md:w-[360px] lg:w-[390px] h-[340px] md:h-full shrink-0 border-r border-border bg-card flex flex-col z-10 shadow-lg md:shadow-none">
        {/* Header & Search Bar */}
        <div className="p-4 border-b border-border space-y-3 bg-card">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <h3 className="font-semibold text-foreground text-sm">Explore by Location</h3>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleRecenterUserLocation}
              disabled={isLocating}
              className="h-7 text-xs px-2.5 gap-1.5 text-muted-foreground hover:text-foreground"
              title="Center on my location"
            >
              <Crosshair className={`w-3.5 h-3.5 ${isLocating ? 'animate-spin text-primary' : ''}`} />
              <span>Near Me</span>
            </Button>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              value={locationSearch}
              onChange={(e) => handleLocationSearch(e.target.value)}
              placeholder="Search city, region, or influencer..."
              className="pl-9 pr-8 h-9 text-xs bg-muted/20 border-border/70 focus-visible:bg-background"
            />
            {locationSearch && (
              <button
                type="button"
                onClick={() => handleLocationSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Quick Location Filter Tags */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none text-xs">
            {POPULAR_LOCATIONS.map((loc) => {
              const active = selectedTag === loc;
              return (
                <button
                  key={loc}
                  type="button"
                  onClick={() => handleSelectTag(loc)}
                  className={`px-2.5 py-1 rounded-full whitespace-nowrap text-xs transition-colors shrink-0 ${
                    active
                      ? 'bg-primary text-primary-foreground font-semibold shadow-xs'
                      : 'bg-muted/40 hover:bg-muted text-muted-foreground hover:text-foreground'
                  }`}
                >
                  {loc}
                </button>
              );
            })}
          </div>

          {/* Count bar */}
          <div className="flex items-center justify-between text-[11px] text-muted-foreground pt-0.5">
            <span>
              Showing <strong className="text-foreground">{filteredInfluencers.length}</strong> influencer{filteredInfluencers.length === 1 ? '' : 's'} on map
            </span>
            {selectedTag !== 'All' && (
              <span className="text-primary font-medium">📍 {selectedTag}</span>
            )}
          </div>
        </div>

        {/* Scrollable Influencers List with Right-End Profile / Audience Icon */}
        <div className="flex-1 overflow-y-auto divide-y divide-border/60">
          {filteredInfluencers.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-foreground">No influencers found</p>
              <p className="text-xs text-muted-foreground">
                Try searching another city or click "All" to view all available creators.
              </p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleSelectTag('All')}
                className="mt-2 text-xs"
              >
                Reset to All
              </Button>
            </div>
          ) : (
            filteredInfluencers.map((inf) => {
              const isSelected = activeInfluencer?.id === inf.id;
              const isDrawerActive = sideProfileInfluencer?.id === inf.id;
              const isAudienceActive = highlightedAudienceId === inf.id;
              const avatarUrl = inf.image_url || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200';
              const locationStr = inf.city?.name
                ? `${inf.city.name}${inf.state?.name ? `, ${inf.state.name}` : ''}`
                : (inf.state?.name || 'India');

              return (
                <div
                  key={inf.id}
                  onClick={() => handleCardClick(inf)}
                  className={`p-3.5 transition-all cursor-pointer hover:bg-muted/40 ${
                    isDrawerActive 
                      ? 'bg-primary/10 border-l-4 border-l-primary' 
                      : isSelected 
                        ? 'bg-primary/5 border-l-4 border-l-primary' 
                        : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <Avatar className="h-11 w-11 shrink-0 border border-border shadow-xs">
                      <img src={avatarUrl} alt={inf.name} className="object-cover w-full h-full" />
                    </Avatar>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className="font-semibold text-sm text-foreground truncate">{inf.name}</h4>
                        
                        {/* Right side actions: Book + Audience Circle Icon + Profile Drawer Icon */}
                        <div className="flex items-center gap-1 shrink-0">
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={(e) => {
                              e.stopPropagation();
                              onBookInfluencer(inf);
                            }}
                            className="h-6 px-2 text-[11px] font-medium text-primary hover:bg-primary/10 hover:text-primary shrink-0"
                          >
                            Book
                          </Button>

                          {/* Icon 1: Highlight Audience Location Circle Area on the Map */}
                          <button
                            type="button"
                            onClick={(e) => handleToggleAudienceCircle(inf, e)}
                            className={`p-1.5 rounded-md transition-all ${
                              isAudienceActive
                                ? 'bg-blue-600 text-white shadow-xs ring-2 ring-blue-400/50'
                                : 'text-muted-foreground hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40'
                            }`}
                            title={isAudienceActive ? "Hide Audience Location Circle" : "Highlight Audience Location Area on Map"}
                          >
                            <Radio className={`w-3.5 h-3.5 ${isAudienceActive ? 'animate-pulse' : ''}`} />
                          </button>

                          {/* Icon 2: Open Profile Details Section beside the list */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              if (isDrawerActive) {
                                handleCloseSideProfileSection();
                              } else {
                                handleOpenSideProfileSection(inf);
                              }
                            }}
                            className={`p-1.5 rounded-md transition-colors ${
                              isDrawerActive
                                ? 'bg-primary text-primary-foreground shadow-xs'
                                : 'text-muted-foreground hover:text-foreground hover:bg-muted/80'
                            }`}
                            title={isDrawerActive ? "Close Profile Details Section" : "Open Profile Details Section Beside List"}
                          >
                            <PanelRightOpen className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-0.5 truncate">
                        {inf.niche && (
                          <span className="font-medium text-foreground/80">{inf.niche.name}</span>
                        )}
                        {inf.niche && <span>•</span>}
                        <span className="truncate">📍 {locationStr}</span>
                      </div>

                      {/* Social followers row */}
                      <div className="flex items-center gap-2.5 mt-2 flex-wrap text-xs">
                        {inf.followers_instagram ? (
                          <div className="flex items-center gap-1 text-pink-600 dark:text-pink-400">
                            <Instagram className="w-3.5 h-3.5" />
                            <span className="font-medium text-[11px]">{formatNumber(inf.followers_instagram)}</span>
                          </div>
                        ) : null}
                        {inf.followers_facebook ? (
                          <div className="flex items-center gap-1 text-blue-600 dark:text-blue-400">
                            <Facebook className="w-3.5 h-3.5" />
                            <span className="font-medium text-[11px]">{formatNumber(inf.followers_facebook)}</span>
                          </div>
                        ) : null}
                        {inf.followers_youtube ? (
                          <div className="flex items-center gap-1 text-red-600 dark:text-red-400">
                            <Youtube className="w-3.5 h-3.5" />
                            <span className="font-medium text-[11px]">{formatNumber(inf.followers_youtube)}</span>
                          </div>
                        ) : null}
                        {inf.followers_twitter ? (
                          <div className="flex items-center gap-1 text-sky-500">
                            <Twitter className="w-3.5 h-3.5" />
                            <span className="font-medium text-[11px]">{formatNumber(inf.followers_twitter)}</span>
                          </div>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* SECTION 2 (BESIDE LEFT LIST): Profile Details Section (Items 3 & 5, matches Image 2) */}
      {sideProfileInfluencer && (
        <div className="w-full sm:w-[480px] lg:w-[520px] h-full shrink-0 border-r border-border bg-card z-20 flex flex-col shadow-2xl overflow-y-auto animate-in slide-in-from-left duration-200">
          {/* Top action bar of profile section */}
          <div className="p-4 border-b border-border flex items-center justify-between sticky top-0 bg-card/95 backdrop-blur-md z-10">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse"></span>
              <h3 className="font-bold text-base text-foreground">Profile Overview</h3>
            </div>
            <div className="flex items-center gap-1.5">
              {/* Item 2: Open profile in new tab */}
              <Button
                variant="outline"
                size="sm"
                onClick={() => handleOpenProfileInNewTab(sideProfileInfluencer.id)}
                className="h-8 text-xs gap-1.5 px-2.5 text-primary hover:text-primary hover:bg-primary/10"
                title="Open full profile in new tab"
              >
                <span>View Full Page</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={handleCloseSideProfileSection}
                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                title="Close Profile Section"
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Profile Details Content matching Image 2 */}
          <div className="p-5 space-y-6">
            {/* Audience Location Highlight Banner (Item 5) */}
            <div 
              onClick={() => highlightAudienceArea(sideProfileInfluencer)}
              className="flex items-center justify-between p-3 rounded-xl bg-blue-500/10 hover:bg-blue-500/15 border border-blue-500/20 text-xs cursor-pointer transition-colors"
              title="Click to view & center audience reach area on map"
            >
              <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-medium">
                <Radio className={`w-4 h-4 text-blue-600 ${highlightedAudienceId === sideProfileInfluencer.id ? 'animate-pulse' : ''}`} />
                <span>Audience Reach Area Highlighted on Map</span>
              </div>
              <span className="font-semibold text-blue-800 dark:text-blue-300">~16 km Radius</span>
            </div>

            {/* Profile Header Block matching Image 2 */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-2xl font-bold text-foreground">Profile</h2>
                <Button 
                  onClick={() => onBookInfluencer(sideProfileInfluencer)}
                  className="bg-primary text-primary-foreground hover:bg-primary/90 px-6 py-2"
                >
                  Book
                </Button>
              </div>

              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-4">
                  <Avatar className="h-20 w-20 border-2 border-border shadow-xs">
                    <img 
                      src={sideProfileInfluencer.image_url || 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200'} 
                      alt={sideProfileInfluencer.name} 
                      className="h-full w-full object-cover" 
                    />
                  </Avatar>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-xl font-semibold text-foreground">
                        {getSocialMediaPageName(sideProfileInfluencer)}
                      </h3>
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-red-500">
                        <Heart className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="icon" 
                        onClick={() => navigate('/chats')} 
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                      >
                        <MessageCircle className="h-4 w-4" />
                      </Button>
                    </div>

                    <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
                      {sideProfileInfluencer.niche && (
                        <span>{sideProfileInfluencer.niche.name}</span>
                      )}
                      {sideProfileInfluencer.city && (
                        <span>• {sideProfileInfluencer.city.name}, {sideProfileInfluencer.state?.name || 'India'}</span>
                      )}
                      <Button variant="ghost" size="icon" className="h-6 w-6 text-muted-foreground hover:text-foreground">
                        <Share2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Social media follower counts column matching Image 2 */}
                <div className="flex flex-row gap-x-5 shrink-0">
                  {sideProfileInfluencer.followers_instagram ? (
                    <div className="flex flex-col items-center gap-1">
                      <Instagram className="h-5 w-5 text-social-instagram" />
                      <span className="text-xs font-semibold">{formatNumber(sideProfileInfluencer.followers_instagram)}</span>
                    </div>
                  ) : null}
                  {sideProfileInfluencer.followers_facebook ? (
                    <div className="flex flex-col items-center gap-1">
                      <Facebook className="h-5 w-5 text-social-facebook" />
                      <span className="text-xs font-semibold">{formatNumber(sideProfileInfluencer.followers_facebook)}</span>
                    </div>
                  ) : null}
                  {sideProfileInfluencer.followers_youtube ? (
                    <div className="flex flex-col items-center gap-1">
                      <Youtube className="h-5 w-5 text-social-youtube" />
                      <span className="text-xs font-semibold">{formatNumber(sideProfileInfluencer.followers_youtube)}</span>
                    </div>
                  ) : null}
                  {sideProfileInfluencer.followers_twitter ? (
                    <div className="flex flex-col items-center gap-1">
                      <Twitter className="h-5 w-5 text-social-twitter" />
                      <span className="text-xs font-semibold">{formatNumber(sideProfileInfluencer.followers_twitter)}</span>
                    </div>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Profile Tabs matching Image 2 */}
            <Tabs defaultValue="services" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="services">Services</TabsTrigger>
                <TabsTrigger value="prices">Prices</TabsTrigger>
                <TabsTrigger value="data">Data</TabsTrigger>
              </TabsList>
              
              <TabsContent value="services" className="mt-4">
                <ServicesTabContent 
                  influencerId={sideProfileInfluencer.id} 
                  influencerName={sideProfileInfluencer.name} 
                />
              </TabsContent>

              <TabsContent value="prices" className="mt-4">
                <PricesTabContent 
                  influencerId={sideProfileInfluencer.id} 
                  influencerName={sideProfileInfluencer.name} 
                />
              </TabsContent>

              <TabsContent value="data" className="mt-4">
                <DataTabContent influencerId={sideProfileInfluencer.id} />
              </TabsContent>
            </Tabs>
          </div>
        </div>
      )}

      {/* SECTION 3: Interactive Full Map */}
      <div className="flex-1 relative h-[400px] md:h-full bg-muted/20 min-w-0">
        <div ref={mapContainerRef} className="w-full h-full outline-none" />

        {/* Top-Left: Floating Status Badges */}
        <div className="absolute top-4 left-4 z-[500] flex flex-col gap-2 pointer-events-none">
          <div className="bg-card/95 backdrop-blur-md px-3 py-1.5 rounded-lg border border-border/80 shadow-md text-xs flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-pulse"></span>
            <span className="font-medium text-foreground text-[11px]">Hover icons to preview profile</span>
          </div>

          {highlightedAudienceId && (
            <div className="pointer-events-auto bg-blue-600/95 text-white backdrop-blur-md px-3 py-1.5 rounded-lg shadow-md text-xs flex items-center justify-between gap-2 font-medium animate-in fade-in">
              <span className="flex items-center gap-1.5">
                <Radio className="w-3.5 h-3.5 animate-pulse" />
                <span>Audience Reach Area Active</span>
              </span>
              <button
                type="button"
                onClick={removeAudienceHighlight}
                className="hover:bg-white/20 rounded p-0.5 transition-colors"
                title="Clear audience area circle"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {/* Top-Right: Full Functional Floating Map Controls Bar */}
        <div className="absolute top-4 right-4 z-[500] flex flex-col items-end gap-2 pointer-events-auto">
          {/* Basemap Switcher Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsLayerMenuOpen((prev) => !prev);
              }}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-card/95 backdrop-blur-md border border-border shadow-lg text-xs font-medium text-foreground hover:bg-muted/80 transition-all cursor-pointer"
              title="Change map style"
            >
              <Layers className="w-3.5 h-3.5 text-primary" />
              <span className="capitalize">{MAP_LAYERS[currentLayer].name}</span>
            </button>

            {isLayerMenuOpen && (
              <div 
                onClick={(e) => e.stopPropagation()}
                className="absolute right-0 top-9 w-44 bg-card/98 backdrop-blur-lg border border-border rounded-xl shadow-2xl p-1.5 space-y-1 z-30 animate-in fade-in zoom-in-95"
              >
                {(Object.keys(MAP_LAYERS) as MapLayerType[]).map((key) => {
                  const layer = MAP_LAYERS[key];
                  const isActive = currentLayer === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => {
                        setCurrentLayer(key);
                        setIsLayerMenuOpen(false);
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs transition-colors flex items-center justify-between cursor-pointer ${
                        isActive
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : 'text-foreground hover:bg-muted/80'
                      }`}
                    >
                      <span>{layer.name}</span>
                      <span className={`text-[10px] opacity-75 ${isActive ? 'text-primary-foreground' : 'text-muted-foreground'}`}>{layer.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Main Controls Dock: Zoom In, Zoom Out, Fit Bounds, Recenter, Fullscreen */}
          <div className="flex flex-col bg-card/95 backdrop-blur-md border border-border rounded-xl shadow-xl overflow-hidden divide-y divide-border/60">
            {/* Zoom In (+), fully functional */}
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-2.5 text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors flex items-center justify-center cursor-pointer"
              title="Zoom In (+)"
            >
              <Plus className="w-4 h-4" />
            </button>

            {/* Zoom Out (-), fully functional */}
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-2.5 text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors flex items-center justify-center cursor-pointer"
              title="Zoom Out (-)"
            >
              <Minus className="w-4 h-4" />
            </button>

            {/* Fit All Markers in View */}
            <button
              type="button"
              onClick={handleFitAllMarkers}
              className="p-2.5 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors flex items-center justify-center cursor-pointer"
              title="Fit All Creators in View"
            >
              <Scan className="w-4 h-4" />
            </button>

            {/* Recenter My Location */}
            <button
              type="button"
              onClick={handleRecenterUserLocation}
              disabled={isLocating}
              className="p-2.5 text-muted-foreground hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/40 transition-colors flex items-center justify-center disabled:opacity-50 cursor-pointer"
              title="Center on My Location"
            >
              <Crosshair className={`w-4 h-4 ${isLocating ? 'animate-spin text-blue-600' : ''}`} />
            </button>

            {/* Toggle Fullscreen Map */}
            <button
              type="button"
              onClick={handleToggleFullscreen}
              className="p-2.5 text-muted-foreground hover:text-foreground hover:bg-muted/80 transition-colors flex items-center justify-center cursor-pointer"
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen Map"}
            >
              {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Active Influencer Floating Quick Bar (Selected Card at Bottom) */}
        {activeInfluencer && !sideProfileInfluencer && (
          <div className="absolute bottom-4 left-4 right-4 md:left-4 md:right-auto md:w-[400px] z-[600] bg-card/95 backdrop-blur-md p-4 rounded-2xl border border-border shadow-2xl animate-in fade-in slide-in-from-bottom-2">
            <div className="flex items-center gap-3">
              <Avatar className="h-12 w-12 border-2 border-primary shrink-0">
                <img
                  src={
                    activeInfluencer.image_url ||
                    'https://images.unsplash.com/photo-1494790108377-be9c29b29330?q=80&w=200'
                  }
                  alt={activeInfluencer.name}
                  className="object-cover w-full h-full"
                />
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <h4 className="font-bold text-sm text-foreground truncate">{activeInfluencer.name}</h4>
                    {highlightedAudienceId === activeInfluencer.id && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-blue-500/15 text-blue-600 dark:text-blue-400 text-[10px] font-semibold shrink-0">
                        <Radio className="w-2.5 h-2.5" />
                        16km Zone
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveInfluencer(null);
                      removeAudienceHighlight();
                    }}
                    className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-muted/70 transition-colors"
                    title="Close selected creator card"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">
                  {activeInfluencer.niche?.name || 'Creator'} • 📍{' '}
                  {activeInfluencer.city?.name
                    ? `${activeInfluencer.city.name}${activeInfluencer.state?.name ? `, ${activeInfluencer.state.name}` : ''}`
                    : activeInfluencer.state?.name || 'India'}
                </p>
                <div className="flex items-center gap-2.5 mt-1.5 flex-wrap text-xs">
                  <span className="text-[11px] font-semibold text-pink-600">IG: {formatNumber(activeInfluencer.followers_instagram)}</span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-[11px] font-semibold text-blue-600">FB: {formatNumber(activeInfluencer.followers_facebook)}</span>
                  <span className="text-muted-foreground">•</span>
                  <span className="text-[11px] font-semibold text-red-600">YT: {formatNumber(activeInfluencer.followers_youtube)}</span>
                  {activeInfluencer.followers_twitter ? (
                    <>
                      <span className="text-muted-foreground">•</span>
                      <span className="text-[11px] font-semibold text-sky-500">TW: {formatNumber(activeInfluencer.followers_twitter)}</span>
                    </>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 mt-3 pt-3 border-t border-border">
              <Button
                size="sm"
                variant="outline"
                onClick={() => handleOpenProfileInNewTab(activeInfluencer.id)}
                className="flex-1 text-xs h-8.5 gap-1.5"
              >
                <span>View Profile</span>
                <ExternalLink className="w-3 h-3 text-muted-foreground" />
              </Button>
              <Button
                size="sm"
                onClick={() => handleOpenSideProfileSection(activeInfluencer)}
                className="flex-1 text-xs h-8.5 bg-primary text-primary-foreground hover:bg-primary/90"
              >
                Profile &amp; Map Zone
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* Global CSS for Leaflet Tooltips & Pins */}
      <style>{`
        .influencer-map-tooltip {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
          white-space: normal !important;
          z-index: 900 !important;
        }
        .leaflet-tooltip-pane {
          z-index: 750 !important;
        }
        .influencer-map-tooltip::before {
          display: none !important;
        }
        .audience-circle-tooltip {
          background: transparent !important;
          border: none !important;
          box-shadow: none !important;
          padding: 0 !important;
        }
        .audience-circle-tooltip::before {
          display: none !important;
        }
        .leaflet-popup-content-wrapper {
          border-radius: 12px !important;
          padding: 0 !important;
          overflow: hidden !important;
        }
        .leaflet-popup-content {
          margin: 0 !important;
          line-height: normal !important;
        }
      `}</style>
    </div>
  );
}
