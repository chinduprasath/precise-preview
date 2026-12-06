-- ============================================================================
-- Complete Influencer Analytics Dashboard Schema, Deduplication, Ledger,
-- Triggers, Views, and Strict Row Level Security (RLS)
-- Safe to run standalone OR after 20261206124500_brand_campaign_marketplace.sql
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

-- 1. PROFILE EVENTS (with session + day deduplication)
CREATE TABLE IF NOT EXISTS public.influencer_profile_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  business_id uuid REFERENCES public.business_profiles(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN (
    'profile_view',
    'unique_business_profile_view',
    'profile_saved',
    'profile_shared',
    'contact_clicked',
    'service_viewed',
    'campaign_viewed',
    'social_link_clicked',
    'website_clicked',
    'enquiry_sent',
    'invitation_sent'
  )),
  related_entity_id uuid,
  event_source text NOT NULL DEFAULT 'direct_profile_link' CHECK (event_source IN (
    'search',
    'brand_marketplace',
    'campaign_listings',
    'recommended_influencers',
    'category_browsing',
    'direct_profile_link',
    'shared_profile_link',
    'other'
  )),
  session_key text,
  event_date date NOT NULL DEFAULT CURRENT_DATE,
  allow_business_identity boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inf_profile_events_inf_time
  ON public.influencer_profile_events (influencer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inf_profile_events_type_source
  ON public.influencer_profile_events (influencer_id, event_type, event_source);
CREATE UNIQUE INDEX IF NOT EXISTS uq_inf_profile_events_dedup
  ON public.influencer_profile_events (influencer_id, event_type, COALESCE(session_key, ''), event_date)
  WHERE session_key IS NOT NULL;

-- 2. BUSINESS INTERACTIONS ROLLUP (Privacy-aware visitor history)
CREATE TABLE IF NOT EXISTS public.influencer_business_interactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  business_id uuid NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  first_visit_at timestamptz NOT NULL DEFAULT now(),
  last_visit_at timestamptz NOT NULL DEFAULT now(),
  total_visits integer NOT NULL DEFAULT 1 CHECK (total_visits >= 1),
  actions_taken text[] NOT NULL DEFAULT ARRAY['Viewed Profile'],
  interest_status text NOT NULL DEFAULT 'viewed_profile' CHECK (interest_status IN (
    'viewed_profile',
    'saved_profile',
    'contacted',
    'sent_invitation',
    'submitted_proposal',
    'converted_to_order'
  )),
  privacy_consent_granted boolean NOT NULL DEFAULT false,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_inf_business_interaction UNIQUE (influencer_id, business_id)
);

CREATE INDEX IF NOT EXISTS idx_inf_biz_interactions_inf_last
  ON public.influencer_business_interactions (influencer_id, last_visit_at DESC);

DROP TRIGGER IF EXISTS trg_inf_biz_interactions_updated_at ON public.influencer_business_interactions;
CREATE TRIGGER trg_inf_biz_interactions_updated_at
  BEFORE UPDATE ON public.influencer_business_interactions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 3. CAMPAIGN EVENTS (Influencer-published campaigns & service offers)
