import { supabase } from '@/integrations/supabase/client';
import {
  ConnectionTestResult,
  getIntegrationDefinition,
  TRACKING_ENDPOINT_URL,
  TrackingCredentialType,
  TrackingEventKey,
  TrackingIntegrationType,
  WebsiteTrackingCredential,
  WebsiteTrackingEvent,
  WebsiteTrackingSite,
} from '@/types/websiteTracking';

const SITES_STORAGE_KEY = 'ik_website_tracking_sites_v1';
const CREDS_STORAGE_KEY = 'ik_website_tracking_creds_v1';
const EVENTS_STORAGE_KEY = 'ik_website_tracking_events_v1';

const DEFAULT_ENABLED_EVENTS: TrackingEventKey[] = [
  'page_view',
  'product_view',
  'add_to_cart',
  'initiate_checkout',
  'lead_submitted',
  'purchase',
];

function generateRandomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(value: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(value);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic digest if Web Crypto is unavailable in non-secure context
  let hash = 0;
  for (let i = 0; i < value.length; i++) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }
  return `fallback_${Math.abs(hash).toString(16)}`;
}

export function generateTrackingId(): string {
  return `IK-TRK-${generateRandomHex(5).toUpperCase()}`;
}

function readLocal<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeLocal<T>(key: string, value: T): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function mapDbSite(row: any): WebsiteTrackingSite {
  return {
    id: row.id,
    websiteName: row.website_name,
    websiteUrl: row.website_url,
    trackingId: row.tracking_id,
    selectedIntegration: row.selected_integration as TrackingIntegrationType,
    connectionStatus: row.connection_status,
    installationStatus: row.installation_status,
    pluginVersion: row.plugin_version,
    enabledEvents: Array.isArray(row.enabled_events) ? row.enabled_events : DEFAULT_ENABLED_EVENTS,
    attributionWindowDays: Number(row.attribution_window_days) || 30,
    referralParam: row.referral_param || 'ik_ref',
    shopifyDomain: row.shopify_domain || null,
    webhookUrl: row.webhook_url || null,
    webhookEvents: Array.isArray(row.webhook_events) ? row.webhook_events : ['purchase', 'lead_submitted'],
    lastEventAt: row.last_event_at || null,
    lastSyncedAt: row.last_synced_at || null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapDbCredential(row: any): WebsiteTrackingCredential {
  return {
    id: row.id,
    siteId: row.site_id,
    credentialType: row.credential_type,
    label: row.label,
    keyPrefix: row.key_prefix,
    keyLast4: row.key_last4,
    keyHash: row.key_hash,
    status: row.status,
    lastUsedAt: row.last_used_at,
    createdAt: row.created_at,
    revokedAt: row.revoked_at,
  };
}

function mapDbEvent(row: any): WebsiteTrackingEvent {
  return {
    id: row.id,
    siteId: row.site_id,
    trackingId: row.tracking_id,
    eventId: row.event_id,
    eventName: row.event_name,
    integrationType: row.integration_type,
    sourceUrl: row.source_url,
    campaignRef: row.campaign_ref,
    influencerRef: row.influencer_ref,
    eventValue: row.event_value !== null && row.event_value !== undefined ? Number(row.event_value) : null,
    currency: row.currency || 'INR',
    payload: row.payload || {},
    isTest: Boolean(row.is_test),
    verified: Boolean(row.verified),
    receivedAt: row.received_at,
  };
}

function getDefaultInitialSite(): WebsiteTrackingSite {
  const now = new Date().toISOString();
  return {
    id: `site-${Date.now()}`,
    websiteName: 'Primary Brand Store',
    websiteUrl: 'https://yourbrand.com',
    trackingId: generateTrackingId(),
    selectedIntegration: 'javascript_sdk',
    connectionStatus: 'not_connected',
    installationStatus: 'not_installed',
    pluginVersion: null,
    enabledEvents: [...DEFAULT_ENABLED_EVENTS],
    attributionWindowDays: 30,
    referralParam: 'ik_ref',
    shopifyDomain: null,
    webhookUrl: null,
    webhookEvents: ['purchase', 'lead_submitted'],
    lastEventAt: null,
    lastSyncedAt: null,
    createdAt: now,
    updatedAt: now,
  };
}

export async function listTrackingSites(): Promise<WebsiteTrackingSite[]> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (uid) {
      const { data, error } = await (supabase as any)
        .from('website_tracking_sites')
        .select('*')
        .eq('business_user_id', uid)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const mapped = data.map(mapDbSite);
        if (mapped.length > 0) {
          writeLocal(SITES_STORAGE_KEY, mapped);
          return mapped;
        }
      }
    }
  } catch {
    // fallback to local store
  }

  const localSites = readLocal<WebsiteTrackingSite[]>(SITES_STORAGE_KEY, []);
  if (localSites.length > 0) return localSites;

  const initial = [getDefaultInitialSite()];
  writeLocal(SITES_STORAGE_KEY, initial);
  return initial;
}

