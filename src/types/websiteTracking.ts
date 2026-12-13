export type TrackingIntegrationType = 'javascript_sdk' | 'wordpress' | 'shopify' | 'api';

export type TrackingConnectionStatus =
  | 'not_connected'
  | 'pending_verification'
  | 'connected'
  | 'error'
  | 'disconnected';

export type TrackingInstallationStatus =
  | 'not_installed'
  | 'in_progress'
  | 'awaiting_verification'
  | 'verified';

export type TrackingEventKey =
  | 'page_view'
  | 'product_view'
  | 'add_to_cart'
  | 'initiate_checkout'
  | 'lead_submitted'
  | 'purchase'
  | 'custom_conversion';

export type TrackingCredentialType = 'api_key' | 'wp_connection_token' | 'webhook_secret';

export interface TrackingIntegrationDefinition {
  id: TrackingIntegrationType;
  name: string;
  shortDescription: string;
  targetAudience: string;
  installMethod: string;
  version: string;
  primaryActionLabel: string;
  estimatedSetupTime: string;
  capabilities: string[];
  prerequisites: string[];
  docsUrlPath: string;
}

export interface TrackingEventDefinition {
  key: TrackingEventKey;
  label: string;
  description: string;
  category: 'engagement' | 'ecommerce' | 'lead';
  recommended: boolean;
}

export interface WebsiteTrackingCredential {
  id: string;
  siteId: string;
  credentialType: TrackingCredentialType;
  label: string;
  keyPrefix: string;
  keyLast4: string;
  keyHash: string;
  status: 'active' | 'revoked';
  lastUsedAt?: string | null;
  createdAt: string;
  revokedAt?: string | null;
}

export interface WebsiteTrackingEvent {
  id: string;
  siteId: string;
  trackingId: string;
  eventId: string;
  eventName: string;
  integrationType: TrackingIntegrationType;
  sourceUrl?: string | null;
  campaignRef?: string | null;
  influencerRef?: string | null;
  eventValue?: number | null;
  currency: string;
  payload: Record<string, any>;
  isTest: boolean;
  verified: boolean;
  receivedAt: string;
}

