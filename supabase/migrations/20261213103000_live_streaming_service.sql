-- ============================================================================
-- Live Streaming Service — Influencer Pricing & Order Workflow Schema + RLS
-- Extends existing Orders / Influencer Services without duplicating marketplaces.
-- Never stores social media passwords. Ready for third-party stream providers.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- 1. INFLUENCER LIVE STREAMING SERVICES CONFIGURATION
CREATE TABLE IF NOT EXISTS public.influencer_live_stream_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  service_key text NOT NULL CHECK (service_key IN (
    'instagram_live',
    'youtube_live',
    'facebook_live',
    'collaborative_live',
    'multi_influencer_live',
    'product_promotion_live',
    'offline_studio_live'
  )),
  service_name text NOT NULL,
  platform text NOT NULL,
  default_format text NOT NULL,
  session_duration_minutes integer NOT NULL DEFAULT 30 CHECK (session_duration_minutes > 0),
  base_price numeric NOT NULL DEFAULT 2500 CHECK (base_price >= 0),
  extra_duration_charge numeric NOT NULL DEFAULT 0 CHECK (extra_duration_charge >= 0),
  extra_duration_unit_minutes integer NOT NULL DEFAULT 15 CHECK (extra_duration_unit_minutes > 0),
  availability_status text NOT NULL DEFAULT 'available' CHECK (availability_status IN ('available', 'limited', 'busy', 'unavailable')),
  is_enabled boolean NOT NULL DEFAULT true,
  included_features text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_influencer_live_service_key UNIQUE (influencer_id, service_key)
);

CREATE INDEX IF NOT EXISTS idx_inf_live_services_inf
  ON public.influencer_live_stream_services (influencer_id, is_enabled);

DROP TRIGGER IF EXISTS trg_inf_live_services_updated_at ON public.influencer_live_stream_services;
CREATE TRIGGER trg_inf_live_services_updated_at
  BEFORE UPDATE ON public.influencer_live_stream_services
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 2. LIVE STREAMING ORDERS (Linked to workflow & future streaming providers)
CREATE TABLE IF NOT EXISTS public.live_streaming_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE DEFAULT ('LIVE-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  business_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  influencer_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  service_key text NOT NULL,
  service_name text NOT NULL,
  status text NOT NULL DEFAULT 'pending_influencer_acceptance' CHECK (status IN (
    'draft',
    'pending_influencer_acceptance',
    'accepted',
    'rejected',
    'schedule_proposed',
    'stream_ready',
    'completed',
    'cancelled'
  )),
  streaming_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  participants_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  products jsonb NOT NULL DEFAULT '[]'::jsonb,
  advertisements jsonb NOT NULL DEFAULT '{}'::jsonb,
  interactive_features text[] NOT NULL DEFAULT '{}',
  additional_requirements jsonb NOT NULL DEFAULT '{}'::jsonb,
  pricing_breakdown jsonb NOT NULL DEFAULT '{}'::jsonb,
  total_amount numeric NOT NULL DEFAULT 0 CHECK (total_amount >= 0),
  -- Influencer post-acceptance fields (no social passwords ever collected)
  live_stream_url text,
  proposed_date text,
  proposed_time text,
  schedule_change_note text,
  business_confirmed_stream boolean NOT NULL DEFAULT false,
  recording_url text,
  completion_evidence_notes text,
  completed_at timestamptz,
  -- Extensible third-party streaming provider fields (StreamYard / Restream / Agora / etc.)
  streaming_provider text,
  streaming_provider_metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_live_stream_orders_biz
  ON public.live_streaming_orders (business_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_live_stream_orders_inf
  ON public.live_streaming_orders (influencer_user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_live_stream_orders_updated_at ON public.live_streaming_orders;
CREATE TRIGGER trg_live_stream_orders_updated_at
  BEFORE UPDATE ON public.live_streaming_orders
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 3. RLS & GRANTS
GRANT SELECT ON public.influencer_live_stream_services TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.influencer_live_stream_services TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.live_streaming_orders TO authenticated;

ALTER TABLE public.influencer_live_stream_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.live_streaming_orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public view enabled live stream services" ON public.influencer_live_stream_services;
CREATE POLICY "Public view enabled live stream services"
  ON public.influencer_live_stream_services FOR SELECT TO anon, authenticated
  USING (is_enabled = true OR auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers manage own live stream services" ON public.influencer_live_stream_services;
CREATE POLICY "Influencers manage own live stream services"
  ON public.influencer_live_stream_services FOR ALL TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Participants view own live streaming orders" ON public.live_streaming_orders;
CREATE POLICY "Participants view own live streaming orders"
  ON public.live_streaming_orders FOR SELECT TO authenticated
  USING (
    auth.uid() = business_user_id
    OR auth.uid() = influencer_user_id
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Businesses create live streaming orders" ON public.live_streaming_orders;
CREATE POLICY "Businesses create live streaming orders"
  ON public.live_streaming_orders FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = business_user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Participants update own live streaming orders" ON public.live_streaming_orders;
CREATE POLICY "Participants update own live streaming orders"
  ON public.live_streaming_orders FOR UPDATE TO authenticated
  USING (
    auth.uid() = business_user_id
    OR auth.uid() = influencer_user_id
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    auth.uid() = business_user_id
    OR auth.uid() = influencer_user_id
    OR public.is_admin(auth.uid())
  );
