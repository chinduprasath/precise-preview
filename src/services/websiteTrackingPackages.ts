import {
  TRACKING_ENDPOINT_URL,
  WebsiteTrackingSite,
} from '@/types/websiteTracking';
import { createZipBlob, triggerBlobDownload } from '@/utils/zipBuilder';

export const getJsSdkScriptSnippet = (site: WebsiteTrackingSite): string => {
  const eventsJson = JSON.stringify(site.enabledEvents);
  return `<!-- InfluencerKonnect Website Tracking SDK (v1.4.0) -->
<script>
  (function(w, d, s, id, cfg) {
    w.ikTrackingConfig = cfg;
    w.ikQueue = w.ikQueue || [];
    w.ikTrack = w.ikTrack || function(eventName, payload) {
      w.ikQueue.push({ eventName: eventName, payload: payload || {}, ts: Date.now() });
      if (w.__ikSend) w.__ikSend(eventName, payload || {});
    };
    w.__ikSend = function(eventName, payload) {
      var params = new URLSearchParams(w.location.search);
      var ref = params.get(cfg.referralParam) || w.localStorage.getItem('ik_ref') || null;
      if (params.get(cfg.referralParam)) {
        try { w.localStorage.setItem('ik_ref', params.get(cfg.referralParam)); } catch (e) {}
      }
      var body = JSON.stringify({
        tracking_id: cfg.trackingId,
        integration_type: 'javascript_sdk',
        sdk_version: 'v1.4.0',
        event_id: 'evt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8),
        event_name: eventName,
        source_url: w.location.href,
        influencer_ref: ref,
        campaign_ref: params.get('utm_campaign') || null,
        value: typeof payload.value === 'number' ? payload.value : undefined,
        currency: payload.currency || 'INR',
        metadata: payload
      });
      if (navigator.sendBeacon) {
        navigator.sendBeacon(cfg.endpoint, new Blob([body], { type: 'application/json' }));
      } else {
        fetch(cfg.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: body, keepalive: true });
      }
    };
    if (cfg.enabledEvents.indexOf('page_view') !== -1) {
      w.ikTrack('page_view', { title: d.title, path: w.location.pathname });
    }
  })(window, document, 'script', 'ik-tracker-sdk', {
    trackingId: '${site.trackingId}',
    endpoint: '${TRACKING_ENDPOINT_URL}',
    referralParam: '${site.referralParam || 'ik_ref'}',
    attributionWindowDays: ${site.attributionWindowDays || 30},
    enabledEvents: ${eventsJson}
  });
</script>`;
};

export const getJsSdkConversionSnippets = (site: WebsiteTrackingSite) => ({
  purchase: `// Call on your Order Confirmation / Thank-You page
window.ikTrack('purchase', {
  order_id: 'ORD-10294',
  value: 2499,
  currency: 'INR',
  coupon_code: 'CREATOR10',
  items: [{ sku: 'SKU-01', name: 'Summer Essentials Kit', quantity: 1, price: 2499 }]
});`,
  lead: `// Call after a lead, enquiry, or signup form succeeds
window.ikTrack('lead_submitted', {
  form_name: 'Product Demo Request',
  lead_source: 'influencer_landing_page'
});`,
  addToCart: `// Call when a visitor adds a product to cart
window.ikTrack('add_to_cart', {
  product_id: 'SKU-01',
  product_name: 'Summer Essentials Kit',
  value: 2499,
  currency: 'INR'
});`,
  trackingId: site.trackingId,
});

