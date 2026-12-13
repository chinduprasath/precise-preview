import type {
  SmmAdCampaign,
  SmmAnalyticsSnapshot,
  SmmContentApprovalStatus,
  SmmContentItem,
  SmmProposal,
  SmmRequest,
  SmmRequestStatus,
  SmmWorkspace,
  SmmWorkspaceBundle,
} from '@/types/smm';

const SMM_STORAGE_KEY = 'influenceconnect_smm_ops_store_v1';

interface LocalSmmDatabase {
  requests: SmmRequest[];
  proposals: SmmProposal[];
  workspaces: SmmWorkspace[];
  contentItems: SmmContentItem[];
  adCampaigns: SmmAdCampaign[];
  analytics: SmmAnalyticsSnapshot[];
}

const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();
const daysFromNow = (d: number) => new Date(Date.now() + d * 86_400_000).toISOString();

const createInitialSmmDb = (): LocalSmmDatabase => {
  const req1Id = 'smm-req-demo-001';
  const prop1Id = 'smm-prop-demo-001';
  const ws1Id = 'smm-ws-demo-001';

  const req2Id = 'smm-req-demo-002';
  const prop2Id = 'smm-prop-demo-002';

  return {
    requests: [
      {
        id: req1Id,
        request_code: 'SMM-2026-A84K2P',
        business_user_id: null,
        status: 'service_active',
        business_info: {
          company_name: 'Aura Botanics',
          contact_name: 'Meera Kapoor',
          email: 'meera@aurabotanics.in',
          phone: '+91 98201 44210',
          industry: 'Beauty & Personal Care',
          website: 'https://aurabotanics.in',
          location: 'Mumbai, Maharashtra',
          company_size: '11–50 employees',
          presence_stage: 'growing',
        },
        platforms_data: [
          {
            platform: 'instagram',
            profile_url: 'https://instagram.com/aurabotanics.in',
            handle: '@aurabotanics.in',
            followers: '48,500',
            posting_frequency: '3–4 times/week',
            has_ad_account: true,
          },
          {
            platform: 'youtube',
            profile_url: 'https://youtube.com/@aurabotanics',
            handle: '@aurabotanics',
            followers: '14,200',
            posting_frequency: 'Weekly Shorts',
            has_ad_account: true,
          },
        ],
        services_data: {
          selected_services: [
            'full_account_management',
            'content_creation',
            'content_calendar',
            'paid_advertising',
            'analytics_reporting',
          ],
          paid_ad_spend: '₹1,50,000 / month',
          target_roas_or_cpa: '3.5x ROAS',
          content_shoot_mode: 'hybrid',
          monthly_deliverables_volume: '16 Reels, 12 Carousels, 30 Stories',
        },
        objectives_data: {
          primary_objectives: ['E-commerce Sales & Conversions', 'Brand Awareness & Reach'],
          target_audience_age: '22–38',
          target_audience_gender: 'Primarily Female (80%)',
          target_locations: 'Mumbai, Bengaluru, Delhi NCR, Hyderabad',
          audience_interests: 'Clean skincare, dermatology, holistic beauty',
          competitors: 'Minimalist, Dot & Key, Plum',
          brand_voice: 'Warm, science-backed, calm & transparent',
          content_guidelines: 'Clean natural daylight aesthetic, no exaggerated claims.',
          key_kpis: 'ROAS, monthly D2C orders, saves & shares rate',
        },
        budget_timeline_data: {
          monthly_budget_range: '₹1,00,000 – ₹2,00,000 / month',
          preferred_start_date: daysAgo(18).slice(0, 10),
          contract_duration: '6 Months (Growth Retainer)',
          attachments: [
            {
              name: 'Aura-Botanics-Brand-Guidelines-2026.pdf',
              size: 2450000,
              type: 'application/pdf',
              uploaded_at: daysAgo(20),
            },
          ],
          additional_notes: 'Focus heavily on SPF 50 Gel Sunscreen launch this quarter.',
        },
        assigned_manager: 'Ananya Verma (Account Lead)',
        internal_notes: 'Workspace active. Weekly Monday review call scheduled.',
        created_at: daysAgo(20),
        updated_at: daysAgo(1),
        workspace_id: ws1Id,
      },
      {
        id: req2Id,
        request_code: 'SMM-2026-V92M4T',
        business_user_id: null,
        status: 'proposal_sent',
        business_info: {
          company_name: 'Veloce Streetwear',
          contact_name: 'Kabir Menon',
          email: 'kabir@velocestreet.co',
          phone: '+91 99001 77432',
          industry: 'Fashion & Apparel',
          website: 'https://velocestreet.co',
          location: 'Bengaluru, Karnataka',
          company_size: '11–50 employees',
          presence_stage: 'established',
        },
        platforms_data: [
          {
            platform: 'instagram',
            profile_url: 'https://instagram.com/velocestreetwear',
            handle: '@velocestreetwear',
            followers: '92,000',
            posting_frequency: 'Daily',
            has_ad_account: true,
          },
        ],
        services_data: {
          selected_services: ['content_creation', 'community_management', 'paid_advertising', 'analytics_reporting'],
          paid_ad_spend: '₹2,00,000 / month',
          target_roas_or_cpa: '4.0x ROAS',
          content_shoot_mode: 'onsite_production',
          monthly_deliverables_volume: '20 Reels, 10 Lookbook Carousels',
          community_sla: 'Under 2 hours during business hours',
          community_languages: 'English, Hindi',
        },
        objectives_data: {
          primary_objectives: ['Product Launch Momentum', 'E-commerce Sales & Conversions'],
          target_audience_age: '18–30',
          target_audience_gender: 'All genders',
          target_locations: 'Pan India Tier-1 & Tier-2 Metros',
          audience_interests: 'Streetwear, sneaker culture, indie music',
          competitors: 'Jaywalking, Bluorng, Bonkers Corner',
          brand_voice: 'Bold, crisp, urban cultural commentary',
          content_guidelines: 'High-contrast editorial photography and fast-cut reels.',
          key_kpis: 'Drop sell-through velocity, Instagram reach, ad ROAS',
        },
        budget_timeline_data: {
          monthly_budget_range: '₹1,00,000 – ₹2,00,000 / month',
          preferred_start_date: daysFromNow(7).slice(0, 10),
          contract_duration: '6 Months (Growth Retainer)',
          attachments: [],
          additional_notes: 'Looking for rapid turnaround ahead of our winter capsule drop.',
        },
        assigned_manager: 'Rohan Kulkarni (Social Strategist)',
        internal_notes: 'Proposal v1 sent to Kabir for review.',
        created_at: daysAgo(4),
        updated_at: daysAgo(1),
        workspace_id: null,
      },
    ],
    proposals: [
      {
        id: prop1Id,
        request_id: req1Id,
        version: 1,
        title: 'Aura Botanics Full-Funnel Social Media Retainer',
        executive_summary:
          'Dedicated agency pod (Account Manager, Social Strategist, Video Editor & Paid Media Buyer) managing Instagram & YouTube end-to-end with bi-weekly content approval sprints and full Meta/YouTube performance advertising.',
        deliverables: [
          { service: 'Short-Form Video Production', platform: 'Instagram & YouTube', quantity: 16, frequency: 'Monthly', description: 'Scripted & edited Reels / Shorts with hooks' },
          { service: 'Educational Carousels & Static Posts', platform: 'Instagram', quantity: 12, frequency: 'Monthly', description: 'Dermatology-backed ingredient breakdowns' },
          { service: 'Daily Story Sequences', platform: 'Instagram', quantity: 30, frequency: 'Monthly', description: 'Polls, product spotlights & link stickers' },
          { service: 'Paid Social Media Management', platform: 'Meta & YouTube Ads', quantity: 1, frequency: 'Ongoing', description: 'Creative testing, audience scaling & weekly ROAS optimization' },
        ],
        pricing: {
          monthly_retainer: 115000,
          setup_fee: 20000,
          ad_management_fee: 25000,
          total_monthly: 140000,
          billing_cycle: 'monthly',
        },
        timeline: [
          { phase: 'Week 1: Audit & Strategy', duration: 'Days 1–7', milestone: 'Account access setup, competitor audit & 90-day content pillars' },
          { phase: 'Week 2: Production & Calendar', duration: 'Days 8–14', milestone: 'First 2 weeks of Reels/Posts submitted for client approval' },
          { phase: 'Week 3–4: Go-Live & Paid Scaling', duration: 'Days 15–30', milestone: 'Daily publishing active + Meta/YouTube conversion ads launched' },
        ],
        terms_and_conditions: 'Net 7 invoicing. 30-day notice period after initial 3-month ramp. Ad spend billed directly on client ad account.',
        status: 'accepted',
        client_feedback: 'Looks super comprehensive. Approved to kick off!',
        sent_at: daysAgo(19),
        responded_at: daysAgo(18),
        created_at: daysAgo(19),
        updated_at: daysAgo(18),
      },
      {
        id: prop2Id,
        request_id: req2Id,
        version: 1,
        title: 'Veloce Streetwear Drop & Performance Social Retainer',
        executive_summary:
          'High-velocity streetwear content production, community management, and Meta conversion advertising built around monthly limited capsule drops.',
        deliverables: [
          { service: 'Editorial Drop Reels', platform: 'Instagram', quantity: 20, frequency: 'Monthly', description: 'Fast-cut lookbook & drop countdown reels' },
          { service: 'Lookbook Carousels', platform: 'Instagram', quantity: 10, frequency: 'Monthly', description: 'High-contrast streetwear editorial decks' },
          { service: 'Community & DM Triage', platform: 'Instagram', quantity: 1, frequency: 'Daily', description: '2-hour SLA comment & sizing inquiry handling' },
          { service: 'Paid Drop Campaigns', platform: 'Meta Ads', quantity: 1, frequency: 'Ongoing', description: 'Waitlist lead-gen + retargeting conversion ads' },
        ],
        pricing: {
          monthly_retainer: 125000,
          setup_fee: 15000,
          ad_management_fee: 30000,
          total_monthly: 155000,
          billing_cycle: 'monthly',
        },
        timeline: [
          { phase: 'Week 1: Drop Strategy & Access', duration: 'Days 1–5', milestone: 'Creative direction lock & Business Manager onboarding' },
          { phase: 'Week 2: Shoot & Content Approvals', duration: 'Days 6–12', milestone: 'First drop batch delivered in client workspace' },
          { phase: 'Week 3+: Launch & Ad Scaling', duration: 'Days 13–30', milestone: 'Countdown publishing & Meta conversion campaigns live' },
        ],
        terms_and_conditions: 'Monthly retainer billed upfront. Client retains full ownership of all approved raw & edited assets.',
        status: 'sent',
        client_feedback: null,
        sent_at: daysAgo(1),
        responded_at: null,
        created_at: daysAgo(2),
        updated_at: daysAgo(1),
      },
    ],
    workspaces: [
      {
        id: ws1Id,
        workspace_code: 'WS-AURA01',
        request_id: req1Id,
        proposal_id: prop1Id,
        business_user_id: null,
        brand_name: 'Aura Botanics',
        account_manager: 'Ananya Verma (Account Lead)',
        strategist: 'Rohan Kulkarni (Social Strategist)',
        status: 'active',
        connected_accounts: [
          {
            id: 'acc-1',
            platform: 'instagram',
            handle: '@aurabotanics.in',
            profile_url: 'https://instagram.com/aurabotanics.in',
            followers: '51,800',
            access_status: 'connected',
            ad_account_linked: true,
          },
          {
            id: 'acc-2',
            platform: 'youtube',
            handle: '@aurabotanics',
            profile_url: 'https://youtube.com/@aurabotanics',
            followers: '15,400',
            access_status: 'connected',
            ad_account_linked: true,
          },
        ],
        onboarding_checklist: [
          { id: 'chk-1', title: 'Meta Business Manager & Instagram Access Granted', owner: 'client', completed: true },
          { id: 'chk-2', title: 'Brand Guidelines & Product Sample Kit Received', owner: 'client', completed: true },
          { id: 'chk-3', title: '90-Day Content Pillars & Hashtag Bank Finalized', owner: 'marketing_team', completed: true },
          { id: 'chk-4', title: 'Pixel & Conversions API Verification', owner: 'marketing_team', completed: true },
        ],
        monthly_deliverables_summary: [
          { label: 'Instagram Reels & YouTube Shorts', platform: 'Instagram / YouTube', completed: 11, target: 16 },
          { label: 'Educational Carousels', platform: 'Instagram', completed: 9, target: 12 },
          { label: 'Daily Story Sequences', platform: 'Instagram', completed: 21, target: 30 },
          { label: 'Paid Ad Creative Sets', platform: 'Meta Ads', completed: 4, target: 4 },
        ],
        created_at: daysAgo(18),
        updated_at: daysAgo(1),
      },
    ],
    contentItems: [
      {
        id: 'cnt-1',
        workspace_id: ws1Id,
        title: 'Zero White-Cast SPF 50 Morning Routine Reel',
        platform: 'instagram',
        content_type: 'reel',
        caption: 'No greasy residue, no chalky cast — just breathable SPF 50 hydration built for humid Indian mornings. Tap the link in bio for 15% off your first tube.',
        hashtags: '#AuraBotanics #IndianSkincare #SPF50 #CleanBeautyIndia',
        media_url: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?q=80&w=800&auto=format&fit=crop',
        scheduled_for: daysFromNow(2),
        published_at: null,
        published_url: null,
        approval_status: 'pending_approval',
        client_feedback: null,
        created_by_role: 'admin',
        created_at: daysAgo(1),
        updated_at: daysAgo(1),
      },
      {
        id: 'cnt-2',
        workspace_id: ws1Id,
        title: '5-Slide Ceramide Barrier Repair Carousel',
        platform: 'instagram',
        content_type: 'carousel',
        caption: 'Over-exfoliated skin? Here is how 3 essential ceramides restore your moisture barrier in 14 days without clogging pores.',
        hashtags: '#BarrierRepair #Ceramides #DermatologistTested',
        media_url: 'https://images.unsplash.com/photo-1596462502278-27bfdc403348?q=80&w=800&auto=format&fit=crop',
        scheduled_for: daysFromNow(4),
        published_at: null,
        published_url: null,
        approval_status: 'pending_approval',
        client_feedback: null,
        created_by_role: 'admin',
        created_at: daysAgo(1),
        updated_at: daysAgo(1),
      },
      {
        id: 'cnt-3',
        workspace_id: ws1Id,
        title: 'Vitamin-C Serum Stability Lab Test (YouTube Short)',
        platform: 'youtube',
        content_type: 'video',
        caption: 'Why dark amber glass and 15% Ethyl Ascorbic Acid keep our glow serum potent from drop one to the very last.',
        hashtags: '#VitaminCSerum #SkincareScience #Shorts',
        media_url: 'https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?q=80&w=800&auto=format&fit=crop',
        scheduled_for: daysFromNow(1),
        published_at: null,
        published_url: null,
        approval_status: 'approved',
        client_feedback: 'Love the pacing and lab visual! Approved for scheduling.',
        created_by_role: 'admin',
        created_at: daysAgo(3),
        updated_at: daysAgo(1),
      },
      {
        id: 'cnt-4',
        workspace_id: ws1Id,
        title: 'Monsoon Hydration Mist Unboxing & Texture Shot',
        platform: 'instagram',
        content_type: 'reel',
        caption: 'Instant mid-day skin refresh with rosewater + niacinamide.',
        hashtags: '#AuraBotanics #FaceMist #GlowRoutine',
        media_url: 'https://images.unsplash.com/photo-1571781926291-c477ebfd024b?q=80&w=800&auto=format&fit=crop',
        scheduled_for: daysAgo(3),
        published_at: daysAgo(3),
        published_url: 'https://instagram.com/reel/aura-hydration-mist',
        approval_status: 'published',
        client_feedback: 'Approved.',
        created_by_role: 'admin',
        created_at: daysAgo(6),
        updated_at: daysAgo(3),
      },
    ],
    adCampaigns: [
      {
        id: 'ad-1',
        workspace_id: ws1Id,
        campaign_name: 'SPF 50 Gel Sunscreen — Advantage+ Conversion',
        platform: 'Meta Ads (Instagram & Facebook)',
        objective: 'Conversions / D2C Purchases',
        status: 'active',
        budget: 90000,
        spend: 62400,
        impressions: 418500,
        clicks: 11240,
        leads: 640,
        conversions: 382,
        roas: 3.9,
        start_date: daysAgo(15).slice(0, 10),
        end_date: daysFromNow(15).slice(0, 10),
        created_at: daysAgo(15),
        updated_at: daysAgo(1),
      },
      {
        id: 'ad-2',
        workspace_id: ws1Id,
        campaign_name: 'Vitamin-C Serum — Warm Retargeting Carousel',
        platform: 'Meta Ads (Instagram)',
        objective: 'Retargeting / Catalog Sales',
        status: 'active',
        budget: 60000,
        spend: 38200,
        impressions: 194000,
        clicks: 6420,
        leads: 410,
        conversions: 245,
        roas: 4.4,
        start_date: daysAgo(12).slice(0, 10),
        end_date: daysFromNow(18).slice(0, 10),
        created_at: daysAgo(12),
        updated_at: daysAgo(1),
      },
    ],
    analytics: [
      { id: 'an-1', workspace_id: ws1Id, period_label: 'Week 1', platform: 'instagram', followers: 48900, follower_growth: 400, reach: 112000, impressions: 164000, engagement_rate: 4.1, website_clicks: 2450, leads_generated: 142, ad_spend: 22000, created_at: daysAgo(18) },
      { id: 'an-2', workspace_id: ws1Id, period_label: 'Week 2', platform: 'instagram', followers: 49850, follower_growth: 950, reach: 148000, impressions: 215000, engagement_rate: 4.6, website_clicks: 3320, leads_generated: 218, ad_spend: 26500, created_at: daysAgo(11) },
      { id: 'an-3', workspace_id: ws1Id, period_label: 'Week 3', platform: 'instagram', followers: 50920, follower_growth: 1070, reach: 186000, impressions: 269000, engagement_rate: 5.1, website_clicks: 4190, leads_generated: 289, ad_spend: 25900, created_at: daysAgo(5) },
      { id: 'an-4', workspace_id: ws1Id, period_label: 'Week 4', platform: 'instagram', followers: 51800, follower_growth: 880, reach: 214000, impressions: 312000, engagement_rate: 5.4, website_clicks: 4980, leads_generated: 344, ad_spend: 26200, created_at: daysAgo(1) },
      { id: 'an-5', workspace_id: ws1Id, period_label: 'Week 4', platform: 'youtube', followers: 15400, follower_growth: 1200, reach: 94000, impressions: 138000, engagement_rate: 4.8, website_clicks: 1620, leads_generated: 116, ad_spend: 0, created_at: daysAgo(1) },
    ],
  };
};