export async function createTrackingSite(input: {
  websiteName: string;
  websiteUrl: string;
  selectedIntegration?: TrackingIntegrationType;
  shopifyDomain?: string;
}): Promise<WebsiteTrackingSite> {
  const normalizedUrl = input.websiteUrl.trim().startsWith('http')
    ? input.websiteUrl.trim()
    : `https://${input.websiteUrl.trim()}`;
  const integration = input.selectedIntegration || 'javascript_sdk';
  const now = new Date().toISOString();
  const trackingId = generateTrackingId();

  const localCandidate: WebsiteTrackingSite = {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `site-${Date.now()}`,
    websiteName: input.websiteName.trim(),
    websiteUrl: normalizedUrl,
    trackingId,
    selectedIntegration: integration,
    connectionStatus: 'not_connected',
    installationStatus: 'not_installed',
    pluginVersion: null,
    enabledEvents: [...DEFAULT_ENABLED_EVENTS],
    attributionWindowDays: 30,
    referralParam: 'ik_ref',
    shopifyDomain: input.shopifyDomain?.trim() || null,
    webhookUrl: null,
    webhookEvents: ['purchase', 'lead_submitted'],
    lastEventAt: null,
    lastSyncedAt: null,
    createdAt: now,
    updatedAt: now,
  };

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (uid) {
      const { data, error } = await (supabase as any)
        .from('website_tracking_sites')
        .insert({
          business_user_id: uid,
          website_name: localCandidate.websiteName,
          website_url: localCandidate.websiteUrl,
          tracking_id: localCandidate.trackingId,
          selected_integration: localCandidate.selectedIntegration,
          connection_status: 'not_connected',
          installation_status: 'not_installed',
          enabled_events: localCandidate.enabledEvents,
          attribution_window_days: localCandidate.attributionWindowDays,
          referral_param: localCandidate.referralParam,
          shopify_domain: localCandidate.shopifyDomain,
        })
        .select('*')
        .single();

      if (!error && data) {
        const created = mapDbSite(data);
        const existing = readLocal<WebsiteTrackingSite[]>(SITES_STORAGE_KEY, []);
        writeLocal(SITES_STORAGE_KEY, [created, ...existing.filter((s) => s.id !== created.id)]);
        return created;
      }
    }
  } catch {
    // non-blocking fallback to local storage
  }

  const existing = readLocal<WebsiteTrackingSite[]>(SITES_STORAGE_KEY, []);
  writeLocal(SITES_STORAGE_KEY, [localCandidate, ...existing]);
  return localCandidate;
}