export function downloadJavaScriptSdkPackage(site: WebsiteTrackingSite): string {
  const filename = `influencerkonnect-js-sdk-v1.4.0-${site.trackingId.toLowerCase()}.zip`;
  const trackerSource = `/**
 * InfluencerKonnect JavaScript Tracking SDK v1.4.0
 * Website: ${site.websiteName} (${site.websiteUrl})
 * Tracking ID: ${site.trackingId}
 */
(function (global) {
  'use strict';

  var DEFAULT_CONFIG = {
    trackingId: '${site.trackingId}',
    endpoint: '${TRACKING_ENDPOINT_URL}',
    referralParam: '${site.referralParam || 'ik_ref'}',
    attributionWindowDays: ${site.attributionWindowDays || 30},
    enabledEvents: ${JSON.stringify(site.enabledEvents)}
  };

  var config = Object.assign({}, DEFAULT_CONFIG, global.ikTrackingConfig || {});

  function getStoredRef() {
    try {
      var raw = global.localStorage.getItem('ik_attribution_ref');
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      if (parsed.expiresAt && Date.now() > parsed.expiresAt) {
        global.localStorage.removeItem('ik_attribution_ref');
        return null;
      }
      return parsed.ref || null;
    } catch (e) {
      return null;
    }
  }

  function captureReferralFromUrl() {
    try {
      var params = new URLSearchParams(global.location.search);
      var ref = params.get(config.referralParam);
      if (ref) {
        var ttlMs = (config.attributionWindowDays || 30) * 86400 * 1000;
        global.localStorage.setItem(
          'ik_attribution_ref',
          JSON.stringify({ ref: ref, expiresAt: Date.now() + ttlMs })
        );
        return ref;
      }
    } catch (e) {}
    return getStoredRef();
  }

  function sendEvent(eventName, properties) {
    if (!eventName || !config.trackingId) return Promise.resolve({ skipped: true });
    var props = properties || {};
    var params = new URLSearchParams(global.location.search);
    var influencerRef = props.influencer_ref || captureReferralFromUrl();
    var payload = {
      tracking_id: config.trackingId,
      integration_type: 'javascript_sdk',
      sdk_version: 'v1.4.0',
      event_id: props.event_id || ('evt_' + Date.now() + '_' + Math.random().toString(36).slice(2, 9)),
      event_name: eventName,
      source_url: global.location.href,
      influencer_ref: influencerRef,
      campaign_ref: props.campaign_ref || params.get('utm_campaign') || null,
      value: typeof props.value === 'number' ? props.value : undefined,
      currency: props.currency || 'INR',
      metadata: props
    };

    return fetch(config.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-IK-Tracking-Id': config.trackingId
      },
      body: JSON.stringify(payload),
      keepalive: true
    }).then(function (res) {
      return res.json().catch(function () { return { ok: res.ok }; });
    });
  }

  global.ikTrack = sendEvent;
  global.InfluencerKonnectSDK = {
    version: 'v1.4.0',
    config: config,
    track: sendEvent,
    getAttributionRef: captureReferralFromUrl
  };

  captureReferralFromUrl();
  if (config.enabledEvents.indexOf('page_view') !== -1) {
    sendEvent('page_view', { title: document.title, path: global.location.pathname });
  }
})(window);
`;

  const exampleHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>InfluencerKonnect SDK Test — ${site.websiteName}</title>
  <script defer src="./ik-tracker.js"></script>
</head>
<body>
  <h1>InfluencerKonnect SDK Integration Example</h1>
  <p>Tracking ID: <strong>${site.trackingId}</strong></p>
  <button onclick="window.ikTrack('lead_submitted', { form_name: 'Demo Form' })">Send Lead Event</button>
  <button onclick="window.ikTrack('purchase', { order_id: 'ORD-1001', value: 1499, currency: 'INR' })">Send Purchase Event</button>
</body>
</html>
`;

  const readme = `# InfluencerKonnect JavaScript SDK (v1.4.0)

Website: ${site.websiteName}
Website URL: ${site.websiteUrl}
Tracking ID: ${site.trackingId}
Ingestion Endpoint: ${TRACKING_ENDPOINT_URL}

## Quick Installation
1. Host \`ik-tracker.js\` on your web server or paste the inline script from the InfluencerKonnect Installation Wizard into your site's \`<head>\`.
2. Verify \`page_view\` fires on load.
3. Call \`window.ikTrack('purchase', { order_id, value, currency })\` on order confirmation pages.
4. Click **Test Connection** inside InfluencerKonnect Website Tracking to verify live event reception.
`;

  const blob = createZipBlob([
    { path: 'influencerkonnect-js-sdk/ik-tracker.js', content: trackerSource },
    { path: 'influencerkonnect-js-sdk/example.html', content: exampleHtml },
    { path: 'influencerkonnect-js-sdk/README.md', content: readme },
  ]);
  triggerBlobDownload(blob, filename);
  return filename;
}

