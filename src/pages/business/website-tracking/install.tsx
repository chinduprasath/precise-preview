import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { format } from 'date-fns';
import Sidebar from '@/components/layout/Sidebar';
import Header from '@/components/layout/Header';
import MobileBottomNav from '@/components/layout/MobileBottomNav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Download,
  ExternalLink,
  KeyRound,
  Loader2,
  RefreshCw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Webhook,
  Zap,
} from 'lucide-react';
import {
  ConnectionTestResult,
  getIntegrationDefinition,
  TRACKING_ENDPOINT_URL,
  TRACKING_STANDARD_EVENTS,
  TrackingEventKey,
  TrackingIntegrationType,
  WebsiteTrackingCredential,
  WebsiteTrackingSite,
} from '@/types/websiteTracking';
import {
  generateSiteCredential,
  listSiteCredentials,
  listTrackingSites,
  revokeSiteCredential,
  testWebsiteConnection,
  updateTrackingSite,
} from '@/services/websiteTrackingService';
import {
  downloadJavaScriptSdkPackage,
  downloadWordPressPluginPackage,
  getApiCodeExamples,
  getJsSdkConversionSnippets,
  getJsSdkScriptSnippet,
  getShopifyInstallUrl,
  getShopifyWebPixelSnippet,
  getWebhookVerificationSnippet,
} from '@/services/websiteTrackingPackages';
import {
  DownloadPluginDropdown,
  IntegrationIcon,
  getIntegrationIconBg,
} from '@/components/tracking/DownloadPluginDropdown';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

const VALID_INTEGRATIONS: TrackingIntegrationType[] = [
  'javascript_sdk',
  'wordpress',
  'shopify',
  'api',
];

const INSTALLATION_STEPS_BY_PLATFORM: Record<
  TrackingIntegrationType,
  Array<{ title: string; detail: string }>
> = {
  javascript_sdk: [
    {
      title: 'Copy the tracking snippet or download the SDK ZIP package',
      detail:
        'Paste the inline <script> tag inside your website <head>, or host ik-tracker.js from the downloaded SDK ZIP on your CDN.',
    },
    {
      title: 'Confirm your Website Tracking ID is active',
      detail:
        'Verify your tracking ID matches the snippet config and that your attribution parameter (ik_ref) is preserved across redirects.',
    },
    {
      title: 'Trigger conversion events on key actions',
      detail:
        'Call window.ikTrack("purchase", { order_id, value, currency }) on order confirmation pages and window.ikTrack("lead_submitted", ...) on form success.',
    },
    {
      title: 'Verify live event delivery',
      detail:
        'Open your website in a browser tab so page_view fires, then run Test Connection below to verify reception.',
    },
  ],
  wordpress: [
    {
      title: 'Download the WordPress Plugin ZIP archive',
      detail:
        'Download influencerkonnect-tracking-v1.4.0.zip using the download button above. Do not unzip it before uploading.',
    },
    {
      title: 'Upload & activate in WordPress Admin',
      detail:
        'Go to WordPress Admin → Plugins → Add New → Upload Plugin, select the ZIP file, click Install Now, and Activate Plugin.',
    },
    {
      title: 'Connect using your Tracking ID & Connection Token',
      detail:
        'Navigate to Settings → InfluencerKonnect inside WordPress, confirm your Tracking ID, paste your generated Website Connection Token, and save.',
    },
    {
      title: 'Verify WooCommerce & page events',
      detail:
        'Visit your storefront homepage or a product page, then click Test Connection below to confirm live verified events.',
    },
  ],
  shopify: [
    {
      title: 'Enter your Shopify store domain (*.myshopify.com)',
      detail:
        'Save your Shopify store domain below so InfluencerKonnect can open the official Shopify authorization / Customer Events flow.',
    },
    {
      title: 'Authorize the InfluencerKonnect Shopify App',
      detail:
        'Click Install Shopify App and grant the required read_orders, write_pixels, and read_customer_events permissions in Shopify Admin.',
    },
    {
      title: 'Enable the App Web Pixel in Customer Events',
      detail:
        'In Shopify Admin → Settings → Customer Events, enable the InfluencerKonnect Web Pixel (or add the Custom Pixel code below) so checkout_completed events stream cleanly.',
    },
    {
      title: 'Verify storefront & checkout tracking',
      detail:
        'Load your Shopify storefront or run a test order, then click Test Connection below to confirm verified events.',
    },
  ],
  api: [
    {
      title: 'Generate a secure Server-Side API Key',
      detail:
        'Create an ik_live_... credential above and store it in your backend environment variables (never expose it in client-side browser code).',
    },
    {
      title: 'Send conversion events to the common POST endpoint',
      detail:
        'POST JSON payloads with Authorization: Bearer <API_KEY>, X-IK-Tracking-Id, and a unique idempotent event_id whenever a lead, enrollment, or order occurs.',
    },
    {
      title: 'Configure outbound webhooks (optional)',
      detail:
        'Register your HTTPS webhook endpoint and verify X-IK-Signature using your HMAC-SHA256 webhook signing secret.',
    },
    {
      title: 'Send an authenticated Test Connection ping',
      detail:
        'Click Test Connection below to send a real authenticated test_ping event and confirm end-to-end verification.',
    },
  ],
};

