-- ============================================================================
-- Seed Realistic Influencer Analytics Data into Supabase
-- Populates Profile Events, Business Interactions, Orders, Immutable Ledger,
-- Payouts, Campaign Events, Brand Outreach, and Social Audience Snapshots
-- for every influencer account in public.user_profiles.
--
-- Recommended order in Supabase SQL Editor:
--   1. 20261206124500_brand_campaign_marketplace.sql
--   2. 20261206131500_seed_brands_and_campaigns.sql
--   3. 20261206144500_influencer_analytics_dashboard.sql
--   4. 20261206172000_seed_influencer_analytics_data.sql  (this file)
-- ============================================================================

DO $$
DECLARE
  v_inf record;
  v_inf_id uuid;
  v_suffix text;
  v_b1 uuid;
  v_b2 uuid;
  v_b3 uuid;
  v_b4 uuid;
  v_b5 uuid;
  v_b6 uuid;
  v_c1 uuid;
  v_c2 uuid;
  v_c3 uuid;
  v_c4 uuid;
  v_sources text[] := ARRAY[
    'search', 'brand_marketplace', 'campaign_listings', 'recommended_influencers',
    'category_browsing', 'direct_profile_link', 'shared_profile_link', 'other'
  ];
  v_day integer;
  v_src text;
  v_biz uuid;
  v_idx integer;