const readDb = (): LocalSmmDatabase => {
  if (typeof window === 'undefined') return createInitialSmmDb();
  try {
    const raw = localStorage.getItem(SMM_STORAGE_KEY);
    if (!raw) {
      const seed = createInitialSmmDb();
      localStorage.setItem(SMM_STORAGE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as LocalSmmDatabase;
  } catch {
    return createInitialSmmDb();
  }
};

const writeDb = (db: LocalSmmDatabase) => {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SMM_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignore storage quota errors
  }
};

const attachRequestRelations = (db: LocalSmmDatabase, req: SmmRequest): SmmRequest => {
  const proposals = db.proposals
    .filter((p) => p.request_id === req.id)
    .sort((a, b) => b.version - a.version);
  const ws = db.workspaces.find((w) => w.request_id === req.id);
  return {
    ...req,
    proposals,
    workspace_id: ws?.id || req.workspace_id || null,
  };
};

export const generateRequestCode = () => {
  const year = new Date().getFullYear();
  const suffix = Math.random().toString(36).slice(2, 8).toUpperCase();
  return `SMM-${year}-${suffix}`;
};

export const smmLocalStore = {
  listRequests(): SmmRequest[] {
    const db = readDb();
    return db.requests
      .map((r) => attachRequestRelations(db, r))
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  },

  createRequest(
    reqData: Omit<SmmRequest, 'id' | 'request_code' | 'status' | 'created_at' | 'updated_at' | 'assigned_manager' | 'internal_notes'>
  ): SmmRequest {
    const db = readDb();
    const now = new Date().toISOString();
    const created: SmmRequest = {
      ...reqData,
      id: crypto.randomUUID(),
      request_code: generateRequestCode(),
      status: 'submitted',
      assigned_manager: null,
      internal_notes: null,
      created_at: now,
      updated_at: now,
      workspace_id: null,
    };
    db.requests.unshift(created);
    writeDb(db);
    return attachRequestRelations(db, created);
  },

  updateRequestStatus(
    requestId: string,
    status: SmmRequestStatus,
    internalNotes?: string,
    assignedManager?: string
  ): SmmRequest | null {
    const db = readDb();
    const now = new Date().toISOString();
    let updated: SmmRequest | null = null;
    db.requests = db.requests.map((r) => {
      if (r.id !== requestId) return r;
      updated = {
        ...r,
        status,
        internal_notes: internalNotes !== undefined ? internalNotes : r.internal_notes,
        assigned_manager: assignedManager !== undefined ? assignedManager : r.assigned_manager,
        updated_at: now,
      };
      return updated;
    });
    writeDb(db);
    return updated ? attachRequestRelations(db, updated) : null;
  },

  saveProposal(input: {
    request_id: string;
    title: string;
    executive_summary: string;
    deliverables: SmmProposal['deliverables'];
    pricing: SmmProposal['pricing'];
    timeline: SmmProposal['timeline'];
    terms_and_conditions: string;
    sendImmediately: boolean;
  }): SmmProposal {
    const db = readDb();
    const now = new Date().toISOString();
    const existing = db.proposals.filter((p) => p.request_id === input.request_id);
    const nextVersion = existing.length > 0 ? Math.max(...existing.map((p) => p.version)) + 1 : 1;

    const proposal: SmmProposal = {
      id: crypto.randomUUID(),
      request_id: input.request_id,
      version: nextVersion,
      title: input.title,
      executive_summary: input.executive_summary,
      deliverables: input.deliverables,
      pricing: input.pricing,
      timeline: input.timeline,
      terms_and_conditions: input.terms_and_conditions,
      status: input.sendImmediately ? 'sent' : 'draft',
      client_feedback: null,
      sent_at: input.sendImmediately ? now : null,
      responded_at: null,
      created_at: now,
      updated_at: now,
    };

    db.proposals.unshift(proposal);
    db.requests = db.requests.map((r) =>
      r.id === input.request_id
        ? {
            ...r,
            status: input.sendImmediately ? 'proposal_sent' : 'proposal_prepared',
            updated_at: now,
          }
        : r
    );
    writeDb(db);
    return proposal;
  },

  respondToProposal(
    proposalId: string,
    requestId: string,
    action: 'accept' | 'request_changes' | 'reject',
    feedback?: string
  ): { proposal: SmmProposal | null; workspace: SmmWorkspace | null } {
    const db = readDb();
    const now = new Date().toISOString();
    let targetProposal: SmmProposal | null = null;

    db.proposals = db.proposals.map((p) => {
      if (p.id !== proposalId) return p;
      targetProposal = {
        ...p,
        status: action === 'accept' ? 'accepted' : action === 'request_changes' ? 'changes_requested' : 'rejected',
        client_feedback: feedback?.trim() || p.client_feedback,
        responded_at: now,
        updated_at: now,
      };
      return targetProposal;
    });

    const nextReqStatus: SmmRequestStatus =
      action === 'accept'
        ? 'service_active'
        : action === 'request_changes'
          ? 'under_review'
          : 'rejected';

    let createdWorkspace: SmmWorkspace | null = null;
    const req = db.requests.find((r) => r.id === requestId) || null;

    if (action === 'accept' && req) {
      const existingWs = db.workspaces.find((w) => w.request_id === requestId);
      if (existingWs) {
        createdWorkspace = existingWs;
      } else {
        const wsId = crypto.randomUUID();
        createdWorkspace = {
          id: wsId,
          workspace_code: `WS-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
          request_id: requestId,
          proposal_id: proposalId,
          business_user_id: req.business_user_id,
          brand_name: req.business_info.company_name,
          account_manager: req.assigned_manager || 'Ananya Verma (Account Lead)',
          strategist: 'Rohan Kulkarni (Social Strategist)',
          status: 'active',
          connected_accounts: req.platforms_data.map((pl, idx) => ({
            id: `acc-${idx + 1}`,
            platform: pl.platform,
            handle: pl.handle || `@${req.business_info.company_name.toLowerCase().replace(/\s+/g, '')}`,
            profile_url: pl.profile_url || '',
            followers: pl.followers || '0',
            access_status: pl.has_ad_account ? 'connected' : 'pending_access',
            ad_account_linked: pl.has_ad_account,
          })),
          onboarding_checklist: [
            { id: 'chk-1', title: 'Social Media Admin / Business Manager Access Shared', owner: 'client', completed: false },
            { id: 'chk-2', title: 'Brand Guidelines, Logos & Asset Drive Uploaded', owner: 'client', completed: (req.budget_timeline_data.attachments || []).length > 0 },
            { id: 'chk-3', title: 'Account Audit & 90-Day Content Strategy Approved', owner: 'marketing_team', completed: true },
            { id: 'chk-4', title: 'First Month Content Calendar Submitted for Approval', owner: 'marketing_team', completed: true },
          ],
          monthly_deliverables_summary: (targetProposal?.deliverables || []).map((d) => ({
            label: d.service,
            platform: d.platform,
            completed: 0,
            target: Math.max(1, d.quantity),
          })),
          created_at: now,
          updated_at: now,
        };
        db.workspaces.unshift(createdWorkspace);

        // Provision starter content items & initial ad/analytics records for immediate workspace usability
        const primaryPlatform = req.platforms_data[0]?.platform || 'instagram';
        db.contentItems.unshift(
          {
            id: crypto.randomUUID(),
            workspace_id: wsId,
            title: `${req.business_info.company_name} Brand Introduction Reel`,
            platform: primaryPlatform,
            content_type: 'reel',
            caption: `Introducing ${req.business_info.company_name} — discover our story, signature offerings, and what sets us apart.`,
            hashtags: `#${req.business_info.company_name.replace(/\s+/g, '')} #BrandStory`,
            media_url: 'https://images.unsplash.com/photo-1611162617213-7d7a39e9b1d7?q=80&w=800&auto=format&fit=crop',
            scheduled_for: daysFromNow(3),
            published_at: null,
            published_url: null,
            approval_status: 'pending_approval',
            client_feedback: null,
            created_by_role: 'admin',
            created_at: now,
            updated_at: now,
          },
          {
            id: crypto.randomUUID(),
            workspace_id: wsId,
            title: `Core Value Proposition Carousel`,
            platform: primaryPlatform,
            content_type: 'carousel',
            caption: `Why customers choose ${req.business_info.company_name}: 5 highlights crafted for your audience.`,
            hashtags: `#Growth #SocialMedia`,
            media_url: 'https://images.unsplash.com/photo-1552664730-d307ca884978?q=80&w=800&auto=format&fit=crop',
            scheduled_for: daysFromNow(6),
            published_at: null,
            published_url: null,
            approval_status: 'planned',
            client_feedback: null,
            created_by_role: 'admin',
            created_at: now,
            updated_at: now,
          }
        );

        db.analytics.push({
          id: crypto.randomUUID(),
          workspace_id: wsId,
          period_label: 'Kickoff Baseline',
          platform: primaryPlatform,
          followers: Number(String(req.platforms_data[0]?.followers || '0').replace(/[^0-9]/g, '')) || 5000,
          follower_growth: 0,
          reach: 12000,
          impressions: 18500,
          engagement_rate: 3.4,
          website_clicks: 310,
          leads_generated: 18,
          ad_spend: 0,
          created_at: now,
        });
      }
    }

    db.requests = db.requests.map((r) =>
      r.id === requestId
        ? {
            ...r,
            status: nextReqStatus,
            workspace_id: createdWorkspace?.id || r.workspace_id || null,
            updated_at: now,
          }
        : r
    );

    writeDb(db);
    return { proposal: targetProposal, workspace: createdWorkspace };
  },

  getWorkspaceBundle(workspaceId: string): SmmWorkspaceBundle | null {
    const db = readDb();
    const workspace = db.workspaces.find((w) => w.id === workspaceId) || null;
    if (!workspace) return null;
    const reqRaw = db.requests.find((r) => r.id === workspace.request_id) || null;
    const request = reqRaw ? attachRequestRelations(db, reqRaw) : null;
    const proposal =
      db.proposals.find((p) => p.id === workspace.proposal_id) ||
      db.proposals.find((p) => p.request_id === workspace.request_id) ||
      null;
    const contentItems = db.contentItems
      .filter((c) => c.workspace_id === workspaceId)
      .sort((a, b) => new Date(a.scheduled_for).getTime() - new Date(b.scheduled_for).getTime());
    const adCampaigns = db.adCampaigns.filter((a) => a.workspace_id === workspaceId);
    const analytics = db.analytics.filter((a) => a.workspace_id === workspaceId);
    return { workspace, request, proposal, contentItems, adCampaigns, analytics };
  },

  addContentItem(
    input: Omit<SmmContentItem, 'id' | 'created_at' | 'updated_at' | 'published_at' | 'published_url' | 'client_feedback'>
  ): SmmContentItem {
    const db = readDb();
    const now = new Date().toISOString();
    const item: SmmContentItem = {
      ...input,
      id: crypto.randomUUID(),
      published_at: null,
      published_url: null,
      client_feedback: null,
      created_at: now,
      updated_at: now,
    };
    db.contentItems.push(item);
    writeDb(db);
    return item;
  },

  updateContentStatus(
    contentId: string,
    status: SmmContentApprovalStatus,
    feedback?: string,
    publishedUrl?: string
  ): SmmContentItem | null {
    const db = readDb();
    const now = new Date().toISOString();
    let updated: SmmContentItem | null = null;
    db.contentItems = db.contentItems.map((c) => {
      if (c.id !== contentId) return c;
      updated = {
        ...c,
        approval_status: status,
        client_feedback: feedback !== undefined ? feedback : c.client_feedback,
        published_at: status === 'published' ? now : c.published_at,
        published_url: publishedUrl !== undefined ? publishedUrl : c.published_url,
        updated_at: now,
      };
      return updated;
    });
    writeDb(db);
    return updated;
  },

  addAdCampaign(input: Omit<SmmAdCampaign, 'id' | 'created_at' | 'updated_at'>): SmmAdCampaign {
    const db = readDb();
    const now = new Date().toISOString();
    const ad: SmmAdCampaign = {
      ...input,
      id: crypto.randomUUID(),
      created_at: now,
      updated_at: now,
    };
    db.adCampaigns.unshift(ad);
    writeDb(db);
    return ad;
  },

  toggleChecklistTask(workspaceId: string, taskId: string): SmmWorkspace | null {
    const db = readDb();
    const now = new Date().toISOString();
    let updated: SmmWorkspace | null = null;
    db.workspaces = db.workspaces.map((w) => {
      if (w.id !== workspaceId) return w;
      updated = {
        ...w,
        onboarding_checklist: w.onboarding_checklist.map((t) =>
          t.id === taskId ? { ...t, completed: !t.completed } : t
        ),
        updated_at: now,
      };
      return updated;
    });
    writeDb(db);
    return updated;
  },

  updateAccountAccess(
    workspaceId: string,
    accountId: string,
    status: 'connected' | 'pending_access' | 'action_required'
  ): SmmWorkspace | null {
    const db = readDb();
    const now = new Date().toISOString();
    let updated: SmmWorkspace | null = null;
    db.workspaces = db.workspaces.map((w) => {
      if (w.id !== workspaceId) return w;
      updated = {
        ...w,
        connected_accounts: w.connected_accounts.map((a) =>
          a.id === accountId ? { ...a, access_status: status } : a
        ),
        updated_at: now,
      };
      return updated;
    });
    writeDb(db);
    return updated;
  },
};
