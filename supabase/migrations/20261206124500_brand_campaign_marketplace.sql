-- ============================================================================
-- Brand Marketplace & Campaign Marketplace Schema, Triggers, and RLS Policies
-- Reuses public.business_profiles as brand identity and public.notifications
-- for marketplace event alerts.
-- ============================================================================

-- Ensure helper timestamp trigger function has fixed search_path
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

-- ============================================================================
-- 1. EXTEND public.business_profiles AS MARKETPLACE BRAND IDENTITY
-- ============================================================================

ALTER TABLE public.business_profiles
  ADD COLUMN IF NOT EXISTS cover_image_url text,
  ADD COLUMN IF NOT EXISTS location text,
  ADD COLUMN IF NOT EXISTS city text,
  ADD COLUMN IF NOT EXISTS state text,
  ADD COLUMN IF NOT EXISTS country text DEFAULT 'India',
  ADD COLUMN IF NOT EXISTS products_services text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS social_presence jsonb NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS preferred_categories text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS preferred_platforms text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS preferred_audience_locations text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS preferred_follower_ranges text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS collaboration_types text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS avg_campaign_budget_min numeric CHECK (avg_campaign_budget_min IS NULL OR avg_campaign_budget_min >= 0),
  ADD COLUMN IF NOT EXISTS avg_campaign_budget_max numeric CHECK (avg_campaign_budget_max IS NULL OR avg_campaign_budget_max >= 0),
  ADD COLUMN IF NOT EXISTS disclose_avg_budget boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS allow_direct_contact boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'pending'
    CHECK (verification_status IN ('pending', 'verified', 'rejected')),
  ADD COLUMN IF NOT EXISTS publication_status text NOT NULL DEFAULT 'draft'
    CHECK (publication_status IN ('draft', 'pending_approval', 'published', 'rejected', 'archived')),
  ADD COLUMN IF NOT EXISTS can_direct_publish boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS follower_count integer NOT NULL DEFAULT 0 CHECK (follower_count >= 0),
  ADD COLUMN IF NOT EXISTS rejection_reason text,
  ADD COLUMN IF NOT EXISTS approved_at timestamptz,
  ADD COLUMN IF NOT EXISTS approved_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_business_profiles_marketplace_pub
  ON public.business_profiles (publication_status, verification_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_business_profiles_location
  ON public.business_profiles (city, state, country);

-- Guard brand verification/publication/direct-publish privileges for non-admins
CREATE OR REPLACE FUNCTION public.enforce_business_profile_marketplace_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_is_privileged boolean := (
    current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR public.is_admin(auth.uid())
  );
BEGIN
  IF NOT v_is_privileged THEN
    IF TG_OP = 'INSERT' THEN
      NEW.verification_status := 'pending';
      IF NEW.publication_status NOT IN ('draft', 'pending_approval') THEN
        NEW.publication_status := 'draft';
      END IF;
      NEW.can_direct_publish := false;
      NEW.approved_at := NULL;
      NEW.approved_by := NULL;
      NEW.rejection_reason := NULL;
      NEW.follower_count := 0;
    ELSIF TG_OP = 'UPDATE' THEN
      -- Preserve admin-managed fields
      NEW.verification_status := OLD.verification_status;
      NEW.can_direct_publish := OLD.can_direct_publish;
      NEW.approved_at := OLD.approved_at;
      NEW.approved_by := OLD.approved_by;
      NEW.follower_count := OLD.follower_count;

      -- Business owners can move between draft, pending_approval, archived (or keep published if already published)
      IF NEW.publication_status IS DISTINCT FROM OLD.publication_status THEN
        IF NEW.publication_status = 'published' AND OLD.publication_status <> 'published' THEN
          RAISE EXCEPTION 'Only administrators can publish a brand profile for marketplace discovery.';
        END IF;
        IF NEW.publication_status = 'rejected' THEN
          RAISE EXCEPTION 'Only administrators can reject a brand profile.';
        END IF;
      END IF;
    END IF;
  ELSE
    -- Admin approval timestamping
    IF NEW.publication_status = 'published' AND (TG_OP = 'INSERT' OR OLD.publication_status IS DISTINCT FROM 'published') THEN
      NEW.approved_at := COALESCE(NEW.approved_at, now());
      NEW.approved_by := COALESCE(NEW.approved_by, auth.uid());
    END IF;
  END IF;

  IF NEW.avg_campaign_budget_min IS NOT NULL
     AND NEW.avg_campaign_budget_max IS NOT NULL
     AND NEW.avg_campaign_budget_max < NEW.avg_campaign_budget_min THEN
    RAISE EXCEPTION 'Average campaign max budget must be greater than or equal to min budget.';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_business_profile_marketplace_rules ON public.business_profiles;
CREATE TRIGGER trg_enforce_business_profile_marketplace_rules
  BEFORE INSERT OR UPDATE ON public.business_profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_business_profile_marketplace_rules();

-- ============================================================================
-- 2. CAMPAIGNS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_code text NOT NULL UNIQUE DEFAULT ('CMP-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  brand_id uuid NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  business_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text NOT NULL CHECK (char_length(trim(description)) >= 10),
  objective text,
  brand_expectations text,
  product_service_details text,
  target_audience text,
  instructions text,
  category text NOT NULL,
  campaign_type text NOT NULL CHECK (campaign_type IN (
    'paid', 'barter', 'affiliate', 'product_review', 'event_promotion',
    'brand_ambassador', 'store_visit', 'ugc'
  )),
  cover_image_url text,
  platforms text[] NOT NULL DEFAULT '{}',
  deliverables jsonb NOT NULL DEFAULT '[]'::jsonb,
  content_guidelines text,
  compensation_type text NOT NULL DEFAULT 'fixed' CHECK (compensation_type IN ('fixed', 'range', 'barter', 'affiliate', 'hybrid')),
  budget_min numeric NOT NULL DEFAULT 0 CHECK (budget_min >= 0),
  budget_max numeric NOT NULL DEFAULT 0 CHECK (budget_max >= budget_min),
  payment_terms text,
  creator_requirements jsonb NOT NULL DEFAULT '{}'::jsonb,
  location text,
  city text,
  state text,
  is_remote boolean NOT NULL DEFAULT true,
  is_pan_india boolean NOT NULL DEFAULT false,
  application_start timestamptz DEFAULT now(),
  application_deadline timestamptz NOT NULL,
  campaign_start timestamptz,
  content_submission_deadline timestamptz,
  publishing_deadline timestamptz,
  campaign_end timestamptz,
  required_influencer_count integer NOT NULL DEFAULT 1 CHECK (required_influencer_count > 0),
  allow_fee_negotiation boolean NOT NULL DEFAULT false,
  allow_all_eligible boolean NOT NULL DEFAULT true,
  enable_auto_recommendations boolean NOT NULL DEFAULT true,
  show_applicant_count boolean NOT NULL DEFAULT true,
  enable_affiliate_tracking boolean NOT NULL DEFAULT false,
  terms_and_conditions text,
  is_featured boolean NOT NULL DEFAULT false,
  campaign_status text NOT NULL DEFAULT 'draft' CHECK (campaign_status IN (
    'draft', 'pending_approval', 'active', 'paused', 'completed', 'rejected', 'archived'
  )),
  approval_status text NOT NULL DEFAULT 'draft' CHECK (approval_status IN (
    'draft', 'pending', 'approved', 'rejected'
  )),
  rejection_reason text,
  approved_at timestamptz,
  approved_by uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  applicant_count integer NOT NULL DEFAULT 0 CHECK (applicant_count >= 0),
  shortlisted_count integer NOT NULL DEFAULT 0 CHECK (shortlisted_count >= 0),
  accepted_count integer NOT NULL DEFAULT 0 CHECK (accepted_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT campaigns_valid_dates CHECK (
    (campaign_end IS NULL OR campaign_start IS NULL OR campaign_end >= campaign_start)
  )
);

CREATE INDEX IF NOT EXISTS idx_campaigns_discovery
  ON public.campaigns (campaign_status, approval_status, application_deadline DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_brand_id ON public.campaigns (brand_id);
CREATE INDEX IF NOT EXISTS idx_campaigns_business_user_id ON public.campaigns (business_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_category_type ON public.campaigns (category, campaign_type);
CREATE INDEX IF NOT EXISTS idx_campaigns_budget ON public.campaigns (budget_max DESC, budget_min DESC);
CREATE INDEX IF NOT EXISTS idx_campaigns_platforms ON public.campaigns USING GIN (platforms);

DROP TRIGGER IF EXISTS trg_campaigns_updated_at ON public.campaigns;
CREATE TRIGGER trg_campaigns_updated_at
  BEFORE UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 3. CAMPAIGN APPLICATIONS TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.campaign_applications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  influencer_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  social_account_id uuid REFERENCES public.social_accounts(id) ON DELETE SET NULL,
  selected_platform text,
  social_handle text,
  proposed_fee numeric CHECK (proposed_fee IS NULL OR proposed_fee >= 0),
  introduction text NOT NULL CHECK (char_length(trim(introduction)) >= 5),
  suitability_note text,
  additional_message text,
  portfolio_urls text[] NOT NULL DEFAULT '{}',
  confirmed_terms boolean NOT NULL DEFAULT false CHECK (confirmed_terms = true),
  application_status text NOT NULL DEFAULT 'applied' CHECK (application_status IN (
    'applied', 'under_review', 'shortlisted', 'accepted', 'rejected', 'withdrawn'
  )),
  decision_note text,
  applied_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unique_campaign_influencer_application UNIQUE (campaign_id, influencer_user_id)
);

CREATE INDEX IF NOT EXISTS idx_campaign_applications_campaign
  ON public.campaign_applications (campaign_id, application_status, applied_at DESC);
CREATE INDEX IF NOT EXISTS idx_campaign_applications_influencer
  ON public.campaign_applications (influencer_user_id, applied_at DESC);

DROP TRIGGER IF EXISTS trg_campaign_applications_updated_at ON public.campaign_applications;
CREATE TRIGGER trg_campaign_applications_updated_at
  BEFORE UPDATE ON public.campaign_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 4. SAVED BRANDS & SAVED CAMPAIGNS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.saved_brands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  brand_id uuid NOT NULL REFERENCES public.business_profiles(id) ON DELETE CASCADE,
  is_following boolean NOT NULL DEFAULT false,
  is_saved boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unique_saved_brand UNIQUE (influencer_user_id, brand_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_brands_influencer ON public.saved_brands (influencer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_brands_brand ON public.saved_brands (brand_id);

CREATE TABLE IF NOT EXISTS public.saved_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT unique_saved_campaign UNIQUE (influencer_user_id, campaign_id)
);

CREATE INDEX IF NOT EXISTS idx_saved_campaigns_influencer ON public.saved_campaigns (influencer_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_saved_campaigns_campaign ON public.saved_campaigns (campaign_id);

-- ============================================================================
-- 5. CAMPAIGN COLLABORATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.campaign_collaborations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  application_id uuid NOT NULL UNIQUE REFERENCES public.campaign_applications(id) ON DELETE CASCADE,
  business_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  influencer_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  agreed_amount numeric NOT NULL DEFAULT 0 CHECK (agreed_amount >= 0),
  deliverables jsonb NOT NULL DEFAULT '[]'::jsonb,
  completed_deliverables_count integer NOT NULL DEFAULT 0 CHECK (completed_deliverables_count >= 0),
  total_deliverables_count integer NOT NULL DEFAULT 1 CHECK (total_deliverables_count >= 0),
  collaboration_status text NOT NULL DEFAULT 'active' CHECK (collaboration_status IN (
    'active', 'in_progress', 'submitted', 'completed', 'cancelled'
  )),
  payment_status text NOT NULL DEFAULT 'pending' CHECK (payment_status IN (
    'pending', 'escrow', 'paid', 'refunded'
  )),
  metrics jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaign_collaborations_campaign ON public.campaign_collaborations (campaign_id);
CREATE INDEX IF NOT EXISTS idx_campaign_collaborations_influencer ON public.campaign_collaborations (influencer_user_id);
CREATE INDEX IF NOT EXISTS idx_campaign_collaborations_business ON public.campaign_collaborations (business_user_id);

DROP TRIGGER IF EXISTS trg_campaign_collaborations_updated_at ON public.campaign_collaborations;
CREATE TRIGGER trg_campaign_collaborations_updated_at
  BEFORE UPDATE ON public.campaign_collaborations
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================================
-- 6. CREATOR SUBSCRIPTIONS & ENTITLEMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.creator_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  influencer_user_id uuid NOT NULL UNIQUE REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  plan text NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'plus', 'pro')),
  subscription_status text NOT NULL DEFAULT 'active' CHECK (subscription_status IN (
    'active', 'trialing', 'past_due', 'cancelled', 'expired'
  )),
  start_date timestamptz NOT NULL DEFAULT now(),
  end_date timestamptz,
  entitlements jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_creator_subscriptions_user ON public.creator_subscriptions (influencer_user_id);

DROP TRIGGER IF EXISTS trg_creator_subscriptions_updated_at ON public.creator_subscriptions;
CREATE TRIGGER trg_creator_subscriptions_updated_at
  BEFORE UPDATE ON public.creator_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Resolve effective creator plan and entitlements from backend records
CREATE OR REPLACE FUNCTION public.get_creator_entitlements(_user_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_sub public.creator_subscriptions%ROWTYPE;
  v_effective_plan text := 'free';
  v_defaults jsonb;
BEGIN
  SELECT * INTO v_sub
  FROM public.creator_subscriptions
  WHERE influencer_user_id = _user_id
    AND subscription_status IN ('active', 'trialing')
    AND (end_date IS NULL OR end_date > now());

  IF FOUND THEN
    v_effective_plan := v_sub.plan;
  END IF;

  IF v_effective_plan = 'pro' THEN
    v_defaults := jsonb_build_object(
      'plan', 'pro',
      'max_saved_brands', NULL,
      'max_saved_campaigns', NULL,
      'advanced_filters', true,
      'personalized_recommendations', true,
      'match_score', true,
      'ai_recommendations', true,
      'competitor_insights', true,
      'trend_insights', true,
      'advanced_analytics', true,
      'media_kit_tier', 'advanced',
      'monthly_promotion_credits', 5
    );
  ELSIF v_effective_plan = 'plus' THEN
    v_defaults := jsonb_build_object(
      'plan', 'plus',
      'max_saved_brands', NULL,
      'max_saved_campaigns', NULL,
      'advanced_filters', true,
      'personalized_recommendations', true,
      'match_score', true,
      'ai_recommendations', false,
      'competitor_insights', false,
      'trend_insights', false,
      'advanced_analytics', true,
      'media_kit_tier', 'customizable',
      'monthly_promotion_credits', 0
    );
  ELSE
    v_defaults := jsonb_build_object(
      'plan', 'free',
      'max_saved_brands', 5,
      'max_saved_campaigns', 5,
      'advanced_filters', false,
      'personalized_recommendations', false,
      'match_score', false,
      'ai_recommendations', false,
      'competitor_insights', false,
      'trend_insights', false,
      'advanced_analytics', false,
      'media_kit_tier', 'basic',
      'monthly_promotion_credits', 0
    );
  END IF;

  IF FOUND AND v_sub.entitlements IS NOT NULL AND v_sub.entitlements <> '{}'::jsonb THEN
    RETURN v_defaults || v_sub.entitlements || jsonb_build_object('plan', v_effective_plan);
  END IF;

  RETURN v_defaults;
END;
$$;

-- ============================================================================
-- 7. CAMPAIGN REPORTS & EXTEND NOTIFICATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.campaign_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  campaign_id uuid NOT NULL REFERENCES public.campaigns(id) ON DELETE CASCADE,
  reporter_user_id uuid NOT NULL REFERENCES public.user_profiles(id) ON DELETE CASCADE,
  reason text NOT NULL,
  details text,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'reviewed', 'resolved', 'dismissed')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_campaign_reports_campaign ON public.campaign_reports (campaign_id);

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS related_campaign_id uuid REFERENCES public.campaigns(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS related_application_id uuid REFERENCES public.campaign_applications(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
  ON public.notifications (user_id, is_read, created_at DESC);

-- ============================================================================
-- 8. TRIGGERS: ENTITLEMENTS, PUBLICATION, SLOT LIMITS, COUNTERS, NOTIFICATIONS
-- ============================================================================

-- 8a. Enforce Free saved brand limit (max 5 saved brands; Plus/Pro unlimited)
CREATE OR REPLACE FUNCTION public.enforce_saved_brands_entitlement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_entitlements jsonb;
  v_limit integer;
  v_current_count integer;
BEGIN
  IF NEW.is_saved = true AND (TG_OP = 'INSERT' OR COALESCE(OLD.is_saved, false) = false) THEN
    v_entitlements := public.get_creator_entitlements(NEW.influencer_user_id);
    v_limit := (v_entitlements->>'max_saved_brands')::integer;

    IF v_limit IS NOT NULL THEN
      SELECT count(*) INTO v_current_count
      FROM public.saved_brands
      WHERE influencer_user_id = NEW.influencer_user_id
        AND is_saved = true
        AND (TG_OP = 'INSERT' OR id <> NEW.id);

      IF v_current_count >= v_limit THEN
        RAISE EXCEPTION 'Creator Free plan allows saving up to % brands. Upgrade to Creator Plus or Pro for unlimited saved brands.', v_limit
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_saved_brands_entitlement ON public.saved_brands;
CREATE TRIGGER trg_enforce_saved_brands_entitlement
  BEFORE INSERT OR UPDATE ON public.saved_brands
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_saved_brands_entitlement();

-- Sync brand follower_count on saved_brands changes
CREATE OR REPLACE FUNCTION public.sync_brand_follower_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_brand_id uuid;
BEGIN
  v_brand_id := COALESCE(NEW.brand_id, OLD.brand_id);
  UPDATE public.business_profiles
  SET follower_count = (
    SELECT count(*) FROM public.saved_brands
    WHERE brand_id = v_brand_id AND is_following = true
  )
  WHERE id = v_brand_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_brand_follower_count ON public.saved_brands;
CREATE TRIGGER trg_sync_brand_follower_count
  AFTER INSERT OR UPDATE OR DELETE ON public.saved_brands
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_brand_follower_count();

-- 8b. Enforce Free saved campaign limit (max 5 saved campaigns; Plus/Pro unlimited)
CREATE OR REPLACE FUNCTION public.enforce_saved_campaigns_entitlement()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_entitlements jsonb;
  v_limit integer;
  v_current_count integer;
BEGIN
  v_entitlements := public.get_creator_entitlements(NEW.influencer_user_id);
  v_limit := (v_entitlements->>'max_saved_campaigns')::integer;

  IF v_limit IS NOT NULL THEN
    SELECT count(*) INTO v_current_count
    FROM public.saved_campaigns
    WHERE influencer_user_id = NEW.influencer_user_id;

    IF v_current_count >= v_limit THEN
      RAISE EXCEPTION 'Creator Free plan allows saving up to % campaigns. Upgrade to Creator Plus or Pro for unlimited saved campaigns.', v_limit
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_saved_campaigns_entitlement ON public.saved_campaigns;
CREATE TRIGGER trg_enforce_saved_campaigns_entitlement
  BEFORE INSERT ON public.saved_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_saved_campaigns_entitlement();

-- 8c. Enforce campaign publication & approval integrity
CREATE OR REPLACE FUNCTION public.enforce_campaign_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_can_direct_publish boolean := false;
  v_is_privileged boolean := (
    current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR public.is_admin(auth.uid())
  );
BEGIN
  -- Ensure brand belongs to the business_user_id
  IF NEW.brand_id <> NEW.business_user_id AND NOT v_is_privileged THEN
    RAISE EXCEPTION 'Campaign brand_id must belong to the authenticated business account.';
  END IF;

  SELECT COALESCE(can_direct_publish, false) INTO v_can_direct_publish
  FROM public.business_profiles
  WHERE id = NEW.brand_id;

  IF NOT v_is_privileged THEN
    -- Preserve system-managed counters
    IF TG_OP = 'INSERT' THEN
      NEW.applicant_count := 0;
      NEW.shortlisted_count := 0;
      NEW.accepted_count := 0;
      NEW.is_featured := false;

      IF NEW.campaign_status = 'active' OR NEW.approval_status = 'approved' THEN
        IF v_can_direct_publish THEN
          NEW.campaign_status := 'active';
          NEW.approval_status := 'approved';
          NEW.approved_at := now();
        ELSE
          -- Do not auto-publish campaigns requiring admin approval
          NEW.campaign_status := 'pending_approval';
          NEW.approval_status := 'pending';
          NEW.approved_at := NULL;
          NEW.approved_by := NULL;
        END IF;
      ELSIF NEW.campaign_status = 'pending_approval' THEN
        NEW.approval_status := 'pending';
      ELSE
        NEW.campaign_status := 'draft';
        NEW.approval_status := 'draft';
      END IF;
    ELSIF TG_OP = 'UPDATE' THEN
      NEW.applicant_count := OLD.applicant_count;
      NEW.shortlisted_count := OLD.shortlisted_count;
      NEW.accepted_count := OLD.accepted_count;
      NEW.is_featured := OLD.is_featured;
      NEW.approved_at := OLD.approved_at;
      NEW.approved_by := OLD.approved_by;
      NEW.rejection_reason := OLD.rejection_reason;

      -- Prevent unauthorized budget changes once applications are accepted
      IF OLD.accepted_count > 0 AND (NEW.budget_min <> OLD.budget_min OR NEW.budget_max <> OLD.budget_max) THEN
        RAISE EXCEPTION 'Campaign budget cannot be modified after influencers have been accepted.';
      END IF;

      -- Prevent non-admin from shrinking slots below accepted_count
      IF NEW.required_influencer_count < OLD.accepted_count THEN
        RAISE EXCEPTION 'Required influencer slots (%) cannot be lower than already accepted influencers (%).',
          NEW.required_influencer_count, OLD.accepted_count;
      END IF;

      -- Enforce approval workflow
      IF NEW.campaign_status = 'active' AND OLD.approval_status <> 'approved' THEN
        IF v_can_direct_publish THEN
          NEW.approval_status := 'approved';
          NEW.approved_at := now();
        ELSE
          RAISE EXCEPTION 'This campaign requires admin approval before becoming active.';
        END IF;
      ELSIF NEW.campaign_status = 'pending_approval' THEN
        NEW.approval_status := 'pending';
      ELSE
        NEW.approval_status := OLD.approval_status;
      END IF;
    END IF;
  ELSE
    -- Admin approval/rejection side effects
    IF NEW.approval_status = 'approved' AND (TG_OP = 'INSERT' OR OLD.approval_status IS DISTINCT FROM 'approved') THEN
      NEW.approved_at := now();
      NEW.approved_by := auth.uid();
      IF NEW.campaign_status = 'pending_approval' THEN
        NEW.campaign_status := 'active';
      END IF;
      NEW.rejection_reason := NULL;
    ELSIF NEW.approval_status = 'rejected' AND (TG_OP = 'INSERT' OR OLD.approval_status IS DISTINCT FROM 'rejected') THEN
      NEW.campaign_status := 'rejected';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_campaign_rules ON public.campaigns;
CREATE TRIGGER trg_enforce_campaign_rules
  BEFORE INSERT OR UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_campaign_rules();

-- Notify business when admin approves/rejects a campaign
CREATE OR REPLACE FUNCTION public.notify_on_campaign_approval()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'UPDATE' AND NEW.approval_status IS DISTINCT FROM OLD.approval_status THEN
    IF NEW.approval_status = 'approved' THEN
      INSERT INTO public.notifications (user_id, type, title, message, related_id, related_campaign_id)
      VALUES (
        NEW.business_user_id,
        'campaign_approved',
        'Campaign Approved & Live',
        format('Your campaign "%s" has been approved and is now live in the Campaign Marketplace.', NEW.title),
        NEW.id,
        NEW.id
      );
    ELSIF NEW.approval_status = 'rejected' THEN
      INSERT INTO public.notifications (user_id, type, title, message, related_id, related_campaign_id)
      VALUES (
        NEW.business_user_id,
        'campaign_rejected',
        'Campaign Needs Changes',
        format('Your campaign "%s" was not approved. %s', NEW.title, COALESCE(NEW.rejection_reason, 'Please review and resubmit.')),
        NEW.id,
        NEW.id
      );
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_campaign_approval ON public.campaigns;
CREATE TRIGGER trg_notify_on_campaign_approval
  AFTER UPDATE ON public.campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_campaign_approval();

-- 8d. Enforce application eligibility, slot limits, withdrawal rules, and collaboration creation
CREATE OR REPLACE FUNCTION public.enforce_application_rules()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_campaign public.campaigns%ROWTYPE;
  v_is_admin boolean := (
    current_user IN ('postgres', 'supabase_admin', 'service_role')
    OR public.is_admin(auth.uid())
  );
  v_accepted_now integer;
BEGIN
  -- Lock campaign row to prevent slot race conditions
  SELECT * INTO v_campaign
  FROM public.campaigns
  WHERE id = NEW.campaign_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Campaign not found.';
  END IF;

  IF TG_OP = 'INSERT' THEN
    IF v_campaign.campaign_status <> 'active' OR v_campaign.approval_status <> 'approved' THEN
      RAISE EXCEPTION 'Applications are only allowed for active, approved campaigns.';
    END IF;

    IF v_campaign.application_deadline < now() THEN
      RAISE EXCEPTION 'The application deadline for this campaign has passed.';
    END IF;

    IF v_campaign.accepted_count >= v_campaign.required_influencer_count THEN
      RAISE EXCEPTION 'All creator slots for this campaign have been filled.';
    END IF;

    -- For non-negotiable fixed-budget campaigns, align proposed_fee with budget_max/budget_min
    IF NOT v_campaign.allow_fee_negotiation THEN
      IF v_campaign.compensation_type = 'barter' THEN
        NEW.proposed_fee := 0;
      ELSE
        NEW.proposed_fee := GREATEST(v_campaign.budget_min, v_campaign.budget_max);
      END IF;
    END IF;

    -- Always start in 'applied' status for non-admins
    IF NOT v_is_admin THEN
      NEW.application_status := 'applied';
    END IF;

  ELSIF TG_OP = 'UPDATE' THEN
    IF NOT v_is_admin THEN
      -- Influencer updating their own application
      IF auth.uid() = OLD.influencer_user_id AND auth.uid() <> v_campaign.business_user_id THEN
        IF NEW.application_status IS DISTINCT FROM OLD.application_status THEN
          IF NEW.application_status = 'withdrawn' THEN
            IF OLD.application_status NOT IN ('applied', 'under_review', 'shortlisted') THEN
              RAISE EXCEPTION 'Applications can only be withdrawn before acceptance.';
            END IF;
          ELSE
            RAISE EXCEPTION 'Influencers cannot change application status to %.', NEW.application_status;
          END IF;
        END IF;
        -- Preserve decision note
        NEW.decision_note := OLD.decision_note;
      -- Business owner reviewing an application
      ELSIF auth.uid() = v_campaign.business_user_id THEN
        -- Preserve influencer-submitted content
        NEW.introduction := OLD.introduction;
        NEW.suitability_note := OLD.suitability_note;
        NEW.additional_message := OLD.additional_message;
        NEW.portfolio_urls := OLD.portfolio_urls;
        NEW.proposed_fee := OLD.proposed_fee;

        IF NEW.application_status = 'withdrawn' THEN
          RAISE EXCEPTION 'Business users cannot withdraw an influencer application.';
        END IF;
        IF OLD.application_status = 'withdrawn' AND NEW.application_status <> 'withdrawn' THEN
          RAISE EXCEPTION 'Cannot change status of a withdrawn application.';
        END IF;
      ELSE
        RAISE EXCEPTION 'Unauthorized application update.';
      END IF;
    END IF;

    -- Enforce slot availability before accepting
    IF NEW.application_status = 'accepted' AND OLD.application_status <> 'accepted' THEN
      SELECT count(*) INTO v_accepted_now
      FROM public.campaign_applications
      WHERE campaign_id = NEW.campaign_id
        AND application_status = 'accepted'
        AND id <> NEW.id;

      IF v_accepted_now >= v_campaign.required_influencer_count THEN
        RAISE EXCEPTION 'Cannot accept more influencers than available campaign slots (%).',
          v_campaign.required_influencer_count
          USING ERRCODE = 'P0001';
      END IF;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_enforce_application_rules ON public.campaign_applications;
CREATE TRIGGER trg_enforce_application_rules
  BEFORE INSERT OR UPDATE ON public.campaign_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_application_rules();

-- 8e. Sync campaign counters, auto-create collaboration on accept, and send notifications
CREATE OR REPLACE FUNCTION public.sync_application_effects()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_campaign public.campaigns%ROWTYPE;
  v_campaign_id uuid;
  v_agreed numeric;
  v_total_deliv integer;
BEGIN
  v_campaign_id := COALESCE(NEW.campaign_id, OLD.campaign_id);

  SELECT * INTO v_campaign
  FROM public.campaigns
  WHERE id = v_campaign_id;

  IF NOT FOUND THEN
    RETURN COALESCE(NEW, OLD);
  END IF;

  -- Recalculate dynamic counts on campaigns
  UPDATE public.campaigns
  SET
    applicant_count = (
      SELECT count(*) FROM public.campaign_applications
      WHERE campaign_id = v_campaign_id AND application_status <> 'withdrawn'
    ),
    shortlisted_count = (
      SELECT count(*) FROM public.campaign_applications
      WHERE campaign_id = v_campaign_id AND application_status = 'shortlisted'
    ),
    accepted_count = (
      SELECT count(*) FROM public.campaign_applications
      WHERE campaign_id = v_campaign_id AND application_status = 'accepted'
    )
  WHERE id = v_campaign_id;

  -- On new application: notify business
  IF TG_OP = 'INSERT' THEN
    INSERT INTO public.notifications (user_id, type, title, message, related_id, related_campaign_id, related_application_id)
    VALUES (
      v_campaign.business_user_id,
      'campaign_application',
      'New Campaign Application',
      format('A creator applied to your campaign "%s". Review their profile and proposal.', v_campaign.title),
      NEW.id,
      v_campaign.id,
      NEW.id
    );
  ELSIF TG_OP = 'UPDATE' AND NEW.application_status IS DISTINCT FROM OLD.application_status THEN
    -- On accepted: auto-create collaboration record
    IF NEW.application_status = 'accepted' THEN
      v_agreed := COALESCE(NEW.proposed_fee, GREATEST(v_campaign.budget_min, v_campaign.budget_max), 0);
      SELECT COALESCE(sum(GREATEST(COALESCE((item->>'count')::integer, 1), 1)), 1)
      INTO v_total_deliv
      FROM jsonb_array_elements(COALESCE(v_campaign.deliverables, '[]'::jsonb)) AS item;

      INSERT INTO public.campaign_collaborations (
        campaign_id, application_id, business_user_id, influencer_user_id,
        agreed_amount, deliverables, total_deliverables_count, collaboration_status, payment_status
      )
      VALUES (
        v_campaign.id, NEW.id, v_campaign.business_user_id, NEW.influencer_user_id,
        v_agreed, v_campaign.deliverables, GREATEST(v_total_deliv, 1), 'active',
        CASE WHEN v_campaign.compensation_type = 'barter' THEN 'paid' ELSE 'pending' END
      )
      ON CONFLICT (application_id) DO NOTHING;

      INSERT INTO public.notifications (user_id, type, title, message, related_id, related_campaign_id, related_application_id)
      VALUES (
        NEW.influencer_user_id,
        'application_accepted',
        'Application Accepted!',
        format('Congratulations! You have been selected for "%s". Your collaboration is now active.', v_campaign.title),
        NEW.id,
        v_campaign.id,
        NEW.id
      );
    ELSIF NEW.application_status = 'shortlisted' THEN
      INSERT INTO public.notifications (user_id, type, title, message, related_id, related_campaign_id, related_application_id)
      VALUES (
        NEW.influencer_user_id,
        'application_shortlisted',
        'Application Shortlisted',
        format('Great news! You were shortlisted for "%s".', v_campaign.title),
        NEW.id,
        v_campaign.id,
        NEW.id
      );
    ELSIF NEW.application_status = 'under_review' THEN
      INSERT INTO public.notifications (user_id, type, title, message, related_id, related_campaign_id, related_application_id)
      VALUES (
        NEW.influencer_user_id,
        'application_under_review',
        'Application Under Review',
        format('The brand is currently reviewing your application for "%s".', v_campaign.title),
        NEW.id,
        v_campaign.id,
        NEW.id
      );
    ELSIF NEW.application_status = 'rejected' THEN
      INSERT INTO public.notifications (user_id, type, title, message, related_id, related_campaign_id, related_application_id)
      VALUES (
        NEW.influencer_user_id,
        'application_rejected',
        'Application Update',
        format('Your application for "%s" was not selected this time.', v_campaign.title),
        NEW.id,
        v_campaign.id,
        NEW.id
      );
    END IF;
  END IF;

  RETURN COALESCE(NEW, OLD);
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_application_effects ON public.campaign_applications;
CREATE TRIGGER trg_sync_application_effects
  AFTER INSERT OR UPDATE OR DELETE ON public.campaign_applications
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_application_effects();

-- ============================================================================
-- 9. ROW LEVEL SECURITY (RLS) POLICIES & GRANTS
-- ============================================================================

-- Grants
GRANT SELECT ON public.business_profiles TO anon, authenticated;
GRANT INSERT, UPDATE ON public.business_profiles TO authenticated;

GRANT SELECT ON public.campaigns TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.campaigns TO authenticated;

GRANT SELECT, INSERT, UPDATE, DELETE ON public.campaign_applications TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.saved_brands TO authenticated;
GRANT SELECT, INSERT, DELETE ON public.saved_campaigns TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.campaign_collaborations TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.creator_subscriptions TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.campaign_reports TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_creator_entitlements(uuid) TO authenticated;

-- Enable RLS
ALTER TABLE public.business_profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_brands ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_collaborations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.creator_subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.campaign_reports ENABLE ROW LEVEL SECURITY;

-- 9a. business_profiles policies
DROP POLICY IF EXISTS "Published approved brands are visible in marketplace" ON public.business_profiles;
CREATE POLICY "Published approved brands are visible in marketplace"
  ON public.business_profiles FOR SELECT
  TO anon, authenticated
  USING (
    publication_status = 'published'
    OR auth.uid() = id
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Business owners insert own brand profile" ON public.business_profiles;
CREATE POLICY "Business owners insert own brand profile"
  ON public.business_profiles FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = id
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Business owners update own brand profile" ON public.business_profiles;
CREATE POLICY "Business owners update own brand profile"
  ON public.business_profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = id OR public.is_admin(auth.uid()));

-- Helper functions to avoid circular RLS references between campaigns & campaign_applications
CREATE OR REPLACE FUNCTION public.is_campaign_applicant(_campaign_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.campaign_applications
    WHERE campaign_id = _campaign_id AND influencer_user_id = _user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_campaign_owner(_campaign_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.campaigns
    WHERE id = _campaign_id AND business_user_id = _user_id
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_campaign_applicant(uuid, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_campaign_owner(uuid, uuid) TO anon, authenticated;

-- 9b. campaigns policies
DROP POLICY IF EXISTS "Approved published campaigns visible in marketplace" ON public.campaigns;
CREATE POLICY "Approved published campaigns visible in marketplace"
  ON public.campaigns FOR SELECT
  TO anon, authenticated
  USING (
    (approval_status = 'approved' AND campaign_status IN ('active', 'completed'))
    OR auth.uid() = business_user_id
    OR public.is_admin(auth.uid())
    OR public.is_campaign_applicant(id, auth.uid())
  );

DROP POLICY IF EXISTS "Businesses create own campaigns" ON public.campaigns;
CREATE POLICY "Businesses create own campaigns"
  ON public.campaigns FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.uid() = business_user_id AND auth.uid() = brand_id AND public.current_user_role() = 'business'::user_role)
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Businesses update own campaigns" ON public.campaigns;
CREATE POLICY "Businesses update own campaigns"
  ON public.campaigns FOR UPDATE
  TO authenticated
  USING (auth.uid() = business_user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = business_user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Businesses delete own draft campaigns" ON public.campaigns;
CREATE POLICY "Businesses delete own draft campaigns"
  ON public.campaigns FOR DELETE
  TO authenticated
  USING (
    (auth.uid() = business_user_id AND campaign_status = 'draft')
    OR public.is_admin(auth.uid())
  );

-- 9c. campaign_applications policies
DROP POLICY IF EXISTS "Participants view relevant applications" ON public.campaign_applications;
CREATE POLICY "Participants view relevant applications"
  ON public.campaign_applications FOR SELECT
  TO authenticated
  USING (
    auth.uid() = influencer_user_id
    OR public.is_admin(auth.uid())
    OR public.is_campaign_owner(campaign_id, auth.uid())
  );

DROP POLICY IF EXISTS "Influencers submit own applications" ON public.campaign_applications;
CREATE POLICY "Influencers submit own applications"
  ON public.campaign_applications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = influencer_user_id
    AND public.current_user_role() = 'influencer'::user_role
  );

DROP POLICY IF EXISTS "Participants update applications per workflow" ON public.campaign_applications;
CREATE POLICY "Participants update applications per workflow"
  ON public.campaign_applications FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = influencer_user_id
    OR public.is_admin(auth.uid())
    OR public.is_campaign_owner(campaign_id, auth.uid())
  )
  WITH CHECK (
    auth.uid() = influencer_user_id
    OR public.is_admin(auth.uid())
    OR public.is_campaign_owner(campaign_id, auth.uid())
  );

-- 9d. saved_brands policies
DROP POLICY IF EXISTS "Influencers manage own saved brands" ON public.saved_brands;
CREATE POLICY "Influencers manage own saved brands"
  ON public.saved_brands FOR ALL
  TO authenticated
  USING (auth.uid() = influencer_user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = influencer_user_id OR public.is_admin(auth.uid()));

-- 9e. saved_campaigns policies
DROP POLICY IF EXISTS "Influencers manage own saved campaigns" ON public.saved_campaigns;
CREATE POLICY "Influencers manage own saved campaigns"
  ON public.saved_campaigns FOR ALL
  TO authenticated
  USING (auth.uid() = influencer_user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = influencer_user_id OR public.is_admin(auth.uid()));

-- 9f. campaign_collaborations policies
DROP POLICY IF EXISTS "Collaboration participants view collaborations" ON public.campaign_collaborations;
CREATE POLICY "Collaboration participants view collaborations"
  ON public.campaign_collaborations FOR SELECT
  TO authenticated
  USING (
    auth.uid() = influencer_user_id
    OR auth.uid() = business_user_id
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "Collaboration participants update progress" ON public.campaign_collaborations;
CREATE POLICY "Collaboration participants update progress"
  ON public.campaign_collaborations FOR UPDATE
  TO authenticated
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

-- 9g. creator_subscriptions policies (only admins can grant/modify plans & entitlements)
DROP POLICY IF EXISTS "Influencers view own subscription" ON public.creator_subscriptions;
CREATE POLICY "Influencers view own subscription"
  ON public.creator_subscriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = influencer_user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins manage creator subscriptions" ON public.creator_subscriptions;
CREATE POLICY "Admins manage creator subscriptions"
  ON public.creator_subscriptions FOR ALL
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 9h. campaign_reports policies
DROP POLICY IF EXISTS "Users create own campaign reports" ON public.campaign_reports;
CREATE POLICY "Users create own campaign reports"
  ON public.campaign_reports FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = reporter_user_id);

DROP POLICY IF EXISTS "Reporters and admins view campaign reports" ON public.campaign_reports;
CREATE POLICY "Reporters and admins view campaign reports"
  ON public.campaign_reports FOR SELECT
  TO authenticated
  USING (auth.uid() = reporter_user_id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Admins update campaign reports" ON public.campaign_reports;
CREATE POLICY "Admins update campaign reports"
  ON public.campaign_reports FOR UPDATE
  TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- 9i. Allow business owners to view applicant influencer profiles (read-only)
DROP POLICY IF EXISTS "Businesses view applicant influencer profiles" ON public.influencer_profiles;
CREATE POLICY "Businesses view applicant influencer profiles"
  ON public.influencer_profiles FOR SELECT
  TO authenticated
  USING (
    auth.uid() = id
    OR public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.campaign_applications ca
      JOIN public.campaigns c ON c.id = ca.campaign_id
      WHERE ca.influencer_user_id = influencer_profiles.id
        AND c.business_user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Businesses view applicant user profiles" ON public.user_profiles;
CREATE POLICY "Businesses view applicant user profiles"
  ON public.user_profiles FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.campaign_applications ca
      JOIN public.campaigns c ON c.id = ca.campaign_id
      WHERE ca.influencer_user_id = user_profiles.id
        AND c.business_user_id = auth.uid()
    )
  );
