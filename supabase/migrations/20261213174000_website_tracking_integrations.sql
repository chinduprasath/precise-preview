-- Website Tracking & Integrations (Common backend across JS SDK, WordPress/WooCommerce, Shopify, and Server-Side API)

CREATE TABLE IF NOT EXISTS public.website_tracking_sites (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  website_name TEXT NOT NULL,
  website_url TEXT NOT NULL,
  tracking_id TEXT NOT NULL UNIQUE,
  selected_integration TEXT NOT NULL DEFAULT 'javascript_sdk'
    CHECK (selected_integration IN ('javascript_sdk', 'wordpress', 'shopify', 'api')),
  connection_status TEXT NOT NULL DEFAULT 'not_connected'
    CHECK (connection_status IN ('not_connected', 'pending_verification', 'connected', 'error', 'disconnected')),
  installation_status TEXT NOT NULL DEFAULT 'not_installed'
    CHECK (installation_status IN ('not_installed', 'in_progress', 'awaiting_verification', 'verified')),
  plugin_version TEXT,
  enabled_events JSONB NOT NULL DEFAULT '["page_view", "product_view", "add_to_cart", "initiate_checkout", "lead_submitted", "purchase"]'::jsonb,
  attribution_window_days INTEGER NOT NULL DEFAULT 30 CHECK (attribution_window_days BETWEEN 1 AND 90),
  referral_param TEXT NOT NULL DEFAULT 'ik_ref',
  shopify_domain TEXT,
  webhook_url TEXT,
  webhook_events JSONB NOT NULL DEFAULT '["purchase", "lead_submitted"]'::jsonb,
  last_event_at TIMESTAMPTZ,
  last_synced_at TIMESTAMPTZ,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_website_tracking_sites_user
  ON public.website_tracking_sites (business_user_id);

CREATE INDEX IF NOT EXISTS idx_website_tracking_sites_tracking_id
  ON public.website_tracking_sites (tracking_id);

-- Secure credentials table (stores only SHA-256 hash + masked prefix/last4; raw secret shown only once on creation)
CREATE TABLE IF NOT EXISTS public.website_tracking_credentials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES public.website_tracking_sites(id) ON DELETE CASCADE,
  business_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  credential_type TEXT NOT NULL
    CHECK (credential_type IN ('api_key', 'wp_connection_token', 'webhook_secret')),
  label TEXT NOT NULL DEFAULT 'Primary Credential',
  key_prefix TEXT NOT NULL,
  key_last4 TEXT NOT NULL,
  key_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'revoked')),
  last_used_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_website_tracking_credentials_site
  ON public.website_tracking_credentials (site_id, status);

-- Unified tracking event log shared across JS SDK, WordPress/WooCommerce, Shopify Web Pixel, and API integrations
CREATE TABLE IF NOT EXISTS public.website_tracking_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID NOT NULL REFERENCES public.website_tracking_sites(id) ON DELETE CASCADE,
  tracking_id TEXT NOT NULL,
  event_id TEXT NOT NULL,
  event_name TEXT NOT NULL,
  integration_type TEXT NOT NULL
    CHECK (integration_type IN ('javascript_sdk', 'wordpress', 'shopify', 'api')),
  source_url TEXT,
  campaign_ref TEXT,
  influencer_ref TEXT,
  event_value NUMERIC(12, 2),
  currency TEXT DEFAULT 'INR',
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_test BOOLEAN NOT NULL DEFAULT false,
  verified BOOLEAN NOT NULL DEFAULT true,
  received_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (site_id, event_id)
);

CREATE INDEX IF NOT EXISTS idx_website_tracking_events_site_time
  ON public.website_tracking_events (site_id, received_at DESC);

-- Enable Row Level Security
ALTER TABLE public.website_tracking_sites ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_tracking_credentials ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.website_tracking_events ENABLE ROW LEVEL SECURITY;

-- Policies for website_tracking_sites
DROP POLICY IF EXISTS "Business users manage own tracking sites" ON public.website_tracking_sites;
CREATE POLICY "Business users manage own tracking sites"
  ON public.website_tracking_sites
  FOR ALL
  USING (auth.uid() = business_user_id)
  WITH CHECK (auth.uid() = business_user_id);

-- Policies for website_tracking_credentials
DROP POLICY IF EXISTS "Business users manage own tracking credentials" ON public.website_tracking_credentials;
CREATE POLICY "Business users manage own tracking credentials"
  ON public.website_tracking_credentials
  FOR ALL
  USING (auth.uid() = business_user_id)
  WITH CHECK (auth.uid() = business_user_id);

-- Policies for website_tracking_events
DROP POLICY IF EXISTS "Business users view own tracking events" ON public.website_tracking_events;
CREATE POLICY "Business users view own tracking events"
  ON public.website_tracking_events
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.website_tracking_sites s
      WHERE s.id = website_tracking_events.site_id
        AND s.business_user_id = auth.uid()
    )
  );
