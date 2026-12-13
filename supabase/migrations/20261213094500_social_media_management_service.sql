-- ============================================================================
-- Social Media Management (SMM) Direct Agency Service Schema & RLS
-- Completely separate from Influencer Campaigns functionality.
-- Delivered directly by the internal Marketing Operations team.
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

-- 1. SMM REQUESTS
CREATE TABLE IF NOT EXISTS public.smm_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_code text NOT NULL UNIQUE DEFAULT ('SMM-' || to_char(now(), 'YYYY') || '-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  business_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN (
    'submitted',
    'under_review',
    'proposal_prepared',
    'proposal_sent',
    'accepted',
    'rejected',
    'service_active'
  )),
  business_info jsonb NOT NULL DEFAULT '{}'::jsonb,
  platforms_data jsonb NOT NULL DEFAULT '[]'::jsonb,
  services_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  objectives_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  budget_timeline_data jsonb NOT NULL DEFAULT '{}'::jsonb,
  assigned_manager text,
  internal_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_smm_requests_biz_created
  ON public.smm_requests (business_user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_smm_requests_status
  ON public.smm_requests (status, created_at DESC);

DROP TRIGGER IF EXISTS trg_smm_requests_updated_at ON public.smm_requests;
CREATE TRIGGER trg_smm_requests_updated_at
  BEFORE UPDATE ON public.smm_requests
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 2. SMM CUSTOM PROPOSALS
CREATE TABLE IF NOT EXISTS public.smm_proposals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid NOT NULL REFERENCES public.smm_requests(id) ON DELETE CASCADE,
  version integer NOT NULL DEFAULT 1,
  title text NOT NULL,
  executive_summary text NOT NULL,
  deliverables jsonb NOT NULL DEFAULT '[]'::jsonb,
  pricing jsonb NOT NULL DEFAULT '{}'::jsonb,
  timeline jsonb NOT NULL DEFAULT '[]'::jsonb,
  terms_and_conditions text,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN (
    'draft',
    'sent',
    'changes_requested',
    'accepted',
    'rejected'
  )),
  client_feedback text,
  sent_at timestamptz,
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_smm_proposals_request
  ON public.smm_proposals (request_id, version DESC);