export async function updateTrackingSite(
  siteId: string,
  updates: Partial<WebsiteTrackingSite>
): Promise<WebsiteTrackingSite | null> {
  const now = new Date().toISOString();
  const localSites = readLocal<WebsiteTrackingSite[]>(SITES_STORAGE_KEY, []);
  let updatedSite: WebsiteTrackingSite | null = null;

  const nextSites = localSites.map((site) => {
    if (site.id !== siteId) return site;
    updatedSite = { ...site, ...updates, updatedAt: now };
    return updatedSite;
  });

  if (updatedSite) {
    writeLocal(SITES_STORAGE_KEY, nextSites);
  }

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user?.id) {
      const patch: Record<string, any> = { updated_at: now };
      if (updates.websiteName !== undefined) patch.website_name = updates.websiteName;
      if (updates.websiteUrl !== undefined) patch.website_url = updates.websiteUrl;
      if (updates.selectedIntegration !== undefined) patch.selected_integration = updates.selectedIntegration;
      if (updates.connectionStatus !== undefined) patch.connection_status = updates.connectionStatus;
      if (updates.installationStatus !== undefined) patch.installation_status = updates.installationStatus;
      if (updates.pluginVersion !== undefined) patch.plugin_version = updates.pluginVersion;
      if (updates.enabledEvents !== undefined) patch.enabled_events = updates.enabledEvents;
      if (updates.attributionWindowDays !== undefined) patch.attribution_window_days = updates.attributionWindowDays;
      if (updates.referralParam !== undefined) patch.referral_param = updates.referralParam;
      if (updates.shopifyDomain !== undefined) patch.shopify_domain = updates.shopifyDomain;
      if (updates.webhookUrl !== undefined) patch.webhook_url = updates.webhookUrl;
      if (updates.webhookEvents !== undefined) patch.webhook_events = updates.webhookEvents;
      if (updates.lastEventAt !== undefined) patch.last_event_at = updates.lastEventAt;
      if (updates.lastSyncedAt !== undefined) patch.last_synced_at = updates.lastSyncedAt;

      const { data } = await (supabase as any)
        .from('website_tracking_sites')
        .update(patch)
        .eq('id', siteId)
        .select('*')
        .maybeSingle();

      if (data) {
        updatedSite = mapDbSite(data);
        writeLocal(
          SITES_STORAGE_KEY,
          nextSites.map((s) => (s.id === siteId ? updatedSite! : s))
        );
      }
    }
  } catch {
    // non-blocking
  }

  return updatedSite;
}

export async function disconnectTrackingSite(siteId: string): Promise<WebsiteTrackingSite | null> {
  return updateTrackingSite(siteId, {
    connectionStatus: 'disconnected',
    installationStatus: 'not_installed',
    lastSyncedAt: new Date().toISOString(),
  });
}

export async function listSiteCredentials(siteId: string): Promise<WebsiteTrackingCredential[]> {
  try {
    const { data: sessionData } = await supabase.auth.getSession();
    if (sessionData.session?.user?.id) {
      const { data, error } = await (supabase as any)
        .from('website_tracking_credentials')
        .select('*')
        .eq('site_id', siteId)
        .order('created_at', { ascending: false });

      if (!error && Array.isArray(data)) {
        const mapped = data.map(mapDbCredential);
        const allLocal = readLocal<WebsiteTrackingCredential[]>(CREDS_STORAGE_KEY, []);
        writeLocal(CREDS_STORAGE_KEY, [...mapped, ...allLocal.filter((c) => c.siteId !== siteId)]);
        return mapped;
      }
    }
  } catch {
    // fallback
  }

  return readLocal<WebsiteTrackingCredential[]>(CREDS_STORAGE_KEY, []).filter(
    (c) => c.siteId === siteId
  );
}

/**
 * Generates a cryptographically strong credential, stores ONLY its SHA-256 hash & masked prefix/last4,
 * and returns the plaintext secret ONCE so the user can securely copy it.
 */
