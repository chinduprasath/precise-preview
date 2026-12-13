import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.45.0";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type, x-ik-tracking-id, x-ik-signature",
  "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
};

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hashBuffer = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
  const supabase = createClient(supabaseUrl, serviceRoleKey);

  try {
    const url = new URL(req.url);

    // GET ?action=verify&tracking_id=IK-TRK-... -> returns real verification status & latest event
    if (req.method === "GET") {
      const trackingId = url.searchParams.get("tracking_id")?.trim();
      if (!trackingId) {
        return new Response(
          JSON.stringify({ ok: false, error: "tracking_id query parameter is required" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: site, error: siteErr } = await supabase
        .from("website_tracking_sites")
        .select("id, tracking_id, connection_status, installation_status, last_event_at, last_synced_at, selected_integration, plugin_version")
        .eq("tracking_id", trackingId)
        .maybeSingle();

      if (siteErr || !site) {
        return new Response(
          JSON.stringify({
            ok: false,
            verified: false,
            error: "Tracking ID not found in database.",
          }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      const { data: recentEvents } = await supabase
        .from("website_tracking_events")
        .select("id, event_id, event_name, integration_type, source_url, received_at, is_test")
        .eq("site_id", site.id)
        .order("received_at", { ascending: false })
        .limit(5);

      const hasVerifiedEvent = Boolean(recentEvents && recentEvents.length > 0);
      return new Response(
        JSON.stringify({
          ok: true,
          verified: hasVerifiedEvent,
          connection_status: hasVerifiedEvent ? "connected" : site.connection_status,
          installation_status: hasVerifiedEvent ? "verified" : site.installation_status,
          last_event_at: recentEvents?.[0]?.received_at ?? site.last_event_at,
          recent_events: recentEvents ?? [],
        }),
        { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (req.method !== "POST") {
      return new Response(JSON.stringify({ ok: false, error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    const body = await req.json();
    const trackingId = (body.tracking_id || req.headers.get("x-ik-tracking-id") || "").trim();
    const eventName = (body.event_name || "").trim();
    const integrationType = (body.integration_type || "javascript_sdk").trim();

    if (!trackingId || !eventName) {
      return new Response(
        JSON.stringify({ ok: false, error: "tracking_id and event_name are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: site, error: siteErr } = await supabase
      .from("website_tracking_sites")
      .select("id, tracking_id, enabled_events")
      .eq("tracking_id", trackingId)
      .maybeSingle();

    if (siteErr || !site) {
      return new Response(
        JSON.stringify({ ok: false, error: "Invalid tracking_id" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Require Bearer API Key or WordPress token verification for server-side API calls
    if (integrationType === "api") {
      const authHeader = req.headers.get("authorization") || "";
      const token = authHeader.replace(/^Bearer\s+/i, "").trim();
      if (!token) {
        return new Response(
          JSON.stringify({ ok: false, error: "Authorization: Bearer <API_KEY> is required for API integration" }),
          { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const tokenHash = await sha256Hex(token);
      const { data: cred } = await supabase
        .from("website_tracking_credentials")
        .select("id")
        .eq("site_id", site.id)
        .eq("key_hash", tokenHash)
        .eq("status", "active")
        .maybeSingle();

      if (!cred) {
        return new Response(
          JSON.stringify({ ok: false, error: "Invalid or revoked API key" }),
          { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      await supabase
        .from("website_tracking_credentials")
        .update({ last_used_at: new Date().toISOString() })
        .eq("id", cred.id);
    }

    const eventId = body.event_id || `evt_${crypto.randomUUID()}`;
    const nowIso = new Date().toISOString();

    const { error: insertErr } = await supabase.from("website_tracking_events").upsert(
      {
        site_id: site.id,
        tracking_id: site.tracking_id,
        event_id: eventId,
        event_name: eventName,
        integration_type: integrationType,
        source_url: body.source_url || null,
        campaign_ref: body.campaign_ref || null,
        influencer_ref: body.influencer_ref || null,
        event_value: typeof body.value === "number" ? body.value : null,
        currency: body.currency || "INR",
        payload: body.metadata || body.properties || {},
        is_test: Boolean(body.is_test),
        verified: true,
        received_at: nowIso,
      },
      { onConflict: "site_id,event_id" }
    );

    if (insertErr) {
      throw insertErr;
    }

    await supabase
      .from("website_tracking_sites")
      .update({
        connection_status: "connected",
        installation_status: "verified",
        selected_integration: integrationType,
        plugin_version: body.sdk_version || undefined,
        last_event_at: nowIso,
        last_synced_at: nowIso,
        updated_at: nowIso,
      })
      .eq("id", site.id);

    return new Response(
      JSON.stringify({
        ok: true,
        verified: true,
        event_id: eventId,
        received_at: nowIso,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ ok: false, error: err?.message || "Failed to process tracking event" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