export function downloadWordPressPluginPackage(site: WebsiteTrackingSite): string {
  const filename = `influencerkonnect-tracking-v1.4.0.zip`;

  const phpPlugin = `<?php
/**
 * Plugin Name: InfluencerKonnect Conversion Tracking
 * Plugin URI: https://influencerkonnect.com
 * Description: Connects WordPress and WooCommerce sites to InfluencerKonnect for creator attribution, referral tracking, and verified conversion events.
 * Version: 1.4.0
 * Author: InfluencerKonnect
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * License: GPLv2 or later
 */

if ( ! defined( 'ABSPATH' ) ) {
    exit;
}

define( 'IK_TRACKING_VERSION', '1.4.0' );
define( 'IK_TRACKING_DEFAULT_ENDPOINT', '${TRACKING_ENDPOINT_URL}' );

class InfluencerKonnect_Tracking_Plugin {

    public function __construct() {
        add_action( 'admin_menu', array( $this, 'register_settings_page' ) );
        add_action( 'admin_init', array( $this, 'register_settings' ) );
        add_action( 'wp_enqueue_scripts', array( $this, 'enqueue_tracker_script' ) );

        // WooCommerce automatic conversion hooks
        add_action( 'woocommerce_after_single_product', array( $this, 'track_woo_product_view' ) );
        add_action( 'woocommerce_before_checkout_form', array( $this, 'track_woo_checkout' ) );
        add_action( 'woocommerce_thankyou', array( $this, 'track_woo_purchase' ), 10, 1 );
    }

    public function register_settings_page() {
        add_options_page(
            'InfluencerKonnect Tracking',
            'InfluencerKonnect',
            'manage_options',
            'influencerkonnect-tracking',
            array( $this, 'render_settings_page' )
        );
    }

    public function register_settings() {
        register_setting( 'ik_tracking_options', 'ik_tracking_id', array( 'sanitize_callback' => 'sanitize_text_field' ) );
        register_setting( 'ik_tracking_options', 'ik_connection_token', array( 'sanitize_callback' => 'sanitize_text_field' ) );
        register_setting( 'ik_tracking_options', 'ik_referral_param', array( 'sanitize_callback' => 'sanitize_text_field' ) );
        register_setting( 'ik_tracking_options', 'ik_enabled_events', array( 'sanitize_callback' => 'sanitize_text_field' ) );
    }

    public function render_settings_page() {
        $tracking_id = get_option( 'ik_tracking_id', '${site.trackingId}' );
        $token = get_option( 'ik_connection_token', '' );
        $ref_param = get_option( 'ik_referral_param', '${site.referralParam || 'ik_ref'}' );
        $enabled_events = get_option( 'ik_enabled_events', '${site.enabledEvents.join(',')}' );
        ?>
        <div class="wrap">
            <h1>InfluencerKonnect Website Tracking (v<?php echo esc_html( IK_TRACKING_VERSION ); ?>)</h1>
            <p>Connect your WordPress / WooCommerce site to InfluencerKonnect using your Website Tracking ID and secure Connection Token.</p>
            <form method="post" action="options.php">
                <?php settings_fields( 'ik_tracking_options' ); ?>
                <table class="form-table" role="presentation">
                    <tr>
                        <th scope="row"><label for="ik_tracking_id">Website Tracking ID</label></th>
                        <td><input name="ik_tracking_id" id="ik_tracking_id" type="text" value="<?php echo esc_attr( $tracking_id ); ?>" class="regular-text" required /></td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="ik_connection_token">Website Connection Token</label></th>
                        <td><input name="ik_connection_token" id="ik_connection_token" type="password" value="<?php echo esc_attr( $token ); ?>" class="regular-text" autocomplete="off" /></td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="ik_referral_param">Referral Query Parameter</label></th>
                        <td><input name="ik_referral_param" id="ik_referral_param" type="text" value="<?php echo esc_attr( $ref_param ); ?>" class="regular-text" /></td>
                    </tr>
                    <tr>
                        <th scope="row"><label for="ik_enabled_events">Enabled Events (comma-separated)</label></th>
                        <td><input name="ik_enabled_events" id="ik_enabled_events" type="text" value="<?php echo esc_attr( $enabled_events ); ?>" class="large-text" /></td>
                    </tr>
                </table>
                <?php submit_button( 'Save & Connect Website' ); ?>
            </form>
        </div>
        <?php
    }

    public function enqueue_tracker_script() {
        $tracking_id = get_option( 'ik_tracking_id', '${site.trackingId}' );
        if ( empty( $tracking_id ) ) {
            return;
        }
        wp_enqueue_script(
            'ik-wp-tracker',
            plugin_dir_url( __FILE__ ) . 'assets/ik-wp-tracker.js',
            array(),
            IK_TRACKING_VERSION,
            true
        );
        wp_localize_script( 'ik-wp-tracker', 'ikWpConfig', array(
            'trackingId'    => $tracking_id,
            'endpoint'      => IK_TRACKING_DEFAULT_ENDPOINT,
            'referralParam' => get_option( 'ik_referral_param', '${site.referralParam || 'ik_ref'}' ),
            'enabledEvents' => array_map( 'trim', explode( ',', get_option( 'ik_enabled_events', '${site.enabledEvents.join(',')}' ) ) ),
            'pluginVersion' => IK_TRACKING_VERSION,
        ) );
    }

    public function track_woo_product_view() {
        global $product;
        if ( ! $product ) return;
        $data = wp_json_encode( array(
            'product_id' => $product->get_id(),
            'product_name' => $product->get_name(),
            'value' => (float) $product->get_price(),
            'currency' => get_woocommerce_currency(),
        ) );
        echo '<script>window.addEventListener("load",function(){if(window.ikWpTrack)window.ikWpTrack("product_view",' . $data . ');});</script>';
    }

    public function track_woo_checkout() {
        if ( ! function_exists( 'WC' ) || ! WC()->cart ) return;
        $data = wp_json_encode( array(
            'value' => (float) WC()->cart->total,
            'currency' => get_woocommerce_currency(),
            'item_count' => WC()->cart->get_cart_contents_count(),
        ) );
        echo '<script>window.addEventListener("load",function(){if(window.ikWpTrack)window.ikWpTrack("initiate_checkout",' . $data . ');});</script>';
    }

    public function track_woo_purchase( $order_id ) {
        if ( ! $order_id || ! function_exists( 'wc_get_order' ) ) return;
        $order = wc_get_order( $order_id );
        if ( ! $order ) return;
        $data = wp_json_encode( array(
            'event_id' => 'woo_order_' . $order->get_id(),
            'order_id' => (string) $order->get_order_number(),
            'value' => (float) $order->get_total(),
            'currency' => $order->get_currency(),
            'coupons' => $order->get_coupon_codes(),
        ) );
        echo '<script>window.addEventListener("load",function(){if(window.ikWpTrack)window.ikWpTrack("purchase",' . $data . ');});</script>';
    }
}

new InfluencerKonnect_Tracking_Plugin();
`;

  const wpJs = `(function (w) {
  'use strict';
  var cfg = w.ikWpConfig || {};
  if (!cfg.trackingId || !cfg.endpoint) return;

  function getRef() {
    var params = new URLSearchParams(w.location.search);
    var ref = params.get(cfg.referralParam || 'ik_ref');
    if (ref) {
      try { w.localStorage.setItem('ik_ref', ref); } catch (e) {}
      return ref;
    }
    try { return w.localStorage.getItem('ik_ref'); } catch (e) { return null; }
  }

  w.ikWpTrack = function (eventName, properties) {
    var props = properties || {};
    var body = JSON.stringify({
      tracking_id: cfg.trackingId,
      integration_type: 'wordpress',
      sdk_version: 'wp-' + (cfg.pluginVersion || '1.4.0'),
      event_id: props.event_id || ('wp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)),
      event_name: eventName,
      source_url: w.location.href,
      influencer_ref: getRef(),
      value: typeof props.value === 'number' ? props.value : undefined,
      currency: props.currency || 'INR',
      metadata: props
    });
    fetch(cfg.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-IK-Tracking-Id': cfg.trackingId },
      body: body,
      keepalive: true
    }).catch(function () {});
  };

  if (Array.isArray(cfg.enabledEvents) && cfg.enabledEvents.indexOf('page_view') !== -1) {
    w.ikWpTrack('page_view', { title: document.title });
  }
})(window);
`;

  const wpReadme = `=== InfluencerKonnect Conversion Tracking ===
Contributors: influencerkonnect
Requires at least: 6.0
Tested up to: 6.7
Requires PHP: 7.4
Stable tag: 1.4.0
License: GPLv2 or later

Track influencer referrals, WooCommerce add-to-cart, checkout, and completed purchases directly inside InfluencerKonnect.

== Installation ==
1. Upload the ZIP file via WordPress Admin -> Plugins -> Add New -> Upload Plugin.
2. Activate the plugin.
3. Open Settings -> InfluencerKonnect.
4. Confirm your Website Tracking ID (${site.trackingId}) and paste your secure Website Connection Token from the InfluencerKonnect wizard.
5. Click Save & Connect Website, then run Test Connection in InfluencerKonnect.
`;

  const blob = createZipBlob([
    { path: 'influencerkonnect-tracking/influencerkonnect-tracking.php', content: phpPlugin },
    { path: 'influencerkonnect-tracking/assets/ik-wp-tracker.js', content: wpJs },
    { path: 'influencerkonnect-tracking/readme.txt', content: wpReadme },
  ]);
  triggerBlobDownload(blob, filename);
  return filename;
}

