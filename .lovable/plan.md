# Brand and Campaign Marketplace

## Goal
Implement a database-backed marketplace where creators discover approved brands and campaigns, apply, save opportunities, and businesses manage campaigns and applications. Preserve the existing Influencer Connect layout, theme, authentication, and role-based navigation.

## Work
1. **Data and access rules:** Extend `business_profiles` for brand marketplace details instead of creating duplicate brand records. Add campaign, application, saved-item, collaboration, and creator-entitlement records with indexes, validation, timestamps, RLS, and role-scoped access. Reuse existing notifications through secure database triggers for application and decision events. Only approved/published records appear publicly; enforce duplicate-application and available-slot limits in the database.
2. **Business tools:** Add a Campaigns area to the business dashboard with dynamic counts, campaign list/status actions, campaign creation/editing, and application review. Business owners manage only their own campaigns and submitted applications.
3. **Creator marketplace:** Add Discover with separate Brands and Campaigns views, search/filter/sort, brand/campaign details, save/remove actions, an application form and summary, application status tracking, and saved items. All listings and counts come from Supabase; include loading, empty, and error states.
4. **Approvals:** Add an admin review screen for submitted brands and campaigns. Approval is required before public discovery; no automatic publishing.
5. **Entitlements and reporting:** Enforce Free saved-item limits through the database and read Plus/Pro entitlements from creator subscription records. Show campaign application/selection and available performance metrics. Existing data has plans but no creator subscription ledger or payment activation flow, so paid-plan activation will remain dependent on that separate system.
6. **Verification:** Run the app build checks, inspect preview diagnostics, and exercise the reachable marketplace flows at desktop and mobile widths. Document any sign-in or live-data limitation that prevents an authenticated end-to-end test.

## Technical decisions
- Reuse `business_profiles` as the brand identity; add marketplace-specific columns rather than introduce a competing brands table.
- Keep campaign, application, save, collaboration, and entitlement data in dedicated public tables with explicit grants and RLS.
- Keep authorization in PostgreSQL policies/triggers; client-side role hints are only for navigation.
- Add creator-focused routes and navigation entries without replacing existing directory, order, or dashboard workflows.