export interface WebsiteTrackingSite {
  id: string;
  websiteName: string;
  websiteUrl: string;
  trackingId: string;
  selectedIntegration: TrackingIntegrationType;
  connectionStatus: TrackingConnectionStatus;
  installationStatus: TrackingInstallationStatus;
  pluginVersion: string | null;
  enabledEvents: TrackingEventKey[];
  attributionWindowDays: number;
  referralParam: string;
  shopifyDomain?: string | null;
  webhookUrl?: string | null;
  webhookEvents: TrackingEventKey[];
  lastEventAt?: string | null;
  lastSyncedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ConnectionTestResult {
  verified: boolean;
  status: 'verified' | 'awaiting_event' | 'unauthorized' | 'endpoint_unavailable' | 'shopify_pending';
  httpStatus?: number;
  checkedAt: string;
  message: string;
  diagnostics: string[];
  lastEventAt?: string | null;
  eventId?: string;
}

export const TRACKING_ENDPOINT_URL =
  'https://zdzgmhkbzfogkmusuiet.supabase.co/functions/v1/track-event';

export const TRACKING_STANDARD_EVENTS: TrackingEventDefinition[] = [
  {
    key: 'page_view',
    label: 'Page View',
    description: 'Tracks landing pages and influencer referral URL parameters (ik_ref / UTM).',
    category: 'engagement',
    recommended: true,
  },
  {
    key: 'product_view',
    label: 'Product / Offer View',
    description: 'Captures product detail or course landing page views from creator traffic.',
    category: 'ecommerce',
    recommended: true,
  },
  {
    key: 'add_to_cart',
    label: 'Add to Cart',
    description: 'Measures shopping intent when visitors add products to cart.',
    category: 'ecommerce',
    recommended: true,
  },
  {
    key: 'initiate_checkout',
    label: 'Initiate Checkout',
    description: 'Tracks when creator-referred visitors start the checkout process.',
    category: 'ecommerce',
    recommended: true,
  },
  {
    key: 'lead_submitted',
    label: 'Lead / Form Submission',
    description: 'Records demo bookings, enquiry forms, newsletter signups, and registrations.',
    category: 'lead',
    recommended: true,
  },
  {
    key: 'purchase',
    label: 'Purchase / Order Completed',
    description: 'Captures verified order revenue, order ID, currency, and creator attribution.',
    category: 'ecommerce',
    recommended: true,
  },
  {
    key: 'custom_conversion',
    label: 'Custom Conversion',
    description: 'Supports custom business milestones such as trial upgrades or course enrollments.',
    category: 'lead',
    recommended: false,
  },
];

/**
 * Extensible Integration Registry.
 * Add future platforms (e.g. Wix, Webflow, Magento, BigCommerce) by appending a new definition here.
 */
export const TRACKING_INTEGRATIONS: TrackingIntegrationDefinition[] = [
  {
    id: 'javascript_sdk',
    name: 'JavaScript SDK',
    shortDescription: 'Custom-developed websites, React/Next.js/Vue apps, and static landing pages.',
    targetAudience: 'Custom-developed websites',
    installMethod: 'Script Tag & SDK ZIP',
    version: 'v1.4.0',
    primaryActionLabel: 'Download SDK Package',
    estimatedSetupTime: '5 minutes',
    capabilities: [
      'Lightweight async browser SDK (<4 KB)',
      'Automatic referral parameter (ik_ref) & UTM capture',
      'Client-side conversion helpers (ikTrack)',
      'SPA route-change tracking support',
    ],
    prerequisites: [
      'Access to your website HTML <head> or tag manager',
      'Website domain configured in InfluencerKonnect',
    ],
    docsUrlPath: 'javascript-sdk',
  },
  {
    id: 'wordpress',
    name: 'WordPress Plugin',
    shortDescription: 'WordPress and WooCommerce websites with automatic store event hooks.',
    targetAudience: 'WordPress & WooCommerce websites',
    installMethod: 'Downloadable ZIP Plugin',
    version: 'v1.4.0',
    primaryActionLabel: 'Download WordPress Plugin (.zip)',
    estimatedSetupTime: '3 minutes',
    capabilities: [
      'One-click Upload Plugin (.zip) in WordPress Admin',
      'Auto-hooks WooCommerce product, cart, checkout & order events',
      'Secure Website Connection Token authentication',
      'No manual theme code edits required',
    ],
    prerequisites: [
      'WordPress 6.0+ (WooCommerce 7.0+ for e-commerce events)',
      'WordPress Administrator permissions to upload plugins',
    ],
    docsUrlPath: 'wordpress-plugin',
  },
  {
    id: 'shopify',
    name: 'Shopify App',
    shortDescription: 'Shopify stores using official OAuth authorization and Web Pixel tracking.',
    targetAudience: 'Shopify stores',
    installMethod: 'Official Shopify OAuth App',
    version: 'v1.2.0',
    primaryActionLabel: 'Install Shopify App',
    estimatedSetupTime: '3 minutes',
    capabilities: [
      'Official Shopify Customer Events / Web Pixel integration',
      'Checkout & Thank-You page order attribution without deprecated script tags',
      'Automatic order & discount code attribution sync',
      'Works on standard Shopify & Shopify Plus checkouts',
    ],
    prerequisites: [
      'Active Shopify store (*.myshopify.com)',
      'Store Owner or Staff permission to install apps & enable Web Pixels',
    ],
    docsUrlPath: 'shopify-app',
  },
  {
    id: 'api',
    name: 'API Integration',
    shortDescription: 'CRM platforms, course-selling platforms, mobile backends, and custom server stacks.',
    targetAudience: 'CRM, course platforms & custom backends',
    installMethod: 'REST API & Webhooks',
    version: 'API v1',
    primaryActionLabel: 'Generate API Credentials',
    estimatedSetupTime: '10 minutes',
    capabilities: [
      'Server-side conversion tracking immune to browser ad-blockers',
      'Idempotent event deduplication via event_id',
      'Bearer API key authentication (SHA-256 stored)',
      'Outbound webhooks with HMAC-SHA256 signature verification',
    ],
    prerequisites: [
      'Server-side environment (Node.js, Python, PHP, Go, or CRM webhook)',
      'HTTPS endpoint if subscribing to outbound webhooks',
    ],
    docsUrlPath: 'api-integration',
  },
];

export const getIntegrationDefinition = (
  id: TrackingIntegrationType
): TrackingIntegrationDefinition => {
  return (
    TRACKING_INTEGRATIONS.find((item) => item.id === id) || TRACKING_INTEGRATIONS[0]
  );
};