BEGIN
  -- Lookup seeded brands if available in business_profiles
  SELECT id INTO v_b1 FROM public.business_profiles WHERE id = '11111111-1111-4111-8111-111111111101';
  SELECT id INTO v_b2 FROM public.business_profiles WHERE id = '11111111-1111-4111-8111-111111111102';
  SELECT id INTO v_b3 FROM public.business_profiles WHERE id = '11111111-1111-4111-8111-111111111103';
  SELECT id INTO v_b4 FROM public.business_profiles WHERE id = '11111111-1111-4111-8111-111111111104';
  SELECT id INTO v_b5 FROM public.business_profiles WHERE id = '11111111-1111-4111-8111-111111111105';
  SELECT id INTO v_b6 FROM public.business_profiles WHERE id = '11111111-1111-4111-8111-111111111106';

  -- Lookup seeded campaigns if public.campaigns exists
  IF to_regclass('public.campaigns') IS NOT NULL THEN
    EXECUTE 'SELECT id FROM public.campaigns ORDER BY created_at DESC LIMIT 1 OFFSET 0' INTO v_c1;
    EXECUTE 'SELECT id FROM public.campaigns ORDER BY created_at DESC LIMIT 1 OFFSET 1' INTO v_c2;
    EXECUTE 'SELECT id FROM public.campaigns ORDER BY created_at DESC LIMIT 1 OFFSET 2' INTO v_c3;
    EXECUTE 'SELECT id FROM public.campaigns ORDER BY created_at DESC LIMIT 1 OFFSET 3' INTO v_c4;
  END IF;

  -- Seed analytics for EVERY influencer (and admin preview) user in public.user_profiles
  FOR v_inf IN
    SELECT id FROM public.user_profiles WHERE role IN ('influencer'::user_role, 'admin'::user_role)
  LOOP
    v_inf_id := v_inf.id;
    v_suffix := upper(substr(replace(v_inf_id::text, '-', ''), 1, 4));

    -- Skip if already seeded for this influencer (idempotent)
    IF EXISTS (
      SELECT 1 FROM public.influencer_order_analytics
      WHERE influencer_id = v_inf_id AND order_code LIKE ('ORD-IC-' || v_suffix || '-%')
    ) THEN
      CONTINUE;
    END IF;

    -- ------------------------------------------------------------------------
    -- 1. PROFILE EVENTS across last 58 days (current + previous 30-day window)
    -- ------------------------------------------------------------------------
    FOR v_day IN 0..57 LOOP
      -- Higher traffic in the recent 30 days to show realistic growth
      FOR v_idx IN 1..(CASE WHEN v_day < 30 THEN 4 ELSE 2 END) LOOP
        v_src := v_sources[1 + ((v_day + v_idx) % array_length(v_sources, 1))];
        v_biz := CASE ((v_day + v_idx) % 7)
          WHEN 0 THEN v_b1
          WHEN 1 THEN v_b2
          WHEN 2 THEN v_b3
          WHEN 3 THEN v_b4
          WHEN 4 THEN v_b5
          WHEN 5 THEN v_b6
          ELSE NULL
        END;

        INSERT INTO public.influencer_profile_events (
          influencer_id, business_id, event_type, event_source,
          session_key, event_date, allow_business_identity, created_at
        )
        VALUES (
          v_inf_id,
          v_biz,
          'profile_view',
          v_src,
          'seed-pv-' || v_day || '-' || v_idx,
          (CURRENT_DATE - v_day),
          (v_biz IS NOT NULL),
          now() - (v_day || ' days')::interval - ((v_idx * 2) || ' hours')::interval
        )
        ON CONFLICT DO NOTHING;
      END LOOP;

      -- Add engagement actions every 2-3 days
      IF v_day % 2 = 0 THEN
        INSERT INTO public.influencer_profile_events (
          influencer_id, business_id, event_type, event_source,
          session_key, event_date, allow_business_identity, created_at
        )
        VALUES
          (v_inf_id, v_b1, 'service_viewed', 'brand_marketplace', 'seed-sv-' || v_day, (CURRENT_DATE - v_day), true, now() - (v_day || ' days')::interval),
          (v_inf_id, v_b2, 'campaign_viewed', 'campaign_listings', 'seed-cv-' || v_day, (CURRENT_DATE - v_day), true, now() - (v_day || ' days')::interval)
        ON CONFLICT DO NOTHING;
      END IF;

      IF v_day % 4 = 0 THEN
        INSERT INTO public.influencer_profile_events (
          influencer_id, business_id, event_type, event_source,
          session_key, event_date, allow_business_identity, created_at
        )
        VALUES
          (v_inf_id, v_b3, 'profile_saved', 'search', 'seed-ps-' || v_day, (CURRENT_DATE - v_day), true, now() - (v_day || ' days')::interval),
          (v_inf_id, v_b4, 'contact_clicked', 'recommended_influencers', 'seed-cc-' || v_day, (CURRENT_DATE - v_day), true, now() - (v_day || ' days')::interval),
          (v_inf_id, v_b5, 'social_link_clicked', 'direct_profile_link', 'seed-sl-' || v_day, (CURRENT_DATE - v_day), true, now() - (v_day || ' days')::interval)
        ON CONFLICT DO NOTHING;
      END IF;

      IF v_day % 6 = 0 THEN
        INSERT INTO public.influencer_profile_events (
          influencer_id, business_id, event_type, event_source,
          session_key, event_date, allow_business_identity, created_at
        )
        VALUES
          (v_inf_id, v_b1, 'enquiry_sent', 'brand_marketplace', 'seed-eq-' || v_day, (CURRENT_DATE - v_day), true, now() - (v_day || ' days')::interval),
          (v_inf_id, v_b2, 'invitation_sent', 'recommended_influencers', 'seed-inv-' || v_day, (CURRENT_DATE - v_day), true, now() - (v_day || ' days')::interval),
          (v_inf_id, v_b6, 'profile_shared', 'shared_profile_link', 'seed-sh-' || v_day, (CURRENT_DATE - v_day), false, now() - (v_day || ' days')::interval),
          (v_inf_id, v_b4, 'website_clicked', 'category_browsing', 'seed-wb-' || v_day, (CURRENT_DATE - v_day), true, now() - (v_day || ' days')::interval)
        ON CONFLICT DO NOTHING;
      END IF;
    END LOOP;

    -- ------------------------------------------------------------------------
    -- 2. BUSINESS VISITOR INTERACTIONS (Privacy-aware)
    -- ------------------------------------------------------------------------
    IF v_b1 IS NOT NULL THEN
      INSERT INTO public.influencer_business_interactions (
        influencer_id, business_id, first_visit_at, last_visit_at, total_visits,
        actions_taken, interest_status, privacy_consent_granted
      )
      VALUES
        (v_inf_id, v_b1, now() - interval '28 days', now() - interval '1 day', 11, ARRAY['Viewed Profile', 'Saved Profile', 'Contacted', 'Converted to Order'], 'converted_to_order', true),
        (v_inf_id, v_b2, now() - interval '24 days', now() - interval '2 days', 8, ARRAY['Viewed Profile', 'Sent Invitation', 'Converted to Order'], 'converted_to_order', true),
        (v_inf_id, v_b3, now() - interval '19 days', now() - interval '3 days', 6, ARRAY['Viewed Profile', 'Saved Profile', 'Submitted Proposal'], 'submitted_proposal', true),
        (v_inf_id, v_b4, now() - interval '16 days', now() - interval '4 days', 5, ARRAY['Viewed Profile', 'Contacted'], 'contacted', true),
        (v_inf_id, v_b5, now() - interval '12 days', now() - interval '5 days', 4, ARRAY['Viewed Profile', 'Sent Invitation'], 'sent_invitation', true),
        (v_inf_id, v_b6, now() - interval '9 days',  now() - interval '2 days', 3, ARRAY['Viewed Profile', 'Saved Profile'], 'saved_profile', false)
      ON CONFLICT (influencer_id, business_id) DO NOTHING;
    END IF;

    -- ------------------------------------------------------------------------
    -- 3. ORDER ANALYTICS (Completed orders auto-populate immutable ledger!)
    -- ------------------------------------------------------------------------
    INSERT INTO public.influencer_order_analytics (
      order_code, influencer_id, business_id, business_name, business_category,
      campaign_id, service_name, service_type, platform, deliverables,
      order_date, accepted_date, expected_delivery_date, actual_completion_date,
      order_amount, platform_commission, payment_processing_fee, refund_adjustment,
      order_status, payment_status, acquisition_channel, custom_requirements,
      timeline, delivery_links
    )
    VALUES
      -- Completed orders in current 30-day period
      (
        'ORD-IC-' || v_suffix || '-01', v_inf_id, v_b1, 'Aura Botanics', 'Beauty & Personal Care',
        v_c1, 'Instagram Reel + Story Bundle', 'reel', 'instagram',
        '[{"type":"Instagram Reel","count":2},{"type":"Instagram Story","count":3}]'::jsonb,
        now() - interval '4 days', now() - interval '4 days' + interval '3 hours',
        now() - interval '1 day', now() - interval '1 day',
        38000, 3800, 760, 0, 'completed', 'paid', 'campaign',
        'Highlight Vitamin-C serum texture under natural morning light.',
        '[{"step":"Order Placed","timestamp":"4 days ago","status":"done"},{"step":"Accepted","timestamp":"4 days ago","status":"done"},{"step":"Delivered & Approved","timestamp":"1 day ago","status":"done"}]'::jsonb,
        '[{"platform":"Instagram","url":"https://instagram.com/reel/aura-summer","label":"Main Reel"}]'::jsonb
      ),
      (
        'ORD-IC-' || v_suffix || '-02', v_inf_id, v_b4, 'PulseWear Audio', 'Technology',
        v_c2, 'YouTube Dedicated Tech Review', 'youtube_video', 'youtube',
        '[{"type":"YouTube Video","count":1},{"type":"YouTube Short","count":1}]'::jsonb,
        now() - interval '8 days', now() - interval '8 days' + interval '2 hours',
        now() - interval '3 days', now() - interval '4 days',
        52000, 5200, 1040, 0, 'completed', 'paid', 'profile',
        'Include ANC mic comparison and battery life test.',
        '[{"step":"Order Placed","timestamp":"8 days ago","status":"done"},{"step":"Completed","timestamp":"4 days ago","status":"done"}]'::jsonb,
        '[{"platform":"YouTube","url":"https://youtube.com/watch?v=pulsewear-anc","label":"Full Review"}]'::jsonb
      ),
      (
        'ORD-IC-' || v_suffix || '-03', v_inf_id, v_b2, 'Veloce Streetwear', 'Fashion',
        v_c3, 'Streetwear Lookbook Reel Package', 'reel', 'instagram',
        '[{"type":"Instagram Reel","count":2},{"type":"Carousel Post","count":1}]'::jsonb,
        now() - interval '13 days', now() - interval '13 days' + interval '4 hours',
        now() - interval '8 days', now() - interval '9 days',
        26000, 2600, 520, 0, 'completed', 'paid', 'brand_outreach',
        'Urban daylight backdrop with 3 outfit transitions.',
        '[{"step":"Order Placed","timestamp":"13 days ago","status":"done"},{"step":"Completed","timestamp":"9 days ago","status":"done"}]'::jsonb,
        '[{"platform":"Instagram","url":"https://instagram.com/reel/veloce-drop","label":"Lookbook Reel"}]'::jsonb
      ),
      (
        'ORD-IC-' || v_suffix || '-04', v_inf_id, v_b3, 'Katha Specialty Coffee', 'Food & Beverage',
        v_c4, 'Café Experience Video & Facebook Reel', 'post', 'facebook',
        '[{"type":"Facebook Reel","count":1},{"type":"Instagram Story","count":4}]'::jsonb,
        now() - interval '18 days', now() - interval '18 days' + interval '5 hours',
        now() - interval '14 days', now() - interval '14 days',
        18500, 1850, 370, 0, 'completed', 'paid', 'repeat',
        'Showcase cold brew tasting flight and café vibe.',
        '[{"step":"Order Placed","timestamp":"18 days ago","status":"done"},{"step":"Completed","timestamp":"14 days ago","status":"done"}]'::jsonb,
        '[{"platform":"Facebook","url":"https://facebook.com/reel/katha-coldbrew","label":"Café Reel"}]'::jsonb
      ),
      (
        'ORD-IC-' || v_suffix || '-05', v_inf_id, v_b1, 'Aura Botanics', 'Beauty & Personal Care',
        v_c1, 'Product Launch Twitter Thread + Reel', 'post', 'twitter',
        '[{"type":"X Thread","count":1},{"type":"Instagram Story","count":2}]'::jsonb,
        now() - interval '23 days', now() - interval '23 days' + interval '2 hours',
        now() - interval '19 days', now() - interval '20 days',
        16000, 1600, 320, 0, 'completed', 'paid', 'repeat',
        'Ingredient breakdown thread with dermatologist quotes.',
        '[{"step":"Completed","timestamp":"20 days ago","status":"done"}]'::jsonb,
        '[{"platform":"Twitter","url":"https://x.com/status/aura-launch","label":"Launch Thread"}]'::jsonb
      ),
      -- Active / Pending orders in current period
      (
        'ORD-IC-' || v_suffix || '-06', v_inf_id, v_b5, 'Nomad Trails Co.', 'Travel & Tourism',
        NULL, 'Weekend Travel Vlog Integration', 'youtube_video', 'youtube',
        '[{"type":"YouTube Integration","count":1},{"type":"Instagram Reel","count":1}]'::jsonb,
        now() - interval '3 days', now() - interval '3 days' + interval '3 hours',
        now() + interval '5 days', NULL,
        34000, 3400, 680, 0, 'in_progress', 'escrow', 'brand_outreach',
        'Feature 60-second mid-roll highlighting Coorg boutique stay.',
        '[{"step":"Order Placed","timestamp":"3 days ago","status":"done"},{"step":"In Production","timestamp":"Today","status":"active"}]'::jsonb,
        '[]'::jsonb
      ),
      (
        'ORD-IC-' || v_suffix || '-07', v_inf_id, v_b6, 'Kinetix Activewear', 'Fitness & Healthcare',
        NULL, 'Morning Workout Reel & Story Set', 'reel', 'instagram',
        '[{"type":"Instagram Reel","count":1},{"type":"Instagram Story","count":3}]'::jsonb,
        now() - interval '2 days', now() - interval '2 days' + interval '1 hour',
        now() + interval '3 days', NULL,
        22000, 2200, 440, 0, 'awaiting_business_approval', 'escrow', 'campaign',
        'Draft uploaded for brand review.',
        '[{"step":"Draft Submitted","timestamp":"Today","status":"active"}]'::jsonb,
        '[{"platform":"Instagram","url":"https://drive.google.com/draft-kinetix","label":"Preview Cut"}]'::jsonb
      ),
      (
        'ORD-IC-' || v_suffix || '-08', v_inf_id, v_b2, 'Veloce Streetwear', 'Fashion',
        NULL, 'Festive Drop Carousel + Story', 'story', 'instagram',
        '[{"type":"Instagram Story","count":4}]'::jsonb,
        now() - interval '1 day', NULL,
        now() + interval '7 days', NULL,
        14000, 1400, 280, 0, 'awaiting_acceptance', 'pending', 'profile',
        'Awaiting creator acceptance.',
        '[{"step":"Order Received","timestamp":"Yesterday","status":"active"}]'::jsonb,
        '[]'::jsonb
      ),
      -- Cancelled order (excluded from completed earnings)
      (
        'ORD-IC-' || v_suffix || '-09', v_inf_id, v_b4, 'PulseWear Audio', 'Technology',
        NULL, 'Flash Sale Story Shoutout', 'story', 'instagram',
        '[{"type":"Instagram Story","count":2}]'::jsonb,
        now() - interval '11 days', NULL,
        now() - interval '9 days', NULL,
        9000, 0, 0, 0, 'cancelled', 'refunded', 'direct',
        'Flash sale rescheduled by brand.',
        '[{"step":"Cancelled","timestamp":"10 days ago","status":"cancelled"}]'::jsonb,
        '[]'::jsonb
      ),
      -- Previous 30-day period completed orders (for realistic period-over-period growth!)
      (
        'ORD-IC-' || v_suffix || '-10', v_inf_id, v_b1, 'Aura Botanics', 'Beauty & Personal Care',
        v_c1, 'Skincare Routine Reel', 'reel', 'instagram',
        '[{"type":"Instagram Reel","count":1}]'::jsonb,
        now() - interval '36 days', now() - interval '36 days' + interval '4 hours',
        now() - interval '32 days', now() - interval '32 days',
        29000, 2900, 580, 0, 'completed', 'paid', 'campaign',
        'Morning skincare routine feature.',
        '[{"step":"Completed","timestamp":"32 days ago","status":"done"}]'::jsonb,
        '[]'::jsonb
      ),
      (
        'ORD-IC-' || v_suffix || '-11', v_inf_id, v_b4, 'PulseWear Audio', 'Technology',
        v_c2, 'YouTube Shorts Audio Test', 'youtube_video', 'youtube',
        '[{"type":"YouTube Short","count":2}]'::jsonb,
        now() - interval '44 days', now() - interval '44 days' + interval '5 hours',
        now() - interval '40 days', now() - interval '40 days',
        36000, 3600, 720, 0, 'completed', 'paid', 'profile',
        'Outdoor commute audio test.',
        '[{"step":"Completed","timestamp":"40 days ago","status":"done"}]'::jsonb,
        '[]'::jsonb
      ),
      (
        'ORD-IC-' || v_suffix || '-12', v_inf_id, v_b2, 'Veloce Streetwear', 'Fashion',
        v_c3, 'Autumn Capsule Lookbook', 'reel', 'instagram',
        '[{"type":"Instagram Reel","count":1},{"type":"Instagram Post","count":1}]'::jsonb,
        now() - interval '50 days', now() - interval '50 days' + interval '6 hours',
        now() - interval '45 days', now() - interval '45 days',
        24000, 2400, 480, 0, 'completed', 'paid', 'brand_outreach',
        'Street photography lookbook.',
        '[{"step":"Completed","timestamp":"45 days ago","status":"done"}]'::jsonb,
        '[]'::jsonb
      );

    -- ------------------------------------------------------------------------
    -- 4. PAYOUT HISTORY
    -- ------------------------------------------------------------------------
    INSERT INTO public.influencer_payouts (
      payout_reference, influencer_id, gross_amount, platform_fee, tax_withheld, net_payout,
      payment_method, payment_method_summary, payout_status, requested_at, paid_at
    )
    VALUES
      ('PAY-IC-' || v_suffix || '-01', v_inf_id, 62000, 0, 6200, 55800, 'bank_transfer', 'HDFC Bank •••• 4821', 'paid', now() - interval '35 days', now() - interval '33 days'),
      ('PAY-IC-' || v_suffix || '-02', v_inf_id, 48000, 0, 4800, 43200, 'upi', 'creator@okhdfcbank', 'paid', now() - interval '15 days', now() - interval '14 days'),
      ('PAY-IC-' || v_suffix || '-03', v_inf_id, 35000, 0, 3500, 31500, 'bank_transfer', 'HDFC Bank •••• 4821', 'processing', now() - interval '2 days', NULL),
      ('PAY-IC-' || v_suffix || '-04', v_inf_id, 18000, 0, 1800, 16200, 'upi', 'creator@okhdfcbank', 'pending', now() - interval '6 hours', NULL)
    ON CONFLICT (payout_reference) DO NOTHING;

    -- ------------------------------------------------------------------------
    -- 5. CAMPAIGN EVENTS (if campaigns exist)
    -- ------------------------------------------------------------------------
    IF v_c1 IS NOT NULL THEN
      FOR v_day IN 1..20 LOOP
        INSERT INTO public.influencer_campaign_events (
          influencer_id, campaign_id, business_id, event_type, event_source, session_key, event_date, created_at
        )
        VALUES
          (v_inf_id, v_c1, v_b1, 'campaign_impression', 'campaign_listings', 'seed-ci-1-' || v_day, CURRENT_DATE - v_day, now() - (v_day || ' days')::interval),
          (v_inf_id, v_c1, v_b1, 'campaign_detail_view', 'campaign_listings', 'seed-cd-1-' || v_day, CURRENT_DATE - v_day, now() - (v_day || ' days')::interval)
        ON CONFLICT DO NOTHING;
      END LOOP;

      INSERT INTO public.influencer_campaign_events (
        influencer_id, campaign_id, business_id, event_type, event_source, event_date, created_at
      )
      VALUES
        (v_inf_id, v_c1, v_b1, 'campaign_application_received', 'campaign_listings', CURRENT_DATE - 10, now() - interval '10 days'),
        (v_inf_id, v_c1, v_b1, 'campaign_application_accepted', 'campaign_listings', CURRENT_DATE - 8,  now() - interval '8 days'),
        (v_inf_id, v_c1, v_b1, 'campaign_order_created',        'campaign_listings', CURRENT_DATE - 6,  now() - interval '6 days'),
        (v_inf_id, v_c1, v_b1, 'campaign_order_completed',      'campaign_listings', CURRENT_DATE - 2,  now() - interval '2 days');
    END IF;

    IF v_c2 IS NOT NULL THEN
      FOR v_day IN 1..14 LOOP
        INSERT INTO public.influencer_campaign_events (
          influencer_id, campaign_id, business_id, event_type, event_source, session_key, event_date, created_at
        )
        VALUES
          (v_inf_id, v_c2, v_b4, 'campaign_impression', 'campaign_listings', 'seed-ci-2-' || v_day, CURRENT_DATE - v_day, now() - (v_day || ' days')::interval),
          (v_inf_id, v_c2, v_b4, 'campaign_detail_view', 'campaign_listings', 'seed-cd-2-' || v_day, CURRENT_DATE - v_day, now() - (v_day || ' days')::interval)
        ON CONFLICT DO NOTHING;
      END LOOP;

      INSERT INTO public.influencer_campaign_events (
        influencer_id, campaign_id, business_id, event_type, event_source, event_date, created_at
      )
      VALUES
        (v_inf_id, v_c2, v_b4, 'campaign_application_received', 'campaign_listings', CURRENT_DATE - 12, now() - interval '12 days'),
        (v_inf_id, v_c2, v_b4, 'campaign_application_accepted', 'campaign_listings', CURRENT_DATE - 11, now() - interval '11 days'),
        (v_inf_id, v_c2, v_b4, 'campaign_order_completed',      'campaign_listings', CURRENT_DATE - 4,  now() - interval '4 days');
    END IF;

    -- ------------------------------------------------------------------------
    -- 6. BRAND OUTREACH EVENTS & PROPOSALS
    -- ------------------------------------------------------------------------
    INSERT INTO public.influencer_brand_outreach_events (
      influencer_id, brand_id, brand_name, brand_industry, brand_location,
      event_type, proposal_service_offered, proposed_price, proposal_status,
      final_order_value, earnings, session_key, event_date, created_at
    )
    VALUES
      (v_inf_id, v_b1, 'Aura Botanics', 'Beauty & Personal Care', 'Mumbai, Maharashtra', 'brand_profile_view', NULL, NULL, NULL, 0, 0, 'seed-bo-1', CURRENT_DATE - 20, now() - interval '20 days'),
      (v_inf_id, v_b1, 'Aura Botanics', 'Beauty & Personal Care', 'Mumbai, Maharashtra', 'brand_followed', NULL, NULL, NULL, 0, 0, NULL, CURRENT_DATE - 19, now() - interval '19 days'),
      (v_inf_id, v_b1, 'Aura Botanics', 'Beauty & Personal Care', 'Mumbai, Maharashtra', 'collaboration_proposal_accepted', 'Skincare Glow Reel Bundle', 38000, 'accepted', 38000, 33440, NULL, CURRENT_DATE - 15, now() - interval '15 days'),
      (v_inf_id, v_b2, 'Veloce Streetwear', 'Fashion', 'Bengaluru, Karnataka', 'brand_profile_view', NULL, NULL, NULL, 0, 0, 'seed-bo-2', CURRENT_DATE - 18, now() - interval '18 days'),
      (v_inf_id, v_b2, 'Veloce Streetwear', 'Fashion', 'Bengaluru, Karnataka', 'brand_saved', NULL, NULL, NULL, 0, 0, NULL, CURRENT_DATE - 17, now() - interval '17 days'),
      (v_inf_id, v_b2, 'Veloce Streetwear', 'Fashion', 'Bengaluru, Karnataka', 'collaboration_proposal_accepted', 'Streetwear Lookbook Reel Package', 26000, 'accepted', 26000, 22880, NULL, CURRENT_DATE - 14, now() - interval '14 days'),
      (v_inf_id, v_b5, 'Nomad Trails Co.', 'Travel & Tourism', 'Jaipur, Rajasthan', 'brand_profile_view', NULL, NULL, NULL, 0, 0, 'seed-bo-3', CURRENT_DATE - 10, now() - interval '10 days'),
      (v_inf_id, v_b5, 'Nomad Trails Co.', 'Travel & Tourism', 'Jaipur, Rajasthan', 'collaboration_proposal_viewed', 'Weekend Travel Vlog Integration', 34000, 'viewed', 0, 0, NULL, CURRENT_DATE - 7, now() - interval '7 days'),
      (v_inf_id, v_b3, 'Katha Specialty Coffee', 'Food & Beverage', 'Hyderabad, Telangana', 'collaboration_proposal_sent', 'Cold Brew Tasting Series', 19000, 'pending', 0, 0, NULL, CURRENT_DATE - 4, now() - interval '4 days'),
      (v_inf_id, v_b6, 'Kinetix Activewear', 'Fitness & Healthcare', 'Pune, Maharashtra', 'collaboration_proposal_rejected', 'Athleisure Haul Video', 28000, 'rejected', 0, 0, NULL, CURRENT_DATE - 9, now() - interval '9 days')
    ON CONFLICT DO NOTHING;

    -- ------------------------------------------------------------------------
    -- 7. AUDIENCE & SOCIAL METRICS SNAPSHOTS (With Demographics)
    -- ------------------------------------------------------------------------
    IF NOT EXISTS (
      SELECT 1 FROM public.influencer_social_metrics_snapshots WHERE influencer_id = v_inf_id
    ) THEN
      INSERT INTO public.influencer_social_metrics_snapshots (
        influencer_id, platform, account_name, data_source,
        followers_count, follower_growth, engagement_rate,
        avg_likes, avg_comments, avg_views, avg_reach, video_completion_rate,
        audience_gender, audience_age_groups, top_countries, top_cities, audience_interests, synced_at
      )
      VALUES
        (
          v_inf_id, 'instagram', '@creator_official', 'api',
          184500, 6420, 4.8,
          8920, 342, 64500, 142000, 68.4,
          '{"Female": 58, "Male": 40, "Other": 2}'::jsonb,
          '{"18-24": 39, "25-34": 41, "35-44": 14, "45+": 6}'::jsonb,
          '[{"name":"India","percentage":84},{"name":"UAE","percentage":6},{"name":"United States","percentage":5},{"name":"United Kingdom","percentage":3},{"name":"Singapore","percentage":2}]'::jsonb,
          '[{"name":"Mumbai","percentage":24},{"name":"Bengaluru","percentage":21},{"name":"Delhi NCR","percentage":19},{"name":"Hyderabad","percentage":14},{"name":"Pune","percentage":11}]'::jsonb,
          '[{"name":"Lifestyle & Fashion","percentage":34},{"name":"Beauty & Skincare","percentage":26},{"name":"Tech & Gadgets","percentage":18},{"name":"Food & Cafes","percentage":14},{"name":"Travel","percentage":8}]'::jsonb,
          now() - interval '2 hours'
        ),
        (
          v_inf_id, 'youtube', 'Creator Studio India', 'verified',
          96400, 3180, 5.4,
          5410, 420, 48200, 81500, 62.1,
          '{"Female": 46, "Male": 52, "Other": 2}'::jsonb,
          '{"18-24": 34, "25-34": 44, "35-44": 16, "45+": 6}'::jsonb,
          '[{"name":"India","percentage":88},{"name":"United States","percentage":5},{"name":"Canada","percentage":4},{"name":"UAE","percentage":3}]'::jsonb,
          '[{"name":"Bengaluru","percentage":26},{"name":"Mumbai","percentage":22},{"name":"Delhi NCR","percentage":20},{"name":"Chennai","percentage":12}]'::jsonb,
          '[{"name":"Tech Reviews","percentage":38},{"name":"Creator Lifestyle","percentage":29},{"name":"Product Unboxings","percentage":21},{"name":"Travel Vlogs","percentage":12}]'::jsonb,
          now() - interval '4 hours'
        ),
        (
          v_inf_id, 'facebook', 'Creator Official Page', 'verified',
          42800, 950, 2.9,
          1240, 88, 15600, 31200, 54.0,
          '{}'::jsonb, '{}'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
          now() - interval '6 hours'
        ),
        (
          v_inf_id, 'twitter', '@creator_live', 'manual',
          28300, 740, 3.3,
          680, 54, 9800, 19400, NULL,
          '{}'::jsonb, '{}'::jsonb, '[]'::jsonb, '[]'::jsonb, '[]'::jsonb,
          now() - interval '8 hours'
        );
    END IF;
  END LOOP;
END $$;