export const getShopifyInstallUrl = (shopifyDomain: string, site: WebsiteTrackingSite): string => {
  const cleanShop = shopifyDomain
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '');
  const clientId = (import.meta as any).env?.VITE_SHOPIFY_APP_CLIENT_ID || '';
  const redirectUri = encodeURIComponent(
    `${window.location.origin}/business/website-tracking/install/shopify?siteId=${site.id}&shop=${encodeURIComponent(cleanShop)}`
  );
  if (clientId && cleanShop.endsWith('.myshopify.com')) {
    const scopes = 'read_orders,write_pixels,read_customer_events';
    return `https://${cleanShop}/admin/oauth/authorize?client_id=${encodeURIComponent(clientId)}&scope=${encodeURIComponent(scopes)}&redirect_uri=${redirectUri}&state=${encodeURIComponent(site.trackingId)}`;
  }
  // Fallback to Shopify Admin Custom Pixels / App Install entry for the merchant's store
  if (cleanShop.endsWith('.myshopify.com')) {
    return `https://${cleanShop}/admin/settings/customer_events`;
  }
  return `https://apps.shopify.com/search?q=InfluencerKonnect`;
};

export const getShopifyWebPixelSnippet = (site: WebsiteTrackingSite): string => {
  return `// Shopify Customer Events -> Custom / App Web Pixel (v1.2.0)
// Tracking ID: ${site.trackingId}
const IK_CONFIG = {
  trackingId: '${site.trackingId}',
  endpoint: '${TRACKING_ENDPOINT_URL}',
  referralParam: '${site.referralParam || 'ik_ref'}'
};

function sendIKEvent(eventName, sourceUrl, extra) {
  fetch(IK_CONFIG.endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-IK-Tracking-Id': IK_CONFIG.trackingId },
    body: JSON.stringify({
      tracking_id: IK_CONFIG.trackingId,
      integration_type: 'shopify',
      sdk_version: 'shopify-pixel-v1.2.0',
      event_id: (extra && extra.event_id) || ('shp_' + Date.now() + '_' + Math.random().toString(36).slice(2, 8)),
      event_name: eventName,
      source_url: sourceUrl,
      value: extra && typeof extra.value === 'number' ? extra.value : undefined,
      currency: (extra && extra.currency) || 'INR',
      metadata: extra || {}
    }),
    keepalive: true
  });
}

analytics.subscribe('page_viewed', (event) => {
  sendIKEvent('page_view', event.context.document.location.href, {});
});

analytics.subscribe('product_added_to_cart', (event) => {
  const line = event.data?.cartLine;
  sendIKEvent('add_to_cart', event.context.document.location.href, {
    product_name: line?.merchandise?.product?.title,
    value: Number(line?.cost?.totalAmount?.amount || 0),
    currency: line?.cost?.totalAmount?.currencyCode || 'INR'
  });
});

analytics.subscribe('checkout_completed', (event) => {
  const checkout = event.data?.checkout;
  sendIKEvent('purchase', event.context.document.location.href, {
    event_id: 'shp_order_' + (checkout?.order?.id || Date.now()),
    order_id: checkout?.order?.id,
    value: Number(checkout?.totalPrice?.amount || 0),
    currency: checkout?.currencyCode || 'INR'
  });
});`;
};