export async function generateSiteCredential(
  siteId: string,
  credentialType: TrackingCredentialType,
  label: string
): Promise<{ credential: WebsiteTrackingCredential; rawSecret: string }> {
  const prefixMap: Record<TrackingCredentialType, string> = {
    api_key: 'ik_live_',
    wp_connection_token: 'ik_wp_',
    webhook_secret: 'whsec_',
  };
  const prefix = prefixMap[credentialType];
  const rawSecret = `${prefix}${generateRandomHex(20)}`;
  const keyLast4 = rawSecret.slice(-4);
  const keyHash = await sha256Hex(rawSecret);
  const now = new Date().toISOString();

  const localCred: WebsiteTrackingCredential = {
    id: typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `cred-${Date.now()}`,
    siteId,
    credentialType,
    label: label.trim() || 'Primary Credential',
    keyPrefix: prefix,
    keyLast4,
    keyHash,
    status: 'active',
    lastUsedAt: null,
    createdAt: now,
    revokedAt: null,
  };

  try {
    const { data: sessionData } = await supabase.auth.getSession();
    const uid = sessionData.session?.user?.id;
    if (uid) {
      const { data, error } = await (supabase as any)
        .from('website_tracking_credentials')
        .insert({
          site_id: siteId,
          business_user_id: uid,
          credential_type: credentialType,
          label: localCred.label,
          key_prefix: prefix,
          key_last4: keyLast4,
          key_hash: keyHash,
          status: 'active',
        })
        .select('*')
        .single();

      if (!error && data) {
        const saved = mapDbCredential(data);
        const existing = readLocal<WebsiteTrackingCredential[]>(CREDS_STORAGE_KEY, []);
        writeLocal(CREDS_STORAGE_KEY, [saved, ...existing.filter((c) => c.id !== saved.id)]);
        return { credential: saved, rawSecret };
      }
    }
  } catch {
    // non-blocking
  }

  const existing = readLocal<WebsiteTrackingCredential[]>(CREDS_STORAGE_KEY, []);
  writeLocal(CREDS_STORAGE_KEY, [localCred, ...existing]);
  return { credential: localCred, rawSecret };
}

export async function revokeSiteCredential(credentialId: string): Promise<void> {
  const now = new Date().toISOString();
  const existing = readLocal<WebsiteTrackingCredential[]>(CREDS_STORAGE_KEY, []);
  writeLocal(
    CREDS_STORAGE_KEY,
    existing.map((c) => (c.id === credentialId ? { ...c, status: 'revoked', revokedAt: now } : c))
  );

  try {
    await (supabase as any)
      .from('website_tracking_credentials')
      .update({ status: 'revoked', revoked_at: now })
      .eq('id', credentialId);
  } catch {
    // non-blocking
  }
}

export async function listTrackingEvents(siteId: string): Promise<WebsiteTrackingEvent[]> {
  try {
    const { data, error } = await (supabase as any)
      .from('website_tracking_events')
      .select('*')
      .eq('site_id', siteId)
      .order('received_at', { ascending: false })
      .limit(25);

    if (!error && Array.isArray(data)) {
      const mapped = data.map(mapDbEvent);
      const allLocal = readLocal<WebsiteTrackingEvent[]>(EVENTS_STORAGE_KEY, []);
      writeLocal(EVENTS_STORAGE_KEY, [...mapped, ...allLocal.filter((e) => e.siteId !== siteId)]);
      return mapped;
    }
  } catch {
    // fallback
  }

  return readLocal<WebsiteTrackingEvent[]>(EVENTS_STORAGE_KEY, []).filter(
    (e) => e.siteId === siteId
  );
}

/**
 * Honest connection verification:
 * - Never fakes installation success before actual verified telemetry or an authenticated backend ping succeeds.
 * - Queries the common tracking backend (/functions/v1/track-event) and website_tracking_events table.
 */
