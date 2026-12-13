import React, { useState } from 'react';
import { format } from 'date-fns';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Activity,
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Link2Off,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Wrench,
  ArrowUpRight,
} from 'lucide-react';
import {
  ConnectionTestResult,
  getIntegrationDefinition,
  TRACKING_ENDPOINT_URL,
  TRACKING_STANDARD_EVENTS,
  TrackingConnectionStatus,
  TrackingInstallationStatus,
  WebsiteTrackingSite,
} from '@/types/websiteTracking';
import { IntegrationIcon, getIntegrationIconBg } from './DownloadPluginDropdown';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface IntegrationStatusCardProps {
  site: WebsiteTrackingSite;
  onOpenWizard: () => void;
  onReconnect: () => Promise<ConnectionTestResult>;
  onDisconnect: () => Promise<void>;
  isTesting: boolean;
  lastTestResult?: ConnectionTestResult | null;
}

const CONNECTION_BADGES: Record<
  TrackingConnectionStatus,
  { label: string; className: string }
> = {
  not_connected: {
    label: 'Not Connected',
    className: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
  },
  pending_verification: {
    label: 'Pending Verification',
    className: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300',
  },
  connected: {
    label: 'Connected',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
  error: {
    label: 'Connection Error',
    className: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300',
  },
  disconnected: {
    label: 'Disconnected',
    className: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400',
  },
};

const INSTALL_BADGES: Record<
  TrackingInstallationStatus,
  { label: string; className: string }
> = {
  not_installed: {
    label: 'Not Installed',
    className: 'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300',
  },
  in_progress: {
    label: 'In Progress',
    className: 'bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/40 dark:text-blue-300',
  },
  awaiting_verification: {
    label: 'Awaiting Verification',
    className: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300',
  },
  verified: {
    label: 'Verified',
    className: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300',
  },
};

export const IntegrationStatusCard: React.FC<IntegrationStatusCardProps> = ({
  site,
  onOpenWizard,
  onReconnect,
  onDisconnect,
  isTesting,
  lastTestResult,
}) => {
  const { toast } = useToast();
  const [copiedId, setCopiedId] = useState(false);
  const [docsOpen, setDocsOpen] = useState(false);
  const [troubleshootOpen, setTroubleshootOpen] = useState(false);
  const [disconnectOpen, setDisconnectOpen] = useState(false);
  const [disconnecting, setDisconnecting] = useState(false);

  const integrationDef = getIntegrationDefinition(site.selectedIntegration);
  const connBadge = CONNECTION_BADGES[site.connectionStatus] || CONNECTION_BADGES.not_connected;
  const instBadge = INSTALL_BADGES[site.installationStatus] || INSTALL_BADGES.not_installed;

  const formatTimestamp = (iso?: string | null, emptyText = 'Not recorded yet') => {
    if (!iso) return emptyText;
    try {
      return format(new Date(iso), 'MMM dd, yyyy • hh:mm a');
    } catch {
      return iso;
    }
  };

  const handleCopyTrackingId = () => {
    navigator.clipboard.writeText(site.trackingId);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 1800);
    toast({ title: 'Tracking ID Copied', description: site.trackingId });
  };

  const handleConfirmDisconnect = async () => {
    setDisconnecting(true);
    try {
      await onDisconnect();
      setDisconnectOpen(false);
    } finally {
      setDisconnecting(false);
    }
  };

  return (
    <>
      <Card className="border-border/80 shadow-xs overflow-hidden">
        <CardHeader className="pb-4 border-b border-border/60 bg-muted/20">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div
                className={cn(
                  'w-11 h-11 rounded-xl border flex items-center justify-center shrink-0',
                  getIntegrationIconBg(site.selectedIntegration)
                )}
              >
                <IntegrationIcon type={site.selectedIntegration} className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <CardTitle className="text-base sm:text-lg font-bold text-foreground truncate">
                    {site.websiteName}
                  </CardTitle>
                  <Badge variant="outline" className={cn('text-xs font-medium', connBadge.className)}>
                    {connBadge.label}
                  </Badge>
                  <Badge variant="outline" className={cn('text-xs font-medium', instBadge.className)}>
                    {instBadge.label}
                  </Badge>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-muted-foreground">
                  <a
                    href={site.websiteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-primary hover:underline"
                  >
                    {site.websiteUrl}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1.5">
                    Tracking ID:
                    <code className="px-1.5 py-0.5 rounded bg-muted font-mono text-[11px] text-foreground">
                      {site.trackingId}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyTrackingId}
                      className="text-muted-foreground hover:text-foreground"
                      title="Copy Tracking ID"
                    >
                      {copiedId ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap xl:flex-nowrap items-center gap-1.5 shrink-0">
              <Button size="sm" onClick={onOpenWizard} className="gap-1.5 text-xs h-8 px-3 whitespace-nowrap">
                <span>
                  {site.installationStatus === 'verified' ? 'Manage Setup' : 'Open Wizard'}
                </span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={onReconnect}
                disabled={isTesting}
                className="gap-1.5 text-xs h-8 px-2.5 whitespace-nowrap"
              >
                {isTesting ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                Reconnect
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setDocsOpen(true)}
                className="gap-1.5 text-xs h-8 px-2.5 whitespace-nowrap"
              >
                <BookOpen className="w-3.5 h-3.5" />
                Docs
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => setTroubleshootOpen(true)}
                className="gap-1.5 text-xs h-8 px-2.5 whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5" />
                Troubleshoot
              </Button>
              {site.connectionStatus !== 'disconnected' && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => setDisconnectOpen(true)}
                  className="gap-1.5 text-xs h-8 px-2.5 whitespace-nowrap text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/30"
                >
                  <Link2Off className="w-3.5 h-3.5" />
                  Disconnect
                </Button>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 space-y-5">
          {/* Status Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="p-3.5 rounded-xl border border-border/70 bg-background">
              <span className="text-[11px] font-medium text-muted-foreground block">
                Selected Integration
              </span>
              <div className="text-sm font-semibold text-foreground mt-1 flex items-center gap-1.5">
                {integrationDef.name}
              </div>
              <span className="text-[11px] text-muted-foreground block mt-0.5">
                {integrationDef.installMethod}
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-border/70 bg-background">
              <span className="text-[11px] font-medium text-muted-foreground block">
                Plugin / SDK Version
              </span>
              <div className="text-sm font-semibold text-foreground mt-1">
                {site.pluginVersion || 'Not installed yet'}
              </div>
              <span className="text-[11px] text-muted-foreground block mt-0.5">
                Latest available: {integrationDef.version}
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-border/70 bg-background">
              <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                <Activity className="w-3 h-3 text-primary" />
                Last Successful Event Received
              </span>
              <div className="text-sm font-semibold text-foreground mt-1">
                {formatTimestamp(site.lastEventAt, 'No events received yet')}
              </div>
              <span className="text-[11px] text-muted-foreground block mt-0.5">
                {site.lastEventAt ? 'Verified telemetry active' : 'Awaiting first verified event'}
              </span>
            </div>

            <div className="p-3.5 rounded-xl border border-border/70 bg-background">
              <span className="text-[11px] font-medium text-muted-foreground flex items-center gap-1">
                <Clock className="w-3 h-3 text-primary" />
                Last Synchronization Time
              </span>
              <div className="text-sm font-semibold text-foreground mt-1">
                {formatTimestamp(site.lastSyncedAt, 'Not synced yet')}
              </div>
              <span className="text-[11px] text-muted-foreground block mt-0.5">
                Attribution window: {site.attributionWindowDays} days
              </span>
            </div>
          </div>

          {/* Enabled Tracking Events */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">
                Enabled Tracking Events ({site.enabledEvents.length})
              </span>
              <span className="text-[11px] text-muted-foreground">
                Referral Param: <code className="font-mono text-foreground">?{site.referralParam}=...</code>
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {site.enabledEvents.length === 0 ? (
                <span className="text-xs text-muted-foreground">No events enabled.</span>
              ) : (
                site.enabledEvents.map((evKey) => {
                  const def = TRACKING_STANDARD_EVENTS.find((e) => e.key === evKey);
                  return (
                    <Badge
                      key={evKey}
                      variant="secondary"
                      className="text-xs font-medium px-2.5 py-0.5 bg-primary/5 text-primary border border-primary/20"
                    >
                      {def?.label || evKey}
                    </Badge>
                  );
                })
              )}
            </div>
          </div>

          {/* Latest Verification Diagnostic Banner */}
          {lastTestResult && (
            <div
              className={cn(
                'p-3.5 rounded-xl border text-xs space-y-1.5',
                lastTestResult.verified
                  ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900 dark:bg-emerald-950/20 dark:border-emerald-900/50 dark:text-emerald-200'
                  : 'bg-amber-50/70 border-amber-200 text-amber-900 dark:bg-amber-950/20 dark:border-amber-900/50 dark:text-amber-200'
              )}
            >
              <div className="flex items-center gap-2 font-semibold">
                {lastTestResult.verified ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
                )}
                <span>{lastTestResult.message}</span>
              </div>
              {lastTestResult.diagnostics.length > 0 && (
                <ul className="list-disc pl-6 space-y-0.5 opacity-90">
                  {lastTestResult.diagnostics.map((d, i) => (
                    <li key={i}>{d}</li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Documentation Modal */}
      <Dialog open={docsOpen} onOpenChange={setDocsOpen}>
        <DialogContent className="max-w-2xl max-h-[82vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              {integrationDef.name} — Documentation
            </DialogTitle>
            <DialogDescription>
              Common InfluencerKonnect tracking schema and implementation reference for {site.websiteName}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-xs">
            <div className="p-3.5 rounded-lg border bg-muted/20 space-y-1.5">
              <div className="font-semibold text-foreground">Common Ingestion Endpoint</div>
              <code className="block p-2 rounded bg-background border font-mono text-[11px] break-all">
                POST {TRACKING_ENDPOINT_URL}
              </code>
              <p className="text-muted-foreground">
                All integrations (JavaScript SDK, WordPress/WooCommerce, Shopify Web Pixel, and Server-Side API) send normalized events into this shared endpoint so campaign attribution stays consistent across channels.
              </p>
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-foreground">Key Capabilities</div>
              <ul className="list-disc pl-5 space-y-1 text-muted-foreground">
                {integrationDef.capabilities.map((cap, idx) => (
                  <li key={idx}>{cap}</li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5">
              <div className="font-semibold text-foreground">Standard Event Schema</div>
              <pre className="p-3 rounded-lg bg-slate-950 text-slate-100 text-[11px] overflow-x-auto">
{`{
  "tracking_id": "${site.trackingId}",
  "integration_type": "${site.selectedIntegration}",
  "event_id": "unique_idempotency_key",
  "event_name": "purchase | lead_submitted | add_to_cart | page_view",
  "source_url": "${site.websiteUrl}/checkout/success",
  "influencer_ref": "creator_handle_or_id",
  "campaign_ref": "campaign_code",
  "value": 2499,
  "currency": "INR",
  "metadata": { "order_id": "ORD-10294" }
}`}
              </pre>
            </div>

            <div className="p-3 rounded-lg border border-emerald-200/70 bg-emerald-50/40 dark:bg-emerald-950/20 flex items-start gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
              <div className="text-muted-foreground">
                <strong className="text-foreground">Credential Security:</strong> API keys, WordPress connection tokens, and webhook signing secrets are shown once at creation and stored as SHA-256 hashes. Never expose server-side API keys in client-side JavaScript.
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Troubleshoot Modal */}
      <Dialog open={troubleshootOpen} onOpenChange={setTroubleshootOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-primary" />
              Troubleshoot {integrationDef.name}
            </DialogTitle>
            <DialogDescription>
              Run diagnostics and verify common setup issues for {site.websiteUrl}.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 text-xs">
            <div className="space-y-2">
              <div className="font-semibold text-foreground">Diagnostic Checklist</div>
              <ul className="space-y-2 text-muted-foreground">
                <li className="p-2.5 rounded-lg border bg-muted/20">
                  <strong className="text-foreground block">1. Verify Tracking ID Match</strong>
                  Confirm your website uses <code className="font-mono text-foreground">{site.trackingId}</code> without extra spaces.
                </li>
                <li className="p-2.5 rounded-lg border bg-muted/20">
                  <strong className="text-foreground block">2. Check Ad-Blockers &amp; Consent Banners</strong>
                  Browser privacy shields may block client-side beacons. For guaranteed attribution, pair with the Server-Side API integration.
                </li>
                <li className="p-2.5 rounded-lg border bg-muted/20">
                  <strong className="text-foreground block">3. Trigger a Live Page View</strong>
                  Open <code className="font-mono text-foreground">{site.websiteUrl}?{site.referralParam}=test_creator</code> and inspect DevTools → Network for <code className="font-mono">track-event</code>.
                </li>
                <li className="p-2.5 rounded-lg border bg-muted/20">
                  <strong className="text-foreground block">4. Backend Deployment Check</strong>
                  Ensure migration <code className="font-mono">20261213174000_website_tracking_integrations.sql</code> and Edge Function <code className="font-mono">track-event</code> are deployed in Supabase.
                </li>
              </ul>
            </div>

            {lastTestResult && (
              <div className="p-3 rounded-lg border bg-muted/30 space-y-1">
                <div className="font-semibold text-foreground">Latest Check Result</div>
                <p className="text-muted-foreground">{lastTestResult.message}</p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t">
              <Button variant="outline" size="sm" onClick={() => setTroubleshootOpen(false)}>
                Close
              </Button>
              <Button
                size="sm"
                onClick={async () => {
                  await onReconnect();
                }}
                disabled={isTesting}
                className="gap-1.5"
              >
                {isTesting ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <RefreshCw className="w-3.5 h-3.5" />}
                Run Live Diagnostic
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Disconnect Confirmation */}
      <AlertDialog open={disconnectOpen} onOpenChange={setDisconnectOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {site.websiteName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This marks the integration as disconnected and pauses attribution status until you reconnect and verify again. Existing event history will remain intact.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={disconnecting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDisconnect}
              disabled={disconnecting}
              className="bg-rose-600 hover:bg-rose-700 text-white"
            >
              {disconnecting ? 'Disconnecting...' : 'Disconnect Integration'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};