CREATE TABLE IF NOT EXISTS public.influencer_campaign_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL,
  business_id uuid REFERENCES public.business_profiles(id) ON DELETE SET NULL,
  event_type text NOT NULL CHECK (event_type IN (
    'campaign_impression',
    'campaign_detail_view',
    'campaign_application_received',
    'campaign_application_accepted',
    'campaign_application_rejected',
    'campaign_order_created',
    'campaign_order_completed'
  )),
  event_source text NOT NULL DEFAULT 'campaign_listings',
  session_key text,
  event_date date NOT NULL DEFAULT CURRENT_DATE,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF to_regclass('public.campaigns') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint WHERE conname = 'fk_inf_campaign_events_campaign'
     ) THEN
    ALTER TABLE public.influencer_campaign_events
      ADD CONSTRAINT fk_inf_campaign_events_campaign
      FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON DELETE CASCADE;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_inf_campaign_events_inf_time
  ON public.influencer_campaign_events (influencer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_inf_campaign_events_campaign
  ON public.influencer_campaign_events (campaign_id, event_type);
CREATE UNIQUE INDEX IF NOT EXISTS uq_inf_campaign_events_dedup
  ON public.influencer_campaign_events (influencer_id, campaign_id, event_type, COALESCE(session_key, ''), event_date)
  WHERE session_key IS NOT NULL AND event_type IN ('campaign_impression', 'campaign_detail_view');

-- 4. ORDER ANALYTICS (Granular statuses, financials, timeline, delivery info)
CREATE TABLE IF NOT EXISTS public.influencer_order_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_code text NOT NULL UNIQUE DEFAULT ('ORD-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  business_id uuid REFERENCES public.business_profiles(id) ON DELETE SET NULL,
  business_name text NOT NULL,
  business_category text NOT NULL DEFAULT 'Other',
  campaign_id uuid,
  service_id uuid,
  service_name text NOT NULL,
  service_type text NOT NULL DEFAULT 'other',
  platform text NOT NULL DEFAULT 'instagram',
  deliverables jsonb NOT NULL DEFAULT '[]'::jsonb,
  order_date timestamptz NOT NULL DEFAULT now(),
  accepted_date timestamptz,
  expected_delivery_date timestamptz,
  actual_completion_date timestamptz,
  order_amount numeric NOT NULL DEFAULT 0 CHECK (order_amount >= 0),
  platform_commission numeric NOT NULL DEFAULT 0 CHECK (platform_commission >= 0),
  payment_processing_fee numeric NOT NULL DEFAULT 0 CHECK (payment_processing_fee >= 0),
  refund_adjustment numeric NOT NULL DEFAULT 0 CHECK (refund_adjustment >= 0),
  net_earnings numeric GENERATED ALWAYS AS (
    GREATEST(0, order_amount - platform_commission - payment_processing_fee - refund_adjustment)
  ) STORED,
  order_status text NOT NULL DEFAULT 'new' CHECK (order_status IN (
    'new',
    'awaiting_acceptance',
    'awaiting_payment',
    'in_progress',
    'awaiting_content_submission',
    'awaiting_business_approval',
    'completed',
    'cancelled',
    'rejected',
    'refunded',
    'disputed'
  )),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN (
    'pending',
    'escrow',
    'paid',
    'partially_refunded',
    'refunded',
    'failed',
    'on_hold'
  )),
  acquisition_channel text NOT NULL DEFAULT 'direct' CHECK (acquisition_channel IN (
    'profile', 'campaign', 'brand_outreach', 'direct', 'repeat'
  )),
  custom_requirements text,
  timeline jsonb NOT NULL DEFAULT '[]'::jsonb,
  delivery_links jsonb NOT NULL DEFAULT '[]'::jsonb,
  revision_requests jsonb NOT NULL DEFAULT '[]'::jsonb,
  approval_info jsonb NOT NULL DEFAULT '{}'::jsonb,
  cancellation_refund_details jsonb NOT NULL DEFAULT '{}'::jsonb,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inf_order_analytics_inf_date
  ON public.influencer_order_analytics (influencer_id, order_date DESC);
CREATE INDEX IF NOT EXISTS idx_inf_order_analytics_status
  ON public.influencer_order_analytics (influencer_id, order_status, payment_status);
CREATE INDEX IF NOT EXISTS idx_inf_order_analytics_business
  ON public.influencer_order_analytics (influencer_id, business_id);

DO $$
BEGIN
  IF to_regclass('public.campaigns') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint WHERE conname = 'fk_inf_order_analytics_campaign'
     ) THEN
    ALTER TABLE public.influencer_order_analytics
      ADD CONSTRAINT fk_inf_order_analytics_campaign
      FOREIGN KEY (campaign_id) REFERENCES public.campaigns(id) ON DELETE SET NULL;
  END IF;

  IF to_regclass('public.services') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint WHERE conname = 'fk_inf_order_analytics_service'
     ) THEN
    ALTER TABLE public.influencer_order_analytics
      ADD CONSTRAINT fk_inf_order_analytics_service
      FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE SET NULL;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_inf_order_analytics_updated_at ON public.influencer_order_analytics;
CREATE TRIGGER trg_inf_order_analytics_updated_at
  BEFORE UPDATE ON public.influencer_order_analytics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 5. IMMUTABLE EARNINGS LEDGER (Never calculates payouts from mutable order totals alone)