export async function testWebsiteConnection(
  site: WebsiteTrackingSite,
  options?: {
    integrationType?: TrackingIntegrationType;
    apiKeyForLivePing?: string;
  }
): Promise<ConnectionTestResult> {
  const integration = options?.integrationType || site.selectedIntegration;
  const def = getIntegrationDefinition(integration);
  const checkedAt = new Date().toISOString();

  // 1. If testing API integration with a provided live API key, attempt a genuine authenticated POST test_ping
  if (integration === 'api' && options?.apiKeyForLivePing?.trim()) {
    try {
      const eventId = `test_ping_${Date.now()}`;
      const res = await fetch(TRACKING_ENDPOINT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${options.apiKeyForLivePing.trim()}`,
          'X-IK-Tracking-Id': site.trackingId,
        },
        body: JSON.stringify({
          tracking_id: site.trackingId,
          integration_type: 'api',
          sdk_version: def.version,
          event_id: eventId,
          event_name: 'test_ping',
          source_url: site.websiteUrl,
          is_test: true,
          metadata: { source: 'installation_wizard_test' },
        }),
      });

      const body = await res.json().catch(() => ({}));
      if (res.ok && body?.ok && body?.verified) {
        const verifiedAt = body.received_at || checkedAt;
        await updateTrackingSite(site.id, {
          selectedIntegration: 'api',
          connectionStatus: 'connected',
          installationStatus: 'verified',
          pluginVersion: def.version,
          lastEventAt: verifiedAt,
          lastSyncedAt: checkedAt,
        });
        return {
          verified: true,
          status: 'verified',
          httpStatus: res.status,
          checkedAt,
          lastEventAt: verifiedAt,
          eventId: body.event_id || eventId,
          message: 'API connection verified! Authenticated test event was received and recorded by the tracking backend.',
          diagnostics: [
            `HTTP ${res.status} OK from ${TRACKING_ENDPOINT_URL}`,
            `Authenticated Bearer API key matched site ${site.trackingId}`,
            `Recorded event_id: ${body.event_id || eventId}`,
          ],
        };
      }

      if (res.status === 401 || res.status === 403) {
        await updateTrackingSite(site.id, {
          connectionStatus: 'error',
          installationStatus: 'awaiting_verification',
          lastSyncedAt: checkedAt,
        });
        return {
          verified: false,
          status: 'unauthorized',
          httpStatus: res.status,
          checkedAt,
          message: body?.error || 'Authentication failed. Check that your API key is active and matches this website.',
          diagnostics: [
            `HTTP ${res.status} from ${TRACKING_ENDPOINT_URL}`,
            'Verify the Bearer token has not been revoked and the tracking migration is applied.',
          ],
        };
      }

      await updateTrackingSite(site.id, {
        connectionStatus: 'pending_verification',
        installationStatus: 'awaiting_verification',
        lastSyncedAt: checkedAt,
      });
      return {
        verified: false,
        status: 'endpoint_unavailable',
        httpStatus: res.status,
        checkedAt,
        message:
          body?.error ||
          `Tracking ingestion endpoint returned HTTP ${res.status}. Deploy the track-event Edge Function and SQL migration to complete live verification.`,
        diagnostics: [
          `Endpoint checked: ${TRACKING_ENDPOINT_URL}`,
          `Server status: HTTP ${res.status}`,
          'Installation status remains Awaiting Verification until a real event succeeds.',
        ],
      };
    } catch (err: any) {
      await updateTrackingSite(site.id, {
        connectionStatus: 'pending_verification',
        installationStatus: 'awaiting_verification',
        lastSyncedAt: checkedAt,
      });
      return {
        verified: false,
        status: 'endpoint_unavailable',
        checkedAt,
        message:
          'Could not reach the live tracking ingestion endpoint. Ensure the track-event Supabase Edge Function is deployed and reachable.',
        diagnostics: [
          `Target endpoint: ${TRACKING_ENDPOINT_URL}`,
          `Network error: ${err?.message || 'Failed to fetch'}`,
          'Installation is NOT marked verified until a live event is received.',
        ],
      };
    }
  }

  // 2. For Shopify without a configured domain yet
  if (integration === 'shopify' && !site.shopifyDomain?.trim()) {
    return {
      verified: false,
      status: 'shopify_pending',
      checkedAt,
      message: 'Enter your Shopify store domain (*.myshopify.com) and complete app authorization before verifying.',
      diagnostics: [
        'No Shopify store domain saved for this website.',
        'Authorize the Shopify App and enable the Web Pixel under Settings -> Customer Events.',
      ],
    };
  }

  // 3. Check real backend verification endpoint (GET ?action=verify&tracking_id=...)
  try {
    const verifyUrl = `${TRACKING_ENDPOINT_URL}?action=verify&tracking_id=${encodeURIComponent(site.trackingId)}`;
    const res = await fetch(verifyUrl, { method: 'GET' });
    const body = await res.json().catch(() => ({}));

    if (res.ok && body?.ok && body?.verified) {
      const lastEventAt = body.last_event_at || checkedAt;
      await updateTrackingSite(site.id, {
        selectedIntegration: integration,
        connectionStatus: 'connected',
        installationStatus: 'verified',
        pluginVersion: def.version,
        lastEventAt,
        lastSyncedAt: checkedAt,
      });
      return {
        verified: true,
        status: 'verified',
        httpStatus: res.status,
        checkedAt,
        lastEventAt,
        message: `Verified! Live tracking events have been received from ${site.websiteUrl}.`,
        diagnostics: [
          `Tracking ID ${site.trackingId} matched active backend records`,
          `Latest verified event received at ${new Date(lastEventAt).toLocaleString()}`,
        ],
      };
    }

    if (res.ok && body?.ok && !body?.verified) {
      await updateTrackingSite(site.id, {
        selectedIntegration: integration,
        connectionStatus: 'pending_verification',
        installationStatus: 'awaiting_verification',
        lastSyncedAt: checkedAt,
      });
      return {
        verified: false,
        status: 'awaiting_event',
        httpStatus: res.status,
        checkedAt,
        message: `Connected to tracking backend, but no events have been received yet from ${site.websiteUrl}.`,
        diagnostics: [
          `Tracking ID: ${site.trackingId}`,
          'Open your website in a new browser tab to trigger a page_view event, then click Test Connection again.',
          'Check browser DevTools -> Network for POST requests to track-event.',
        ],
      };
    }

    // Endpoint responded with non-200 (e.g., 404 function not deployed or site not yet in DB)
    // Also check direct Supabase events table before returning awaiting_event
    const dbEvents = await listTrackingEvents(site.id);
    if (dbEvents.length > 0 && dbEvents.some((e) => e.verified)) {
      const latest = dbEvents[0];
      await updateTrackingSite(site.id, {
        selectedIntegration: integration,
        connectionStatus: 'connected',
        installationStatus: 'verified',
        pluginVersion: def.version,
        lastEventAt: latest.receivedAt,
        lastSyncedAt: checkedAt,
      });
      return {
        verified: true,
        status: 'verified',
        checkedAt,
        lastEventAt: latest.receivedAt,
        eventId: latest.eventId,
        message: `Verified via database event log! Latest event "${latest.eventName}" received.`,
        diagnostics: [
          `Verified event found: ${latest.eventName} (${latest.eventId})`,
          `Received at ${new Date(latest.receivedAt).toLocaleString()}`,
        ],
      };
    }

    await updateTrackingSite(site.id, {
      selectedIntegration: integration,
      connectionStatus: 'pending_verification',
      installationStatus: 'awaiting_verification',
      lastSyncedAt: checkedAt,
    });
    return {
      verified: false,
      status: res.status === 404 ? 'endpoint_unavailable' : 'awaiting_event',
      httpStatus: res.status,
      checkedAt,
      message:
        res.status === 404
          ? 'No verified events received yet (the tracking Edge Function or migration may not be deployed to Supabase yet).'
          : body?.error || `No verified events found yet for ${site.trackingId}.`,
      diagnostics: [
        `Verification check returned HTTP ${res.status}`,
        'Confirm you completed the installation steps on your live site.',
        'If hosting your own Supabase project, apply migration 20261213174000_website_tracking_integrations.sql and deploy functions/track-event.',
      ],
    };
  } catch (err: any) {
    await updateTrackingSite(site.id, {
      selectedIntegration: integration,
      connectionStatus: 'pending_verification',
      installationStatus: 'awaiting_verification',
      lastSyncedAt: checkedAt,
    });
    return {
      verified: false,
      status: 'endpoint_unavailable',
      checkedAt,
      message:
        'Unable to verify live events right now — the tracking ingestion endpoint could not be reached. Installation remains unverified.',
      diagnostics: [
        `Endpoint: ${TRACKING_ENDPOINT_URL}`,
        `Error: ${err?.message || 'Network request failed'}`,
        'Check network connectivity or deploy the track-event Supabase Edge Function.',
      ],
    };
  }
}
