import React, { useEffect, useMemo, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { formatINR, type MarketplaceBrand } from '@/types/marketplace';

interface BrandsInteractiveMapProps {
  brands: MarketplaceBrand[];
  selectedBrandId: string | null;
  onSelectBrand: (brand: MarketplaceBrand) => void;
  onOpenBrandProfile: (brand: MarketplaceBrand) => void;
}

const CITY_COORDS: Record<string, [number, number]> = {
  mumbai: [19.076, 72.8777],
  maharashtra: [19.7515, 75.7139],
  bengaluru: [12.9716, 77.5946],
  bangalore: [12.9716, 77.5946],
  karnataka: [15.3173, 75.7139],
  hyderabad: [17.385, 78.4867],
  telangana: [18.1124, 79.0193],
  delhi: [28.6139, 77.209],
  'new delhi': [28.6139, 77.209],
  gurugram: [28.4595, 77.0266],
  gurgaon: [28.4595, 77.0266],
  noida: [28.5355, 77.391],
  jaipur: [26.9124, 75.7873],
  rajasthan: [27.0238, 74.2179],
  pune: [18.5204, 73.8567],
  kochi: [9.9312, 76.2673],
  cochin: [9.9312, 76.2673],
  kerala: [10.8505, 76.2711],
  chennai: [13.0827, 80.2707],
  'tamil nadu': [11.1271, 78.6569],
  kolkata: [22.5726, 88.3639],
  ahmedabad: [23.0225, 72.5714],
  surat: [21.1702, 72.8311],
  goa: [15.2993, 74.124],
  chandigarh: [30.7333, 76.7794],
  indore: [22.7196, 75.8577],
  lucknow: [26.8467, 80.9462],
  india: [21.1458, 79.0882],
};

const resolveCoordinates = (brand: MarketplaceBrand, index: number): [number, number] => {
  const candidates = [
    brand.city?.toLowerCase().trim(),
    brand.state?.toLowerCase().trim(),
    ...(brand.location?.toLowerCase().split(',').map((p) => p.trim()) || []),
    brand.country?.toLowerCase().trim(),
  ].filter(Boolean) as string[];

  for (const key of candidates) {
    if (CITY_COORDS[key]) {
      const [lat, lng] = CITY_COORDS[key];
      // Tiny deterministic offset so multiple brands in the same city remain individually hoverable
      const angle = (index * 137.5 * Math.PI) / 180;
      const radius = index === 0 ? 0 : 0.035;
      return [lat + Math.cos(angle) * radius, lng + Math.sin(angle) * radius];
    }
    const partial = Object.keys(CITY_COORDS).find((k) => key.includes(k) || k.includes(key));
    if (partial) {
      const [lat, lng] = CITY_COORDS[partial];
      const angle = (index * 137.5 * Math.PI) / 180;
      const radius = index === 0 ? 0 : 0.035;
      return [lat + Math.cos(angle) * radius, lng + Math.sin(angle) * radius];
    }
  }

  // Fallback spread around central India
  const angle = (index * 72 * Math.PI) / 180;
  return [21.1458 + Math.cos(angle) * 2.2, 79.0882 + Math.sin(angle) * 2.2];
};

const escapeHtml = (str: string) =>
  str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const buildPinIcon = (brand: MarketplaceBrand, isSelected: boolean) => {
  const initials = escapeHtml(brand.company_name.slice(0, 2).toUpperCase());
  const avatarHtml = brand.logo_url
    ? `<img src="${escapeHtml(brand.logo_url)}" alt="${escapeHtml(brand.company_name)}" style="width:100%;height:100%;object-fit:cover;border-radius:9999px;" />`
    : `<span style="font-size:11px;font-weight:700;color:#4f46e5;">${initials}</span>`;

  const ringColor = isSelected ? '#4f46e5' : '#ef4444';
  const scale = isSelected ? 'transform:scale(1.15);' : '';

  return L.divIcon({
    className: 'brand-map-pin-wrapper',
    html: `
      <div style="position:relative;display:flex;flex-direction:column;align-items:center;${scale}transition:transform 0.15s ease;">
        <div style="width:40px;height:40px;border-radius:9999px;background:#ffffff;border:3px solid ${ringColor};box-shadow:0 4px 12px rgba(15,23,42,0.28);display:flex;align-items:center;justify-content:center;overflow:hidden;">
          ${avatarHtml}
        </div>
        <div style="width:0;height:0;border-left:7px solid transparent;border-right:7px solid transparent;border-top:10px solid ${ringColor};margin-top:-2px;"></div>
      </div>
    `,
    iconSize: [40, 48],
    iconAnchor: [20, 48],
    tooltipAnchor: [0, -44],
  });
};

const buildHoverTooltipHtml = (brand: MarketplaceBrand) => {
  const industry = escapeHtml((brand.industry || []).join(' • ') || 'Brand Partner');
  const location = escapeHtml(
    brand.location || [brand.city, brand.state, brand.country].filter(Boolean).join(', ') || 'India'
  );
  const desc = escapeHtml((brand.description || '').slice(0, 110) + ((brand.description || '').length > 110 ? '…' : ''));
  const verifiedBadge =
    brand.verification_status === 'verified'
      ? `<span style="display:inline-flex;align-items:center;padding:1px 6px;border-radius:9999px;background:#ecfdf5;color:#047857;font-size:10px;font-weight:600;border:1px solid #a7f3d0;">Verified</span>`
      : '';
  const activeBadge =
    (brand.active_campaigns_count || 0) > 0
      ? `<span style="display:inline-flex;align-items:center;padding:2px 7px;border-radius:6px;background:#eef2ff;color:#4338ca;font-size:10px;font-weight:600;">${brand.active_campaigns_count} Active Campaign${
          brand.active_campaigns_count === 1 ? '' : 's'
        }</span>`
      : '';
  const budgetText =
    brand.disclose_avg_budget && (brand.avg_campaign_budget_min || brand.avg_campaign_budget_max)
      ? `<span style="font-size:10px;color:#475569;font-weight:600;">Avg: ${escapeHtml(
          formatINR(brand.avg_campaign_budget_min || 0)
        )} – ${escapeHtml(formatINR(brand.avg_campaign_budget_max || 0))}</span>`
      : `<span style="font-size:10px;color:#64748b;">${brand.follower_count} Followers</span>`;

  const logoHtml = brand.logo_url
    ? `<img src="${escapeHtml(brand.logo_url)}" alt="" style="width:42px;height:42px;border-radius:10px;object-fit:cover;border:1px solid #e2e8f0;flex-shrink:0;" />`
    : `<div style="width:42px;height:42px;border-radius:10px;background:#eef2ff;color:#4f46e5;font-weight:700;display:flex;align-items:center;justify-content:center;flex-shrink:0;">${escapeHtml(
        brand.company_name.slice(0, 2).toUpperCase()
      )}</div>`;

  return `
    <div style="width:270px;font-family:Inter,system-ui,sans-serif;padding:2px;">
      <div style="display:flex;gap:10px;align-items:center;margin-bottom:8px;">
        ${logoHtml}
        <div style="min-width:0;flex:1;">
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <span style="font-size:13px;font-weight:700;color:#0f172a;line-height:1.2;">${escapeHtml(
              brand.company_name
            )}</span>
            ${verifiedBadge}
          </div>
          <div style="font-size:11px;color:#64748b;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${industry}</div>
        </div>
      </div>
      <div style="font-size:11px;color:#334155;display:flex;align-items:center;gap:4px;margin-bottom:6px;">
        <span style="color:#4f46e5;">📍</span>
        <span>${location}</span>
      </div>
      ${desc ? `<p style="font-size:11px;color:#475569;line-height:1.4;margin:0 0 8px 0;white-space:normal;">${desc}</p>` : ''}
      <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;padding-top:6px;border-top:1px solid #e2e8f0;">
        ${activeBadge || `<span style="font-size:10px;color:#64748b;">Brand Partner</span>`}
        ${budgetText}
      </div>
      <div style="font-size:10px;color:#4f46e5;font-weight:600;margin-top:6px;">Click pin to view full profile →</div>
    </div>
  `;
};

const BrandsInteractiveMap: React.FC<BrandsInteractiveMapProps> = ({
  brands,
  selectedBrandId,
  onSelectBrand,
  onOpenBrandProfile,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const markerByIdRef = useRef<Map<string, L.Marker>>(new Map());

  const brandCoords = useMemo(() => {
    const cityCounts: Record<string, number> = {};
    return brands.map((brand) => {
      const cityKey = (brand.city || brand.location || 'india').toLowerCase().trim();
      const idx = cityCounts[cityKey] || 0;
      cityCounts[cityKey] = idx + 1;
      return {
        brand,
        coords: resolveCoordinates(brand, idx),
      };
    });
  }, [brands]);

  // Initialize Leaflet map with Google Maps tiles
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: [21.1458, 79.0882],
      zoom: 5,
      zoomControl: true,
    });

    // Google Maps roadmap tiles for authentic Google Maps look with custom interactive hover pins
    L.tileLayer('https://{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
      maxZoom: 20,
      subdomains: ['mt0', 'mt1', 'mt2', 'mt3'],
      attribution: '&copy; Google Maps',
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
      markersLayerRef.current = null;
      markerByIdRef.current.clear();
    };
  }, []);

  // Render all brand pins with hover detail cards
  useEffect(() => {
    const map = mapRef.current;
    const layer = markersLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    markerByIdRef.current.clear();

    const boundsPoints: L.LatLngExpression[] = [];

    brandCoords.forEach(({ brand, coords }) => {
      const isSelected = brand.id === selectedBrandId;
      const marker = L.marker(coords, {
        icon: buildPinIcon(brand, isSelected),
        zIndexOffset: isSelected ? 500 : 0,
      });

      marker.bindTooltip(buildHoverTooltipHtml(brand), {
        direction: 'top',
        sticky: false,
        opacity: 1,
        className: 'brand-hover-tooltip',
      });

      marker.on('mouseover', () => {
        marker.openTooltip();
      });

      marker.on('mouseout', () => {
        marker.closeTooltip();
      });

      marker.on('click', () => {
        onSelectBrand(brand);
        onOpenBrandProfile(brand);
      });

      marker.addTo(layer);
      markerByIdRef.current.set(brand.id, marker);
      boundsPoints.push(coords);
    });

    if (boundsPoints.length > 1) {
      map.fitBounds(L.latLngBounds(boundsPoints), { padding: [55, 55], maxZoom: 7 });
    } else if (boundsPoints.length === 1) {
      map.setView(boundsPoints[0], 11);
    }
  }, [brandCoords, selectedBrandId, onSelectBrand, onOpenBrandProfile]);

  // Fly to selected brand when user clicks a brand in the left sidebar while in Map View
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedBrandId) return;
    const entry = brandCoords.find((b) => b.brand.id === selectedBrandId);
    const marker = markerByIdRef.current.get(selectedBrandId);
    if (entry && marker) {
      map.flyTo(entry.coords, Math.max(map.getZoom(), 9), { duration: 0.65 });
      marker.openTooltip();
    }
  }, [selectedBrandId, brandCoords]);

  return (
    <div className="relative w-full h-full min-h-[500px] rounded-xl overflow-hidden border border-border bg-card">
      <style>{`
        .brand-hover-tooltip {
          background: #ffffff !important;
          border: 1px solid #e2e8f0 !important;
          border-radius: 12px !important;
          box-shadow: 0 12px 28px rgba(15, 23, 42, 0.18) !important;
          padding: 10px 12px !important;
        }
        .brand-hover-tooltip::before {
          border-top-color: #ffffff !important;
        }
        .brand-map-pin-wrapper {
          background: transparent !important;
          border: none !important;
        }
      `}</style>
      <div ref={containerRef} className="w-full h-full min-h-[500px] z-0" />
    </div>
  );
};

export default BrandsInteractiveMap;
