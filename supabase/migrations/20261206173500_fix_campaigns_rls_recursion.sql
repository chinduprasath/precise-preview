-- ============================================================================
-- Hotfix: Eliminate infinite RLS recursion (42P17) between
-- public.campaigns and public.campaign_applications
-- ============================================================================

CREATE OR REPLACE FUNCTION public.is_campaign_applicant(_campaign_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.campaign_applications
    WHERE campaign_id = _campaign_id
      AND influencer_user_id = _user_id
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
    SELECT 1
    FROM public.campaigns
    WHERE id = _campaign_id
      AND business_user_id = _user_id
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_campaign_applicant(uuid, uuid) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION public.is_campaign_owner(uuid, uuid) TO anon, authenticated;

-- Recreate non-recursive SELECT policy on public.campaigns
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

-- Recreate non-recursive SELECT & UPDATE policies on public.campaign_applications
DROP POLICY IF EXISTS "Participants view relevant applications" ON public.campaign_applications;
CREATE POLICY "Participants view relevant applications"
  ON public.campaign_applications FOR SELECT
  TO authenticated
  USING (
    auth.uid() = influencer_user_id
    OR public.is_admin(auth.uid())
    OR public.is_campaign_owner(campaign_id, auth.uid())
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