DROP TRIGGER IF EXISTS trg_smm_proposals_updated_at ON public.smm_proposals;
CREATE TRIGGER trg_smm_proposals_updated_at
  BEFORE UPDATE ON public.smm_proposals
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 3. DEDICATED CLIENT SMM WORKSPACE (Provisioned upon proposal acceptance)
CREATE TABLE IF NOT EXISTS public.smm_workspaces (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_code text NOT NULL UNIQUE DEFAULT ('WS-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  request_id uuid NOT NULL UNIQUE REFERENCES public.smm_requests(id) ON DELETE CASCADE,
  proposal_id uuid REFERENCES public.smm_proposals(id) ON DELETE SET NULL,
  business_user_id uuid REFERENCES public.user_profiles(id) ON DELETE SET NULL,
  brand_name text NOT NULL,
  account_manager text NOT NULL DEFAULT 'Ananya Verma (Account Lead)',
  strategist text NOT NULL DEFAULT 'Rohan Kulkarni (Social Strategist)',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('onboarding', 'active', 'paused', 'completed')),
  connected_accounts jsonb NOT NULL DEFAULT '[]'::jsonb,
  onboarding_checklist jsonb NOT NULL DEFAULT '[]'::jsonb,
  monthly_deliverables_summary jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_smm_workspaces_biz
  ON public.smm_workspaces (business_user_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_smm_workspaces_updated_at ON public.smm_workspaces;
CREATE TRIGGER trg_smm_workspaces_updated_at
  BEFORE UPDATE ON public.smm_workspaces
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 4. WORKSPACE CONTENT ITEMS (Approvals, Content Calendar & Publishing)
CREATE TABLE IF NOT EXISTS public.smm_content_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.smm_workspaces(id) ON DELETE CASCADE,
  title text NOT NULL,
  platform text NOT NULL,
  content_type text NOT NULL CHECK (content_type IN (
    'reel', 'carousel', 'static_post', 'story', 'video', 'ad_creative', 'thread'
  )),
  caption text NOT NULL DEFAULT '',
  hashtags text,
  media_url text,
  scheduled_for timestamptz NOT NULL,
  published_at timestamptz,
  published_url text,
  approval_status text NOT NULL DEFAULT 'pending_approval' CHECK (approval_status IN (
    'planned', 'pending_approval', 'changes_requested', 'approved', 'published'
  )),
  client_feedback text,
  created_by_role text NOT NULL DEFAULT 'admin',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_smm_content_workspace_sched
  ON public.smm_content_items (workspace_id, scheduled_for ASC);

DROP TRIGGER IF EXISTS trg_smm_content_updated_at ON public.smm_content_items;
CREATE TRIGGER trg_smm_content_updated_at
  BEFORE UPDATE ON public.smm_content_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 5. WORKSPACE PAID SOCIAL ADVERTISING CAMPAIGNS
CREATE TABLE IF NOT EXISTS public.smm_ad_campaigns (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.smm_workspaces(id) ON DELETE CASCADE,
  campaign_name text NOT NULL,
  platform text NOT NULL,
  objective text NOT NULL,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('planned', 'active', 'paused', 'completed')),
  budget numeric NOT NULL DEFAULT 0 CHECK (budget >= 0),
  spend numeric NOT NULL DEFAULT 0 CHECK (spend >= 0),
  impressions integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  leads integer NOT NULL DEFAULT 0,
  conversions integer NOT NULL DEFAULT 0,
  roas numeric NOT NULL DEFAULT 0,
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  end_date date,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_smm_ads_workspace
  ON public.smm_ad_campaigns (workspace_id, created_at DESC);

DROP TRIGGER IF EXISTS trg_smm_ads_updated_at ON public.smm_ad_campaigns;
CREATE TRIGGER trg_smm_ads_updated_at
  BEFORE UPDATE ON public.smm_ad_campaigns
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- 6. WORKSPACE SOCIAL ANALYTICS SNAPSHOTS
CREATE TABLE IF NOT EXISTS public.smm_analytics_snapshots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  workspace_id uuid NOT NULL REFERENCES public.smm_workspaces(id) ON DELETE CASCADE,
  period_label text NOT NULL,
  platform text NOT NULL,
  followers integer NOT NULL DEFAULT 0,
  follower_growth integer NOT NULL DEFAULT 0,
  reach integer NOT NULL DEFAULT 0,
  impressions integer NOT NULL DEFAULT 0,
  engagement_rate numeric NOT NULL DEFAULT 0,
  website_clicks integer NOT NULL DEFAULT 0,
  leads_generated integer NOT NULL DEFAULT 0,
  ad_spend numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_smm_analytics_workspace
  ON public.smm_analytics_snapshots (workspace_id, created_at ASC);

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS) & GRANTS
-- ============================================================================

GRANT SELECT, INSERT, UPDATE ON public.smm_requests TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.smm_proposals TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.smm_workspaces TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.smm_content_items TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.smm_ad_campaigns TO authenticated;
GRANT SELECT, INSERT, UPDATE ON public.smm_analytics_snapshots TO authenticated;

ALTER TABLE public.smm_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smm_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smm_workspaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smm_content_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smm_ad_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.smm_analytics_snapshots ENABLE ROW LEVEL SECURITY;

-- Helper function to avoid circular RLS checks
CREATE OR REPLACE FUNCTION public.can_access_smm_request(_request_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.smm_requests
    WHERE id = _request_id
      AND (business_user_id = _user_id OR public.is_admin(_user_id))
  );
$$;

CREATE OR REPLACE FUNCTION public.can_access_smm_workspace(_workspace_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.smm_workspaces
    WHERE id = _workspace_id
      AND (business_user_id = _user_id OR public.is_admin(_user_id))
  );
$$;

GRANT EXECUTE ON FUNCTION public.can_access_smm_request(uuid, uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.can_access_smm_workspace(uuid, uuid) TO authenticated;

-- smm_requests policies
DROP POLICY IF EXISTS "Businesses view own SMM requests" ON public.smm_requests;
CREATE POLICY "Businesses view own SMM requests"
  ON public.smm_requests FOR SELECT TO authenticated
  USING (business_user_id = auth.uid() OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Authenticated businesses submit SMM requests" ON public.smm_requests;
CREATE POLICY "Authenticated businesses submit SMM requests"
  ON public.smm_requests FOR INSERT TO authenticated
  WITH CHECK (business_user_id = auth.uid() OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Owners and admins update SMM requests" ON public.smm_requests;
CREATE POLICY "Owners and admins update SMM requests"
  ON public.smm_requests FOR UPDATE TO authenticated
  USING (business_user_id = auth.uid() OR public.is_admin(auth.uid()))
  WITH CHECK (business_user_id = auth.uid() OR public.is_admin(auth.uid()));

-- smm_proposals policies
DROP POLICY IF EXISTS "Authorized users access SMM proposals" ON public.smm_proposals;
CREATE POLICY "Authorized users access SMM proposals"
  ON public.smm_proposals FOR ALL TO authenticated
  USING (public.can_access_smm_request(request_id, auth.uid()))
  WITH CHECK (public.can_access_smm_request(request_id, auth.uid()));

-- smm_workspaces policies
DROP POLICY IF EXISTS "Authorized users access SMM workspaces" ON public.smm_workspaces;
CREATE POLICY "Authorized users access SMM workspaces"
  ON public.smm_workspaces FOR ALL TO authenticated
  USING (business_user_id = auth.uid() OR public.is_admin(auth.uid()))
  WITH CHECK (business_user_id = auth.uid() OR public.is_admin(auth.uid()));

-- smm_content_items policies
DROP POLICY IF EXISTS "Authorized users manage workspace content" ON public.smm_content_items;
CREATE POLICY "Authorized users manage workspace content"
  ON public.smm_content_items FOR ALL TO authenticated
  USING (public.can_access_smm_workspace(workspace_id, auth.uid()))
  WITH CHECK (public.can_access_smm_workspace(workspace_id, auth.uid()));

-- smm_ad_campaigns policies
DROP POLICY IF EXISTS "Authorized users manage workspace ad campaigns" ON public.smm_ad_campaigns;
CREATE POLICY "Authorized users manage workspace ad campaigns"
  ON public.smm_ad_campaigns FOR ALL TO authenticated
  USING (public.can_access_smm_workspace(workspace_id, auth.uid()))
  WITH CHECK (public.can_access_smm_workspace(workspace_id, auth.uid()));

-- smm_analytics_snapshots policies
DROP POLICY IF EXISTS "Authorized users manage workspace analytics" ON public.smm_analytics_snapshots;
CREATE POLICY "Authorized users manage workspace analytics"
  ON public.smm_analytics_snapshots FOR ALL TO authenticated
  USING (public.can_access_smm_workspace(workspace_id, auth.uid()))
  WITH CHECK (public.can_access_smm_workspace(workspace_id, auth.uid()));