export const getApiCodeExamples = (site: WebsiteTrackingSite, apiKeyPlaceholder = 'ik_live_YOUR_API_KEY') => ({
  curl: `curl -X POST "${TRACKING_ENDPOINT_URL}" \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${apiKeyPlaceholder}" \\
  -H "X-IK-Tracking-Id: ${site.trackingId}" \\
  -d '{
    "tracking_id": "${site.trackingId}",
    "integration_type": "api",
    "sdk_version": "api-v1",
    "event_id": "order_10294_completed",
    "event_name": "purchase",
    "source_url": "${site.websiteUrl}/checkout/success",
    "influencer_ref": "creator_akash",
    "campaign_ref": "summer_launch_2026",
    "value": 4999,
    "currency": "INR",
    "metadata": {
      "order_id": "ORD-10294",
      "plan": "Annual Course Bundle"
    }
  }'`,
  node: `// Node.js (Fetch / Express / Next.js Route Handler)
const response = await fetch('${TRACKING_ENDPOINT_URL}', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': \`Bearer \${process.env.IK_API_KEY}\`,
    'X-IK-Tracking-Id': '${site.trackingId}',
  },
  body: JSON.stringify({
    tracking_id: '${site.trackingId}',
    integration_type: 'api',
    sdk_version: 'api-v1',
    event_id: \`order_\${order.id}\`, // Idempotent deduplication key
    event_name: 'purchase',
    source_url: '${site.websiteUrl}/thank-you',
    influencer_ref: order.influencerRef,
    value: Number(order.total),
    currency: order.currency || 'INR',
    metadata: { order_id: order.id }
  }),
});
const result = await response.json();`,
  python: `# Python (requests)
import os, requests

resp = requests.post(
    "${TRACKING_ENDPOINT_URL}",
    headers={
        "Content-Type": "application/json",
        "Authorization": f"Bearer {os.environ['IK_API_KEY']}",
        "X-IK-Tracking-Id": "${site.trackingId}",
    },
    json={
        "tracking_id": "${site.trackingId}",
        "integration_type": "api",
        "sdk_version": "api-v1",
        "event_id": "crm_lead_98421",
        "event_name": "lead_submitted",
        "source_url": "${site.websiteUrl}/demo",
        "influencer_ref": "creator_priya",
        "metadata": {"crm_stage": "qualified_lead"},
    },
    timeout=10,
)
resp.raise_for_status()`,
  php: `<?php
// PHP (cURL) — CRM / Course Platform Backend
$ch = curl_init('${TRACKING_ENDPOINT_URL}');
curl_setopt_array($ch, [
    CURLOPT_POST => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER => [
        'Content-Type: application/json',
        'Authorization: Bearer ' . getenv('IK_API_KEY'),
        'X-IK-Tracking-Id: ${site.trackingId}',
    ],
    CURLOPT_POSTFIELDS => json_encode([
        'tracking_id' => '${site.trackingId}',
        'integration_type' => 'api',
        'sdk_version' => 'api-v1',
        'event_id' => 'enrollment_5512',
        'event_name' => 'purchase',
        'value' => 2999,
        'currency' => 'INR',
    ]),
]);
$response = curl_exec($ch);
curl_close($ch);`,
});

export const getWebhookVerificationSnippet = (): string => `// Verify outbound InfluencerKonnect webhook signatures (Node.js)
import crypto from 'crypto';

export function verifyIkWebhook(rawBody, signatureHeader, webhookSecret) {
  const expected = crypto
    .createHmac('sha256', webhookSecret)
    .update(rawBody, 'utf8')
    .digest('hex');
  return crypto.timingSafeEqual(
    Buffer.from(signatureHeader || '', 'utf8'),
    Buffer.from(expected, 'utf8')
  );
}`;