export default function WebsiteTrackingInstallWizardPage() {
  const { integrationType } = useParams<{ integrationType: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const resolvedIntegration: TrackingIntegrationType = VALID_INTEGRATIONS.includes(
    integrationType as TrackingIntegrationType
  )
    ? (integrationType as TrackingIntegrationType)
    : 'javascript_sdk';

  const integrationDef = getIntegrationDefinition(resolvedIntegration);
  const siteIdParam = searchParams.get('siteId') || '';

  const [site, setSite] = useState<WebsiteTrackingSite | null>(null);
  const [credentials, setCredentials] = useState<WebsiteTrackingCredential[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Configuration form state
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [attributionWindow, setAttributionWindow] = useState('30');
  const [referralParam, setReferralParam] = useState('ik_ref');
  const [shopifyDomain, setShopifyDomain] = useState('');
  const [webhookUrl, setWebhookUrl] = useState('');
  const [savingConfig, setSavingConfig] = useState(false);

  // One-time revealed credentials (never persisted in plaintext)
  const [freshApiKey, setFreshApiKey] = useState<string | null>(null);
  const [freshWpToken, setFreshWpToken] = useState<string | null>(null);
  const [freshWebhookSecret, setFreshWebhookSecret] = useState<string | null>(null);
  const [generatingCred, setGeneratingCred] = useState<string | null>(null);

  // Live API ping key input (optional override if user generated key earlier)
  const [apiKeyForTest, setApiKeyForTest] = useState('');

  // Test Connection state
  const [isTesting, setIsTesting] = useState(false);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [downloadedFile, setDownloadedFile] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const allSites = await listTrackingSites();
        const found =
          (siteIdParam && allSites.find((s) => s.id === siteIdParam)) || allSites[0] || null;
        if (found) {
          let activeSite = found;
          if (found.selectedIntegration !== resolvedIntegration) {
            const updated = await updateTrackingSite(found.id, {
              selectedIntegration: resolvedIntegration,
              installationStatus:
                found.installationStatus === 'not_installed' ? 'in_progress' : found.installationStatus,
            });
            if (updated) activeSite = updated;
          }
          setSite(activeSite);
          setWebsiteUrl(activeSite.websiteUrl);
          setAttributionWindow(String(activeSite.attributionWindowDays || 30));
          setReferralParam(activeSite.referralParam || 'ik_ref');
          setShopifyDomain(activeSite.shopifyDomain || '');
          setWebhookUrl(activeSite.webhookUrl || '');
          const creds = await listSiteCredentials(activeSite.id);
          setCredentials(creds);
        }
      } finally {
        setIsLoading(false);
      }
    };
    setTestResult(null);
    setDownloadedFile(null);
    load();
  }, [resolvedIntegration, siteIdParam]);

  const copyText = (text: string, id: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 1800);
    toast({ title: `${label} Copied`, description: 'Copied to your clipboard.' });
  };

  const handleDownloadJsSdk = async () => {
    if (!site) return;
    const file = downloadJavaScriptSdkPackage(site);
    setDownloadedFile(file);
    const updated = await updateTrackingSite(site.id, {
      selectedIntegration: 'javascript_sdk',
      installationStatus:
        site.installationStatus === 'verified' ? 'verified' : 'awaiting_verification',
      connectionStatus:
        site.connectionStatus === 'connected' ? 'connected' : 'pending_verification',
    });
    if (updated) setSite(updated);
    toast({
      title: 'JavaScript SDK Downloaded',
      description: `${file} saved with your pre-configured Tracking ID (${site.trackingId}).`,
    });
  };

  const handleDownloadWpZip = async () => {
    if (!site) return;
    const file = downloadWordPressPluginPackage(site);
    setDownloadedFile(file);
    const updated = await updateTrackingSite(site.id, {
      selectedIntegration: 'wordpress',
      installationStatus:
        site.installationStatus === 'verified' ? 'verified' : 'awaiting_verification',
      connectionStatus:
        site.connectionStatus === 'connected' ? 'connected' : 'pending_verification',
    });
    if (updated) setSite(updated);
    toast({
      title: 'WordPress Plugin ZIP Downloaded',
      description: `Upload ${file} via WordPress Admin → Plugins → Add New → Upload Plugin.`,
    });
  };

  const handleShopifyInstall = async () => {
    if (!site) return;
    const cleanDomain = shopifyDomain
      .trim()
      .replace(/^https?:\/\//i, '')
      .replace(/\/.*$/, '');
    if (!cleanDomain || !cleanDomain.includes('.myshopify.com')) {
      toast({
        title: 'Valid Shopify Store Domain Required',
        description: 'Enter your store domain ending in .myshopify.com (e.g., mybrand.myshopify.com).',
        variant: 'destructive',
      });
      return;
    }

    const updated = await updateTrackingSite(site.id, {
      selectedIntegration: 'shopify',
      shopifyDomain: cleanDomain,
      installationStatus:
        site.installationStatus === 'verified' ? 'verified' : 'awaiting_verification',
      connectionStatus:
        site.connectionStatus === 'connected' ? 'connected' : 'pending_verification',
    });
    if (updated) setSite(updated);

    const installUrl = getShopifyInstallUrl(cleanDomain, updated || site);
    window.open(installUrl, '_blank', 'noopener,noreferrer');
    toast({
      title: 'Opened Shopify Authorization Flow',
      description:
        'Complete authorization and enable the Web Pixel in Shopify Admin, then return here to run Test Connection.',
    });
  };

  const handleGenerateCredential = async (
    type: 'api_key' | 'wp_connection_token' | 'webhook_secret',
    label: string
  ) => {
    if (!site) return;
    setGeneratingCred(type);
    try {
      const { credential, rawSecret } = await generateSiteCredential(site.id, type, label);
      setCredentials((prev) => [credential, ...prev]);
      if (type === 'api_key') {
        setFreshApiKey(rawSecret);
        setApiKeyForTest(rawSecret);
      } else if (type === 'wp_connection_token') {
        setFreshWpToken(rawSecret);
      } else {
        setFreshWebhookSecret(rawSecret);
      }
      toast({
        title: `${label} Generated`,
        description: 'Copy and store this credential securely — it is shown only once.',
      });
    } finally {
      setGeneratingCred(null);
    }
  };

  const handleRevokeCredential = async (credId: string) => {
    await revokeSiteCredential(credId);
    setCredentials((prev) =>
      prev.map((c) => (c.id === credId ? { ...c, status: 'revoked', revokedAt: new Date().toISOString() } : c))
    );
    toast({
      title: 'Credential Revoked',
      description: 'This key can no longer authenticate tracking requests.',
    });
  };

  const handleToggleEvent = async (eventKey: TrackingEventKey, enabled: boolean) => {
    if (!site) return;
    const nextEvents = enabled
      ? Array.from(new Set([...site.enabledEvents, eventKey]))
      : site.enabledEvents.filter((k) => k !== eventKey);
    const updated = await updateTrackingSite(site.id, { enabledEvents: nextEvents });
    if (updated) setSite(updated);
  };

  const handleSaveConfig = async () => {
    if (!site) return;
    setSavingConfig(true);
    try {
      const updated = await updateTrackingSite(site.id, {
        websiteUrl: websiteUrl.trim().startsWith('http')
          ? websiteUrl.trim()
          : `https://${websiteUrl.trim()}`,
        attributionWindowDays: Number(attributionWindow) || 30,
        referralParam: referralParam.trim() || 'ik_ref',
        shopifyDomain: shopifyDomain.trim() || null,
        webhookUrl: webhookUrl.trim() || null,
      });
      if (updated) setSite(updated);
      toast({
        title: 'Configuration Saved',
        description: 'Tracking settings and attribution options have been updated.',
      });
    } finally {
      setSavingConfig(false);
    }
  };

  const handleTestConnection = async () => {
    if (!site) return;
    setIsTesting(true);
    try {
      const result = await testWebsiteConnection(site, {
        integrationType: resolvedIntegration,
        apiKeyForLivePing: resolvedIntegration === 'api' ? apiKeyForTest || freshApiKey || undefined : undefined,
      });
      setTestResult(result);
      const refreshedSites = await listTrackingSites();
      const updated = refreshedSites.find((s) => s.id === site.id);
      if (updated) setSite(updated);
      toast({
        title: result.verified ? 'Installation Verified' : 'Not Verified Yet',
        description: result.message,
        variant: result.verified ? 'default' : 'destructive',
      });
    } finally {
      setIsTesting(false);
    }
  };

  const jsSnippet = useMemo(() => (site ? getJsSdkScriptSnippet(site) : ''), [site]);
  const jsConversions = useMemo(() => (site ? getJsSdkConversionSnippets(site) : null), [site]);
  const shopifyPixelCode = useMemo(() => (site ? getShopifyWebPixelSnippet(site) : ''), [site]);
  const apiExamples = useMemo(
    () => (site ? getApiCodeExamples(site, freshApiKey || 'ik_live_YOUR_API_KEY') : null),
    [site, freshApiKey]
  );

  const activeApiKeys = credentials.filter((c) => c.credentialType === 'api_key');
  const activeWpTokens = credentials.filter((c) => c.credentialType === 'wp_connection_token');
  const activeWebhookSecrets = credentials.filter((c) => c.credentialType === 'webhook_secret');

  if (isLoading || !site) {
    return (
      <div className="flex h-screen bg-background">
        <Sidebar />
        <div className="flex-1 flex flex-col">
          <Header />
          <main className="flex-1 flex items-center justify-center p-8">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" />
              Loading installation wizard...
            </div>
          </main>
        </div>
      </div>
    );
  }

  const steps = INSTALLATION_STEPS_BY_PLATFORM[resolvedIntegration];

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 pb-24 md:pb-10">
          <div className="max-w-5xl mx-auto space-y-6">
            {/* Top Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => navigate('/business/website-tracking')}
                  className="h-9 w-9 shrink-0"
                  aria-label="Back to Website Tracking"
                >
                  <ArrowLeft className="w-4 h-4" />
                </Button>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                      {integrationDef.name} Installation Wizard
                    </h1>
                    <Badge variant="secondary" className="text-xs">
                      {integrationDef.version}
                    </Badge>
                  </div>
                  <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                    Website: <strong className="text-foreground">{site.websiteName}</strong> ({site.websiteUrl})
                  </p>
                </div>
              </div>

              <DownloadPluginDropdown
                buttonLabel="Switch Integration"
                selectedIntegration={resolvedIntegration}
                onSelectIntegration={(nextType) =>
                  navigate(`/business/website-tracking/install/${nextType}?siteId=${site.id}`)
                }
              />
            </div>

            {/* 1. INTEGRATION OVERVIEW */}
            <Card className="border-border/80 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/60">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        'w-10 h-10 rounded-xl border flex items-center justify-center shrink-0',
                        getIntegrationIconBg(resolvedIntegration)
                      )}
                    >
                      <IntegrationIcon type={resolvedIntegration} className="w-5 h-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base font-bold">
                        1. Integration Overview
                      </CardTitle>
                      <CardDescription className="text-xs">
                        {integrationDef.shortDescription}
                      </CardDescription>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 bg-muted/40 border border-border/70 rounded-lg px-3 py-1.5 w-fit">
                    <span className="text-[11px] text-muted-foreground">Tracking ID:</span>
                    <code className="font-mono text-xs font-bold text-foreground">
                      {site.trackingId}
                    </code>
                    <button
                      type="button"
                      onClick={() => copyText(site.trackingId, 'tracking-id', 'Tracking ID')}
                      className="text-muted-foreground hover:text-foreground"
                      title="Copy Tracking ID"
                    >
                      {copiedKey === 'tracking-id' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="space-y-2">
                  <div className="font-semibold text-foreground">What You Get</div>
                  <ul className="space-y-1.5 text-muted-foreground">
                    {integrationDef.capabilities.map((cap, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 mt-0.5 shrink-0" />
                        <span>{cap}</span>
                      </li>
                    ))}
                  </ul>
                </div>
                <div className="space-y-2">
                  <div className="font-semibold text-foreground">Prerequisites &amp; Details</div>
                  <ul className="space-y-1.5 text-muted-foreground">
                    {integrationDef.prerequisites.map((req, idx) => (
                      <li key={idx} className="flex items-start gap-2">
                        <Clock className="w-3.5 h-3.5 text-primary mt-0.5 shrink-0" />
                        <span>{req}</span>
                      </li>
                    ))}
                  </ul>
                  <div className="pt-1 flex flex-wrap gap-2">
                    <Badge variant="outline" className="text-[11px]">
                      Method: {integrationDef.installMethod}
                    </Badge>
                    <Badge variant="outline" className="text-[11px]">
                      Est. setup: {integrationDef.estimatedSetupTime}
                    </Badge>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* 2. PLATFORM-SPECIFIC DOWNLOAD / INSTALL / COPY CODE ACTION */}
            <Card className="border-primary/30 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/60 bg-primary/[0.02]">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Zap className="w-4 h-4 text-primary" />
                  2.{' '}
                  {resolvedIntegration === 'javascript_sdk' && 'Download SDK Package or Copy Tracking Script'}
                  {resolvedIntegration === 'wordpress' && 'Download WordPress Plugin (.zip) & Connection Token'}
                  {resolvedIntegration === 'shopify' && 'Install Shopify App & Enable Web Pixel'}
                  {resolvedIntegration === 'api' && 'Generate Secure API Credentials & Integration Snippets'}
                </CardTitle>
                <CardDescription className="text-xs">
                  {resolvedIntegration === 'javascript_sdk' &&
                    'Download the pre-configured SDK bundle or paste the lightweight script directly inside your site <head>.'}
                  {resolvedIntegration === 'wordpress' &&
                    'Download the genuine WordPress/WooCommerce plugin ZIP and generate a secure connection token.'}
                  {resolvedIntegration === 'shopify' &&
                    'Connect your Shopify store via official authorization and activate the Customer Events Web Pixel.'}
                  {resolvedIntegration === 'api' &&
                    'Create Bearer API credentials and integrate server-side conversion events and webhooks.'}
                </CardDescription>
              </CardHeader>

              <CardContent className="p-5 space-y-5">
                {/* === CONDITIONAL UI: JAVASCRIPT SDK === */}
                {resolvedIntegration === 'javascript_sdk' && (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-border bg-muted/20">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          InfluencerKonnect JS SDK Package ({integrationDef.version})
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Includes <code className="font-mono">ik-tracker.js</code> (pre-wired with {site.trackingId}), <code className="font-mono">example.html</code>, and <code className="font-mono">README.md</code>.
                        </p>
                        {downloadedFile && (
                          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Downloaded: {downloadedFile}
                          </p>
                        )}
                      </div>
                      <Button onClick={handleDownloadJsSdk} className="gap-2 shrink-0">
                        <Download className="w-4 h-4" />
                        Download SDK (.zip)
                      </Button>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">
                          Tracking Script Snippet (Paste inside &lt;head&gt;)
                        </Label>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs gap-1.5"
                          onClick={() => copyText(jsSnippet, 'js-script', 'Tracking Script')}
                        >
                          {copiedKey === 'js-script' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Copy Script
                        </Button>
                      </div>
                      <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 text-[11px] leading-relaxed overflow-x-auto max-h-72">
                        {jsSnippet}
                      </pre>
                    </div>

                    {jsConversions && (
                      <div className="space-y-2">
                        <Label className="text-xs font-semibold">
                          Conversion Event Snippets
                        </Label>
                        <Tabs defaultValue="purchase" className="w-full">
                          <TabsList className="grid w-full grid-cols-3 max-w-md">
                            <TabsTrigger value="purchase" className="text-xs">Purchase</TabsTrigger>
                            <TabsTrigger value="lead" className="text-xs">Lead Form</TabsTrigger>
                            <TabsTrigger value="cart" className="text-xs">Add to Cart</TabsTrigger>
                          </TabsList>
                          {([
                            { id: 'purchase', code: jsConversions.purchase },
                            { id: 'lead', code: jsConversions.lead },
                            { id: 'cart', code: jsConversions.addToCart },
                          ] as const).map((tab) => (
                            <TabsContent key={tab.id} value={tab.id} className="mt-2 relative">
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-7 text-[11px] gap-1 absolute top-2 right-2"
                                onClick={() => copyText(tab.code, `conv-${tab.id}`, 'Event Snippet')}
                              >
                                {copiedKey === `conv-${tab.id}` ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                Copy
                              </Button>
                              <pre className="p-3.5 pr-20 rounded-xl bg-slate-950 text-slate-100 text-[11px] overflow-x-auto">
                                {tab.code}
                              </pre>
                            </TabsContent>
                          ))}
                        </Tabs>
                      </div>
                    )}
                  </>
                )}

                {/* === CONDITIONAL UI: WORDPRESS / WOOCOMMERCE === */}
                {resolvedIntegration === 'wordpress' && (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-border bg-muted/20">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          InfluencerKonnect WordPress &amp; WooCommerce Plugin ({integrationDef.version})
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Installable <code className="font-mono">.zip</code> containing PHP plugin, Settings UI, and automatic WooCommerce product, checkout &amp; thank-you conversion hooks.
                        </p>
                        {downloadedFile && (
                          <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-1 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Downloaded: {downloadedFile}
                          </p>
                        )}
                      </div>
                      <Button onClick={handleDownloadWpZip} className="gap-2 shrink-0">
                        <Download className="w-4 h-4" />
                        Download Plugin (.zip)
                      </Button>
                    </div>

                    {/* Secure Website Connection Token */}
                    <div className="p-4 rounded-xl border border-border space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                            <KeyRound className="w-4 h-4 text-primary" />
                            Secure Website Connection Token
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Paste this token into <strong>WordPress Admin → Settings → InfluencerKonnect</strong> to pair your website securely.
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={generatingCred === 'wp_connection_token'}
                          onClick={() =>
                            handleGenerateCredential('wp_connection_token', 'WordPress Plugin Token')
                          }
                          className="gap-1.5 shrink-0"
                        >
                          {generatingCred === 'wp_connection_token' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <KeyRound className="w-3.5 h-3.5" />
                          )}
                          {activeWpTokens.some((c) => c.status === 'active')
                            ? 'Rotate Connection Token'
                            : 'Generate Connection Token'}
                        </Button>
                      </div>

                      {freshWpToken && (
                        <div className="p-3 rounded-lg border border-amber-300 bg-amber-50/70 dark:bg-amber-950/25 space-y-1.5">
                          <div className="text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                            <ShieldAlert className="w-4 h-4 shrink-0" />
                            Copy this token now — it will not be displayed again
                          </div>
                          <div className="flex items-center gap-2">
                            <code className="flex-1 p-2 rounded bg-background border font-mono text-xs break-all">
                              {freshWpToken}
                            </code>
                            <Button
                              size="sm"
                              onClick={() => copyText(freshWpToken, 'wp-token', 'Connection Token')}
                            >
                              {copiedKey === 'wp-token' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            </Button>
                          </div>
                        </div>
                      )}

                      {activeWpTokens.length > 0 && (
                        <div className="space-y-1.5">
                          {activeWpTokens.map((cred) => (
                            <div
                              key={cred.id}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/30 border text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <code className="font-mono text-foreground">
                                  {cred.keyPrefix}••••••••{cred.keyLast4}
                                </code>
                                <Badge
                                  variant="outline"
                                  className={
                                    cred.status === 'active'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]'
                                      : 'bg-slate-100 text-slate-500 text-[10px]'
                                  }
                                >
                                  {cred.status}
                                </Badge>
                              </div>
                              {cred.status === 'active' && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 text-xs text-rose-600 hover:text-rose-700"
                                  onClick={() => handleRevokeCredential(cred.id)}
                                >
                                  <Trash2 className="w-3 h-3 mr-1" /> Revoke
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </>
                )}

                {/* === CONDITIONAL UI: SHOPIFY === */}
                {resolvedIntegration === 'shopify' && (
                  <>
                    <div className="p-4 rounded-xl border border-border bg-muted/20 space-y-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">
                          Official Shopify App Authorization
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Enter your Shopify store domain to launch Shopify Admin authorization and configure the App Web Pixel.
                        </p>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2.5">
                        <Input
                          placeholder="your-store.myshopify.com"
                          value={shopifyDomain}
                          onChange={(e) => setShopifyDomain(e.target.value)}
                          className="flex-1 bg-background"
                        />
                        <Button onClick={handleShopifyInstall} className="gap-2 shrink-0 bg-emerald-600 hover:bg-emerald-700 text-white">
                          <ExternalLink className="w-4 h-4" />
                          Install Shopify App
                        </Button>
                      </div>
                      <p className="text-[11px] text-muted-foreground">
                        Required Shopify scopes: <code className="font-mono">read_orders</code>,{' '}
                        <code className="font-mono">write_pixels</code>,{' '}
                        <code className="font-mono">read_customer_events</code>. Status stays pending until verified events are received.
                      </p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label className="text-xs font-semibold">
                          Shopify Customer Events / Web Pixel Script (Optional Manual Custom Pixel)
                        </Label>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs gap-1.5"
                          onClick={() => copyText(shopifyPixelCode, 'shopify-pixel', 'Web Pixel Code')}
                        >
                          {copiedKey === 'shopify-pixel' ? (
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Copy Pixel Code
                        </Button>
                      </div>
                      <pre className="p-3.5 rounded-xl bg-slate-950 text-slate-100 text-[11px] leading-relaxed overflow-x-auto max-h-72">
                        {shopifyPixelCode}
                      </pre>
                    </div>
                  </>
                )}

                {/* === CONDITIONAL UI: API INTEGRATION === */}
                {resolvedIntegration === 'api' && (
                  <>
                    {/* API Key Management */}
                    <div className="p-4 rounded-xl border border-border space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                            <KeyRound className="w-4 h-4 text-primary" />
                            Server-Side API Credentials
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Authenticate requests with <code className="font-mono">Authorization: Bearer &lt;API_KEY&gt;</code> and <code className="font-mono">X-IK-Tracking-Id: {site.trackingId}</code>.
                          </p>
                        </div>
                        <Button
                          size="sm"
                          disabled={generatingCred === 'api_key'}
                          onClick={() => handleGenerateCredential('api_key', 'Server-Side API Key')}
                          className="gap-1.5 shrink-0"
                        >
                          {generatingCred === 'api_key' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <KeyRound className="w-3.5 h-3.5" />
                          )}
                          Generate API Key
                        </Button>
                      </div>

                      {freshApiKey && (
                        <div className="p-3 rounded-lg border border-amber-300 bg-amber-50/70 dark:bg-amber-950/25 space-y-1.5">
                          <div className="text-xs font-semibold text-amber-900 dark:text-amber-200 flex items-center gap-1.5">
                            <ShieldAlert className="w-4 h-4 shrink-0" />
                            Save your API Key securely — shown once only (stored as SHA-256 hash)
                          </div>
                          <div className="flex items-center gap-2">
                            <code className="flex-1 p-2 rounded bg-background border font-mono text-xs break-all">
                              {freshApiKey}
                            </code>
                            <Button
                              size="sm"
                              onClick={() => copyText(freshApiKey, 'api-key', 'API Key')}
                            >
                              {copiedKey === 'api-key' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                            </Button>
                          </div>
                        </div>
                      )}

                      {activeApiKeys.length > 0 && (
                        <div className="space-y-1.5">
                          {activeApiKeys.map((cred) => (
                            <div
                              key={cred.id}
                              className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-muted/30 border text-xs"
                            >
                              <div className="flex items-center gap-2 flex-wrap">
                                <code className="font-mono text-foreground">
                                  {cred.keyPrefix}••••••••{cred.keyLast4}
                                </code>
                                <Badge
                                  variant="outline"
                                  className={
                                    cred.status === 'active'
                                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]'
                                      : 'bg-slate-100 text-slate-500 text-[10px]'
                                  }
                                >
                                  {cred.status}
                                </Badge>
                                <span className="text-[11px] text-muted-foreground">
                                  Created {format(new Date(cred.createdAt), 'MMM dd, yyyy')}
                                </span>
                              </div>
                              {cred.status === 'active' && (
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  className="h-7 text-xs text-rose-600 hover:text-rose-700"
                                  onClick={() => handleRevokeCredential(cred.id)}
                                >
                                  <Trash2 className="w-3 h-3 mr-1" /> Revoke
                                </Button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Endpoint & Code Examples */}
                    <div className="space-y-3">
                      <div className="p-3 rounded-lg bg-muted/30 border text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <span className="text-muted-foreground font-semibold">POST Endpoint: </span>
                          <code className="font-mono text-foreground break-all">{TRACKING_ENDPOINT_URL}</code>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-xs gap-1 shrink-0"
                          onClick={() => copyText(TRACKING_ENDPOINT_URL, 'endpoint', 'Endpoint URL')}
                        >
                          {copiedKey === 'endpoint' ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                          Copy URL
                        </Button>
                      </div>

                      {apiExamples && (
                        <Tabs defaultValue="curl" className="w-full">
                          <TabsList className="grid w-full grid-cols-4 max-w-md">
                            <TabsTrigger value="curl" className="text-xs">cURL</TabsTrigger>
                            <TabsTrigger value="node" className="text-xs">Node.js</TabsTrigger>
                            <TabsTrigger value="python" className="text-xs">Python</TabsTrigger>
                            <TabsTrigger value="php" className="text-xs">PHP</TabsTrigger>
                          </TabsList>
                          {([
                            { id: 'curl', code: apiExamples.curl },
                            { id: 'node', code: apiExamples.node },
                            { id: 'python', code: apiExamples.python },
                            { id: 'php', code: apiExamples.php },
                          ] as const).map((tab) => (
                            <TabsContent key={tab.id} value={tab.id} className="mt-2 relative">
                              <Button
                                size="sm"
                                variant="secondary"
                                className="h-7 text-[11px] gap-1 absolute top-2 right-2"
                                onClick={() => copyText(tab.code, `api-${tab.id}`, `${tab.id.toUpperCase()} Example`)}
                              >
                                {copiedKey === `api-${tab.id}` ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                                Copy
                              </Button>
                              <pre className="p-3.5 pr-20 rounded-xl bg-slate-950 text-slate-100 text-[11px] overflow-x-auto max-h-72">
                                {tab.code}
                              </pre>
                            </TabsContent>
                          ))}
                        </Tabs>
                      )}
                    </div>

                    {/* Outbound Webhook Setup */}
                    <div className="p-4 rounded-xl border border-border space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                            <Webhook className="w-4 h-4 text-primary" />
                            Outbound Webhooks &amp; HMAC Verification
                          </div>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            Receive signed conversion attribution notifications in your CRM or course platform.
                          </p>
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={generatingCred === 'webhook_secret'}
                          onClick={() =>
                            handleGenerateCredential('webhook_secret', 'Webhook Signing Secret')
                          }
                          className="gap-1.5 shrink-0"
                        >
                          {generatingCred === 'webhook_secret' ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <ShieldCheck className="w-3.5 h-3.5" />
                          )}
                          Generate Signing Secret
                        </Button>
                      </div>

                      <div className="flex flex-col sm:flex-row gap-2">
                        <Input
                          placeholder="https://api.yourcrm.com/webhooks/influencerkonnect"
                          value={webhookUrl}
                          onChange={(e) => setWebhookUrl(e.target.value)}
                          className="flex-1 text-xs"
                        />
                        <Button size="sm" variant="outline" onClick={handleSaveConfig} disabled={savingConfig}>
                          Save Webhook URL
                        </Button>
                      </div>

                      {freshWebhookSecret && (
                        <div className="p-2.5 rounded-lg border border-amber-300 bg-amber-50/70 dark:bg-amber-950/25 flex items-center gap-2 text-xs">
                          <code className="flex-1 font-mono break-all">{freshWebhookSecret}</code>
                          <Button
                            size="sm"
                            onClick={() => copyText(freshWebhookSecret, 'whsec', 'Webhook Secret')}
                          >
                            {copiedKey === 'whsec' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          </Button>
                        </div>
                      )}

                      {activeWebhookSecrets.length > 0 && (
                        <div className="flex flex-wrap gap-2">
                          {activeWebhookSecrets.map((s) => (
                            <Badge key={s.id} variant="outline" className="font-mono text-[11px]">
                              {s.keyPrefix}••••{s.keyLast4} ({s.status})
                            </Badge>
                          ))}
                        </div>
                      )}

                      <pre className="p-3 rounded-xl bg-slate-950 text-slate-100 text-[11px] overflow-x-auto">
                        {getWebhookVerificationSnippet()}
                      </pre>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            {/* 3. STEP-BY-STEP INSTALLATION INSTRUCTIONS */}
            <Card className="border-border/80 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/60">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Code2 className="w-4 h-4 text-primary" />
                  3. Step-by-Step Installation Instructions
                </CardTitle>
              </CardHeader>
              <CardContent className="p-5">
                <ol className="space-y-3.5">
                  {steps.map((step, idx) => (
                    <li key={idx} className="flex items-start gap-3">
                      <span className="w-6 h-6 rounded-full bg-primary/10 text-primary font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-foreground">{step.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">
                          {step.detail}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>

            {/* 4. CONFIGURATION INSTRUCTIONS */}
            <Card className="border-border/80 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/60">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Sliders className="w-4 h-4 text-primary" />
                  4. Configuration Settings
                </CardTitle>
                <CardDescription className="text-xs">
                  Configure your website domain, referral query parameter, and creator attribution window.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-1.5">
                    <Label className="text-xs">Website URL</Label>
                    <Input
                      value={websiteUrl}
                      onChange={(e) => setWebsiteUrl(e.target.value)}
                      placeholder="https://yourbrand.com"
                      className="h-9 text-xs"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Referral Parameter Name</Label>
                    <Input
                      value={referralParam}
                      onChange={(e) => setReferralParam(e.target.value)}
                      placeholder="ik_ref"
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs">Attribution Window</Label>
                    <Select value={attributionWindow} onValueChange={setAttributionWindow}>
                      <SelectTrigger className="h-9 text-xs">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="7">7 Days</SelectItem>
                        <SelectItem value="14">14 Days</SelectItem>
                        <SelectItem value="30">30 Days (Recommended)</SelectItem>
                        <SelectItem value="60">60 Days</SelectItem>
                        <SelectItem value="90">90 Days</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div className="flex justify-end">
                  <Button size="sm" variant="outline" onClick={handleSaveConfig} disabled={savingConfig} className="gap-1.5">
                    <Save className="w-3.5 h-3.5" />
                    {savingConfig ? 'Saving...' : 'Save Configuration'}
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* 5. TRACKING EVENT SETUP */}
            <Card className="border-border/80 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/60">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  5. Tracking Event Setup
                </CardTitle>
                <CardDescription className="text-xs">
                  Choose which normalized conversion events InfluencerKonnect should track for {site.websiteName}.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {TRACKING_STANDARD_EVENTS.map((ev) => {
                    const checked = site.enabledEvents.includes(ev.key);
                    return (
                      <div
                        key={ev.key}
                        className={cn(
                          'p-3.5 rounded-xl border flex items-start justify-between gap-3 transition-colors',
                          checked ? 'border-primary/35 bg-primary/[0.02]' : 'border-border/70 bg-background'
                        )}
                      >
                        <div className="space-y-0.5 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-semibold text-foreground">{ev.label}</span>
                            <code className="text-[10px] px-1.5 py-0.5 rounded bg-muted font-mono text-muted-foreground">
                              {ev.key}
                            </code>
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-snug">
                            {ev.description}
                          </p>
                        </div>
                        <Switch
                          checked={checked}
                          onCheckedChange={(val) => handleToggleEvent(ev.key, val)}
                        />
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            {/* 6. TEST CONNECTION & 7. INSTALLATION COMPLETION STATUS */}
            <Card className="border-border/80 shadow-xs">
              <CardHeader className="pb-3 border-b border-border/60">
                <CardTitle className="text-base font-bold flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-primary" />
                  6. Test Connection &amp; 7. Installation Completion Status
                </CardTitle>
                <CardDescription className="text-xs">
                  Installation is marked Verified only after real tracking telemetry or an authenticated API ping succeeds.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 space-y-4">
                {resolvedIntegration === 'api' && (
                  <div className="space-y-1.5 max-w-lg">
                    <Label className="text-xs">
                      API Key for Live Test Ping (Optional — auto-filled if generated above)
                    </Label>
                    <Input
                      type="password"
                      placeholder="ik_live_..."
                      value={apiKeyForTest}
                      onChange={(e) => setApiKeyForTest(e.target.value)}
                      className="h-9 text-xs font-mono"
                    />
                  </div>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl border border-border bg-muted/20">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-foreground">
                        Current Installation Status:
                      </span>
                      <Badge
                        variant="outline"
                        className={cn(
                          'text-xs font-semibold',
                          site.installationStatus === 'verified'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border-amber-200'
                        )}
                      >
                        {site.installationStatus === 'verified'
                          ? 'Verified & Active'
                          : site.installationStatus === 'awaiting_verification'
                            ? 'Awaiting Live Verification'
                            : site.installationStatus === 'in_progress'
                              ? 'Setup In Progress'
                              : 'Not Installed'}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {site.lastEventAt
                        ? `Last verified event received: ${format(new Date(site.lastEventAt), 'MMM dd, yyyy • hh:mm a')}`
                        : 'No verified event has been received yet. Complete the installation steps above and run Test Connection.'}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button onClick={handleTestConnection} disabled={isTesting} className="gap-2">
                      {isTesting ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : (
                        <RefreshCw className="w-4 h-4" />
                      )}
                      Test Connection
                    </Button>
                    <Button
                      variant="outline"
                      onClick={() => navigate('/business/website-tracking')}
                    >
                      Back to Status
                    </Button>
                  </div>
                </div>

                {testResult && (
                  <div
                    className={cn(
                      'p-4 rounded-xl border text-xs space-y-2',
                      testResult.verified
                        ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-200'
                        : 'bg-amber-50/70 border-amber-200 text-amber-900 dark:bg-amber-950/20 dark:border-amber-900/50 dark:text-amber-200'
                    )}
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 font-semibold text-sm">
                        {testResult.verified ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                        )}
                        <span>{testResult.message}</span>
                      </div>
                      <span className="text-[11px] opacity-80">
                        Checked {format(new Date(testResult.checkedAt), 'hh:mm:ss a')}
                      </span>
                    </div>
                    {testResult.diagnostics.length > 0 && (
                      <ul className="list-disc pl-6 space-y-1 opacity-90">
                        {testResult.diagnostics.map((item, idx) => (
                          <li key={idx}>{item}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
        <MobileBottomNav />
      </div>
    </div>
  );
}