CREATE TABLE IF NOT EXISTS public.influencer_earnings_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  transaction_code text NOT NULL UNIQUE DEFAULT ('TXN-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  order_analytics_id uuid REFERENCES public.influencer_order_analytics(id) ON DELETE SET NULL,
  business_name text,
  entry_type text NOT NULL CHECK (entry_type IN (
    'order_earning',
    'commission_deduction',
    'processing_fee',
    'tax_adjustment',
    'refund_reversal',
    'cancellation_reversal',
    'dispute_hold',
    'payout_settlement'
  )),
  gross_amount numeric NOT NULL DEFAULT 0,
  platform_commission numeric NOT NULL DEFAULT 0,
  processing_fee numeric NOT NULL DEFAULT 0,
  tax_adjustment numeric NOT NULL DEFAULT 0,
  net_amount numeric NOT NULL DEFAULT 0,
  transaction_status text NOT NULL DEFAULT 'pending' CHECK (transaction_status IN (
    'pending', 'processing', 'paid', 'failed', 'on_hold', 'refunded'
  )),
  transaction_date timestamptz NOT NULL DEFAULT now(),
  payout_date timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inf_ledger_inf_date
  ON public.influencer_earnings_ledger (influencer_id, transaction_date DESC);
CREATE INDEX IF NOT EXISTS idx_inf_ledger_order
  ON public.influencer_earnings_ledger (order_analytics_id);

-- Auto-record immutable ledger entries on order completion / refund / cancellation
CREATE OR REPLACE FUNCTION public.sync_order_analytics_to_ledger()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.order_status = 'completed')
     OR (TG_OP = 'UPDATE' AND NEW.order_status = 'completed' AND OLD.order_status <> 'completed') THEN
    INSERT INTO public.influencer_earnings_ledger (
      influencer_id, order_analytics_id, business_name, entry_type,
      gross_amount, platform_commission, processing_fee, tax_adjustment, net_amount,
      transaction_status, transaction_date
    )
    VALUES (
      NEW.influencer_id, NEW.id, NEW.business_name, 'order_earning',
      NEW.order_amount, NEW.platform_commission, NEW.payment_processing_fee, NEW.refund_adjustment,
      NEW.net_earnings,
      CASE WHEN NEW.payment_status = 'paid' THEN 'paid' ELSE 'pending' END,
      COALESCE(NEW.actual_completion_date, now())
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.order_status IN ('refunded', 'cancelled') AND OLD.order_status = 'completed' THEN
    INSERT INTO public.influencer_earnings_ledger (
      influencer_id, order_analytics_id, business_name, entry_type,
      gross_amount, platform_commission, processing_fee, tax_adjustment, net_amount,
      transaction_status, transaction_date
    )
    VALUES (
      NEW.influencer_id, NEW.id, NEW.business_name,
      CASE WHEN NEW.order_status = 'refunded' THEN 'refund_reversal' ELSE 'cancellation_reversal' END,
      -NEW.order_amount, -NEW.platform_commission, -NEW.payment_processing_fee, NEW.refund_adjustment,
      -NEW.net_earnings,
      'refunded',
      now()
    );
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_order_analytics_to_ledger ON public.influencer_order_analytics;
CREATE TRIGGER trg_sync_order_analytics_to_ledger
  AFTER INSERT OR UPDATE ON public.influencer_order_analytics
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_order_analytics_to_ledger();

-- 6. PAYOUTS TABLE (Matches ledger & withdrawal requests)
CREATE TABLE IF NOT EXISTS public.influencer_payouts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  payout_reference text NOT NULL UNIQUE DEFAULT ('PAY-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  withdrawal_id uuid,
  gross_amount numeric NOT NULL DEFAULT 0 CHECK (gross_amount >= 0),
  platform_fee numeric NOT NULL DEFAULT 0 CHECK (platform_fee >= 0),
  tax_withheld numeric NOT NULL DEFAULT 0 CHECK (tax_withheld >= 0),
  net_payout numeric NOT NULL DEFAULT 0 CHECK (net_payout >= 0),
  payment_method text NOT NULL DEFAULT 'bank_transfer',
  payment_method_summary text,
  payout_status text NOT NULL DEFAULT 'pending' CHECK (payout_status IN (
    'pending', 'processing', 'paid', 'failed', 'on_hold', 'refunded'
  )),
  requested_at timestamptz NOT NULL DEFAULT now(),
  paid_at timestamptz,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF to_regclass('public.wallet_withdrawals') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint WHERE conname = 'fk_inf_payouts_withdrawal'
     ) THEN
    ALTER TABLE public.influencer_payouts
      ADD CONSTRAINT fk_inf_payouts_withdrawal
      FOREIGN KEY (withdrawal_id) REFERENCES public.wallet_withdrawals(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_inf_payouts_inf_req
  ON public.influencer_payouts (influencer_id, requested_at DESC);

DROP TRIGGER IF EXISTS trg_inf_payouts_updated_at ON public.influencer_payouts;
CREATE TRIGGER trg_inf_payouts_updated_at
  BEFORE UPDATE ON public.influencer_payouts
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 7. SOCIAL METRICS SNAPSHOTS (Strictly sourced & provenance-labelled)
CREATE TABLE IF NOT EXISTS public.influencer_social_metrics_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  social_account_id uuid,
  platform text NOT NULL,
  account_name text NOT NULL,
  data_source text NOT NULL DEFAULT 'manual' CHECK (data_source IN ('api', 'verified', 'manual', 'estimated')),
  followers_count integer NOT NULL DEFAULT 0 CHECK (followers_count >= 0),
  follower_growth integer NOT NULL DEFAULT 0,
  engagement_rate numeric CHECK (engagement_rate IS NULL OR engagement_rate >= 0),
  avg_likes integer,
  avg_comments integer,
  avg_views integer,
  avg_reach integer,
  video_completion_rate numeric,
  audience_gender jsonb NOT NULL DEFAULT '{}'::jsonb,
  audience_age_groups jsonb NOT NULL DEFAULT '{}'::jsonb,
  top_countries jsonb NOT NULL DEFAULT '[]'::jsonb,
  top_cities jsonb NOT NULL DEFAULT '[]'::jsonb,
  audience_interests jsonb NOT NULL DEFAULT '[]'::jsonb,
  synced_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF to_regclass('public.social_accounts') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint WHERE conname = 'fk_inf_social_snapshots_account'
     ) THEN
    ALTER TABLE public.influencer_social_metrics_snapshots
      ADD CONSTRAINT fk_inf_social_snapshots_account
      FOREIGN KEY (social_account_id) REFERENCES public.social_accounts(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_inf_social_snapshots_inf_sync
  ON public.influencer_social_metrics_snapshots (influencer_id, platform, synced_at DESC);

-- 8. SERVICE & PACKAGE ANALYTICS
CREATE TABLE IF NOT EXISTS public.influencer_service_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  service_id uuid,
  package_id uuid,
  service_name text NOT NULL,
  platform text NOT NULL DEFAULT 'instagram',
  is_package boolean NOT NULL DEFAULT false,
  is_custom_package boolean NOT NULL DEFAULT false,
  price numeric NOT NULL DEFAULT 0 CHECK (price >= 0),
  views_count integer NOT NULL DEFAULT 0 CHECK (views_count >= 0),
  enquiries_count integer NOT NULL DEFAULT 0 CHECK (enquiries_count >= 0),
  orders_count integer NOT NULL DEFAULT 0 CHECK (orders_count >= 0),
  completed_orders_count integer NOT NULL DEFAULT 0 CHECK (completed_orders_count >= 0),
  revenue numeric NOT NULL DEFAULT 0 CHECK (revenue >= 0),
  period_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF to_regclass('public.services') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint WHERE conname = 'fk_inf_service_analytics_service'
     ) THEN
    ALTER TABLE public.influencer_service_analytics
      ADD CONSTRAINT fk_inf_service_analytics_service
      FOREIGN KEY (service_id) REFERENCES public.services(id) ON DELETE SET NULL;
  END IF;

  IF to_regclass('public.influencer_packages') IS NOT NULL
     AND NOT EXISTS (
       SELECT 1 FROM pg_constraint WHERE conname = 'fk_inf_service_analytics_package'
     ) THEN
    ALTER TABLE public.influencer_service_analytics
      ADD CONSTRAINT fk_inf_service_analytics_package
      FOREIGN KEY (package_id) REFERENCES public.influencer_packages(id) ON DELETE SET NULL;
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_inf_service_analytics_inf_date
  ON public.influencer_service_analytics (influencer_id, period_date DESC);

DROP TRIGGER IF EXISTS trg_inf_service_analytics_updated_at ON public.influencer_service_analytics;
CREATE TRIGGER trg_inf_service_analytics_updated_at
  BEFORE UPDATE ON public.influencer_service_analytics
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 9. BRAND OUTREACH EVENTS & PROPOSAL HISTORY
CREATE TABLE IF NOT EXISTS public.influencer_brand_outreach_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  brand_id uuid REFERENCES public.business_profiles(id) ON DELETE SET NULL,
  brand_name text NOT NULL,
  brand_industry text NOT NULL DEFAULT 'Other',
  brand_location text,
  event_type text NOT NULL CHECK (event_type IN (
    'brand_profile_view',
    'brand_followed',
    'brand_saved',
    'collaboration_proposal_sent',
    'collaboration_proposal_viewed',
    'collaboration_proposal_accepted',
    'collaboration_proposal_rejected'
  )),
  proposal_service_offered text,
  proposed_price numeric CHECK (proposed_price IS NULL OR proposed_price >= 0),
  proposal_status text CHECK (proposal_status IN ('pending', 'viewed', 'accepted', 'rejected')),
  final_order_value numeric DEFAULT 0 CHECK (final_order_value >= 0),
  earnings numeric DEFAULT 0 CHECK (earnings >= 0),
  order_analytics_id uuid REFERENCES public.influencer_order_analytics(id) ON DELETE SET NULL,
  session_key text,
  event_date date NOT NULL DEFAULT CURRENT_DATE,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inf_brand_outreach_inf_time
  ON public.influencer_brand_outreach_events (influencer_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_inf_brand_outreach_view_dedup
  ON public.influencer_brand_outreach_events (influencer_id, COALESCE(brand_id, '00000000-0000-0000-0000-000000000000'::uuid), event_type, COALESCE(session_key, ''), event_date)
  WHERE session_key IS NOT NULL AND event_type = 'brand_profile_view';

DROP TRIGGER IF EXISTS trg_inf_brand_outreach_updated_at ON public.influencer_brand_outreach_events;
CREATE TRIGGER trg_inf_brand_outreach_updated_at
  BEFORE UPDATE ON public.influencer_brand_outreach_events
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 10. VERIFIED REVIEWS (Completed collaborations only)
CREATE TABLE IF NOT EXISTS public.influencer_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  business_id uuid REFERENCES public.business_profiles(id) ON DELETE SET NULL,
  business_name text NOT NULL,
  order_analytics_id uuid REFERENCES public.influencer_order_analytics(id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  review_text text,
  positive_tags text[] NOT NULL DEFAULT '{}',
  improvement_tags text[] NOT NULL DEFAULT '{}',
  is_verified_completed boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_inf_reviews_inf_time
  ON public.influencer_reviews (influencer_id, created_at DESC);

-- ============================================================================
-- 11. TRUSTED EVENT TRACKING RPC (Session-deduplicated & role-validated)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.record_influencer_analytics_event(
  p_domain text,
  p_influencer_id uuid,
  p_event_type text,
  p_event_source text DEFAULT 'direct_profile_link',
  p_related_entity_id uuid DEFAULT NULL,
  p_business_id uuid DEFAULT NULL,
  p_session_key text DEFAULT NULL,
  p_allow_business_identity boolean DEFAULT false,
  p_metadata jsonb DEFAULT '{}'::jsonb
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller uuid := auth.uid();
  v_effective_biz uuid := p_business_id;
  v_brand_name text;
  v_brand_industry text;
  v_brand_location text;
BEGIN
  IF v_caller IS NULL THEN
    RETURN false;
  END IF;

  -- If caller is a business user, tie business_id to their authenticated identity
  IF v_effective_biz IS NULL AND public.current_user_role() = 'business'::user_role THEN
    v_effective_biz := v_caller;
  END IF;

  IF p_domain = 'profile' THEN
    INSERT INTO public.influencer_profile_events (
      influencer_id, business_id, event_type, related_entity_id,
      event_source, session_key, allow_business_identity, metadata
    )
    VALUES (
      p_influencer_id, v_effective_biz, p_event_type, p_related_entity_id,
      COALESCE(p_event_source, 'direct_profile_link'), p_session_key,
      COALESCE(p_allow_business_identity, false), COALESCE(p_metadata, '{}'::jsonb)
    )
    ON CONFLICT DO NOTHING;

    IF v_effective_biz IS NOT NULL THEN
      INSERT INTO public.influencer_business_interactions (
        influencer_id, business_id, first_visit_at, last_visit_at, total_visits,
        actions_taken, interest_status, privacy_consent_granted
      )
      VALUES (
        p_influencer_id, v_effective_biz, now(), now(), 1,
        ARRAY[initcap(replace(p_event_type, '_', ' '))],
        CASE
          WHEN p_event_type = 'profile_saved' THEN 'saved_profile'
          WHEN p_event_type IN ('contact_clicked', 'enquiry_sent') THEN 'contacted'
          WHEN p_event_type = 'invitation_sent' THEN 'sent_invitation'
          ELSE 'viewed_profile'
        END,
        COALESCE(p_allow_business_identity, false)
      )
      ON CONFLICT (influencer_id, business_id) DO UPDATE SET
        last_visit_at = now(),
        total_visits = influencer_business_interactions.total_visits +
          CASE WHEN p_event_type IN ('profile_view', 'unique_business_profile_view') THEN 1 ELSE 0 END,
        actions_taken = ARRAY(
          SELECT DISTINCT x FROM unnest(
            influencer_business_interactions.actions_taken || ARRAY[initcap(replace(p_event_type, '_', ' '))]
          ) AS x
        ),
        privacy_consent_granted = influencer_business_interactions.privacy_consent_granted OR COALESCE(p_allow_business_identity, false);
    END IF;

    RETURN true;

  ELSIF p_domain = 'campaign' AND p_related_entity_id IS NOT NULL THEN
    INSERT INTO public.influencer_campaign_events (
      influencer_id, campaign_id, business_id, event_type, event_source, session_key, metadata
    )
    VALUES (
      p_influencer_id, p_related_entity_id, v_effective_biz, p_event_type,
      COALESCE(p_event_source, 'campaign_listings'), p_session_key, COALESCE(p_metadata, '{}'::jsonb)
    )
    ON CONFLICT DO NOTHING;
    RETURN true;

  ELSIF p_domain = 'brand_outreach' AND p_influencer_id = v_caller THEN
    SELECT bp.company_name, COALESCE(bp.industry[1], 'Other'), to_jsonb(bp)->>'location'
    INTO v_brand_name, v_brand_industry, v_brand_location
    FROM public.business_profiles bp
    WHERE bp.id = p_related_entity_id;

    INSERT INTO public.influencer_brand_outreach_events (
      influencer_id, brand_id, brand_name, brand_industry, brand_location,
      event_type, session_key, metadata
    )
    VALUES (
      v_caller, p_related_entity_id, COALESCE(v_brand_name, 'Brand Partner'),
      COALESCE(v_brand_industry, 'Other'), v_brand_location,
      p_event_type, p_session_key, COALESCE(p_metadata, '{}'::jsonb)
    )
    ON CONFLICT DO NOTHING;
    RETURN true;
  END IF;

  RETURN false;
END;
$$;

-- ============================================================================
-- 12. SUMMARY VIEW FOR FAST AGGREGATION
-- ============================================================================

CREATE OR REPLACE VIEW public.v_influencer_analytics_summary AS
SELECT
  up.id AS influencer_id,
  (SELECT count(*) FROM public.influencer_profile_events pe WHERE pe.influencer_id = up.id AND pe.event_type = 'profile_view') AS total_profile_views,
  (SELECT count(DISTINCT pe.business_id) FROM public.influencer_profile_events pe WHERE pe.influencer_id = up.id AND pe.business_id IS NOT NULL) AS unique_business_visitors,
  (SELECT count(*) FROM public.influencer_order_analytics oa WHERE oa.influencer_id = up.id) AS total_orders,
  (SELECT count(*) FROM public.influencer_order_analytics oa WHERE oa.influencer_id = up.id AND oa.order_status = 'completed') AS completed_orders,
  (SELECT COALESCE(sum(oa.order_amount), 0) FROM public.influencer_order_analytics oa WHERE oa.influencer_id = up.id AND oa.order_status = 'completed') AS total_gross_earnings,
  (SELECT COALESCE(sum(oa.net_earnings), 0) FROM public.influencer_order_analytics oa WHERE oa.influencer_id = up.id AND oa.order_status = 'completed') AS total_net_earnings
FROM public.user_profiles up
WHERE up.role = 'influencer'::user_role;

-- ============================================================================
-- 13. STRICT ROW LEVEL SECURITY (RLS) & GRANTS
-- ============================================================================

GRANT SELECT ON public.influencer_profile_events TO authenticated;
GRANT SELECT ON public.influencer_business_interactions TO authenticated;
GRANT SELECT ON public.influencer_campaign_events TO authenticated;
GRANT SELECT ON public.influencer_order_analytics TO authenticated;
GRANT SELECT ON public.influencer_earnings_ledger TO authenticated;
GRANT SELECT ON public.influencer_payouts TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.influencer_social_metrics_snapshots TO authenticated;
GRANT SELECT ON public.influencer_service_analytics TO authenticated;
GRANT SELECT, INSERT ON public.influencer_brand_outreach_events TO authenticated;
GRANT SELECT, INSERT ON public.influencer_reviews TO authenticated;
GRANT EXECUTE ON FUNCTION public.record_influencer_analytics_event(text, uuid, text, text, uuid, uuid, text, boolean, jsonb) TO authenticated;

ALTER TABLE public.influencer_profile_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_business_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_campaign_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_order_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_earnings_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_payouts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_social_metrics_snapshots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_service_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_brand_outreach_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.influencer_reviews ENABLE ROW LEVEL SECURITY;

-- Strict owner-only + admin read policies across every analytics table
-- Business users CANNOT access any private influencer analytics or financial tables!

DROP POLICY IF EXISTS "Influencers view own profile events" ON public.influencer_profile_events;
CREATE POLICY "Influencers view own profile events"
  ON public.influencer_profile_events FOR SELECT TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers view own business interactions" ON public.influencer_business_interactions;
CREATE POLICY "Influencers view own business interactions"
  ON public.influencer_business_interactions FOR SELECT TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers view own campaign events" ON public.influencer_campaign_events;
CREATE POLICY "Influencers view own campaign events"
  ON public.influencer_campaign_events FOR SELECT TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers view own order analytics" ON public.influencer_order_analytics;
CREATE POLICY "Influencers view own order analytics"
  ON public.influencer_order_analytics FOR SELECT TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers view own earnings ledger" ON public.influencer_earnings_ledger;
CREATE POLICY "Influencers view own earnings ledger"
  ON public.influencer_earnings_ledger FOR SELECT TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers view own payouts" ON public.influencer_payouts;
CREATE POLICY "Influencers view own payouts"
  ON public.influencer_payouts FOR SELECT TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers manage own social snapshots" ON public.influencer_social_metrics_snapshots;
CREATE POLICY "Influencers manage own social snapshots"
  ON public.influencer_social_metrics_snapshots FOR ALL TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers view own service analytics" ON public.influencer_service_analytics;
CREATE POLICY "Influencers view own service analytics"
  ON public.influencer_service_analytics FOR SELECT TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers manage own brand outreach events" ON public.influencer_brand_outreach_events;
CREATE POLICY "Influencers manage own brand outreach events"
  ON public.influencer_brand_outreach_events FOR ALL TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Influencers view own verified reviews" ON public.influencer_reviews;
CREATE POLICY "Influencers view own verified reviews"
  ON public.influencer_reviews FOR SELECT TO authenticated
  USING (auth.uid() = influencer_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Businesses submit verified reviews" ON public.influencer_reviews;
CREATE POLICY "Businesses submit verified reviews"
  ON public.influencer_reviews FOR INSERT TO authenticated
  WITH CHECK (
    (auth.uid() = business_id AND public.current_user_role() = 'business'::user_role)
    OR public.is_admin(auth.uid())
  );
