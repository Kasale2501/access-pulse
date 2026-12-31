import "jsr:@supabase/functions-js/edge-runtime.d.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

const allowedSourceLanguages = new Set(["fr", "nl", "pl", "cs", "da", "lb", "it"]);

Deno.serve(async (request: Request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);

  const authorization = request.headers.get("Authorization") || "";
  const token = authorization.replace(/^Bearer\s+/i, "");
  const apiKey = Deno.env.get("SUPABASE_ANON_KEY");
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const translatorUrl = Deno.env.get("TRANSLATION_API_URL");

  if (!token || !apiKey || !supabaseUrl) return json({ error: "unauthorized" }, 401);
  if (!translatorUrl) return json({ error: "translation_provider_not_configured" }, 503);

  let endpoint: URL;
  try {
    endpoint = new URL(translatorUrl);
    if (endpoint.protocol !== "https:") return json({ error: "https_provider_required" }, 503);
  } catch {
    return json({ error: "invalid_translation_provider_configuration" }, 503);
  }

  try {
    const userResponse = await fetch(supabaseUrl + "/auth/v1/user", {
      headers: { apikey: apiKey, Authorization: "Bearer " + token },
    });
    if (!userResponse.ok) return json({ error: "unauthorized" }, 401);
    const user = await userResponse.json();
    if (user?.app_metadata?.role !== "admin" || !user?.id) return json({ error: "admin_required" }, 403);

    const body = await request.json().catch(() => ({}));
    const reportId = String(body?.reportId || "");
    if (!/^[0-9a-f-]{36}$/i.test(reportId)) return json({ error: "invalid_report_id" }, 400);

    const reportResponse = await fetch(
      supabaseUrl + "/rest/v1/reports?id=eq." + encodeURIComponent(reportId) +
      "&select=id,message,source_language,translation_consent,translation_status",
      { headers: { apikey: apiKey, Authorization: "Bearer " + token } },
    );
    if (!reportResponse.ok) return json({ error: "report_not_accessible" }, 403);
    const reports = await reportResponse.json();
    const report = reports?.[0];
    if (!report) return json({ error: "report_not_found" }, 404);
    if (report.translation_consent !== true) return json({ error: "explicit_consent_required" }, 403);

    const source = String(report.source_language || "").toLowerCase();
    if (!allowedSourceLanguages.has(source)) return json({ error: "translation_not_required_or_unsupported" }, 400);
    const original = String(report.message || "").trim();
    if (original.length < 2 || original.length > 8000) return json({ error: "invalid_text_length" }, 400);

    const providerResponse = await fetch(endpoint.toString(), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: original, source, target: "en", format: "text" }),
    });
    if (!providerResponse.ok) return json({ error: "translation_provider_failed" }, 502);
    const providerResult = await providerResponse.json();
    const translatedText = String(providerResult?.translatedText || "").trim();
    if (!translatedText || translatedText.length > 12000) return json({ error: "invalid_translation_result" }, 502);

    const saveResponse = await fetch(
      supabaseUrl + "/rest/v1/report_translations?on_conflict=report_id,target_language",
      {
        method: "POST",
        headers: {
          apikey: apiKey,
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
          Prefer: "resolution=merge-duplicates,return=minimal",
        },
        body: JSON.stringify({
          report_id: report.id,
          source_language: source,
          target_language: "en",
          translated_text: translatedText,
          translation_method: "machine",
          provider: "LibreTranslate-compatible endpoint",
          created_by: user.id,
        }),
      },
    );
    if (!saveResponse.ok) return json({ error: "translation_save_failed" }, 500);

    const statusResponse = await fetch(
      supabaseUrl + "/rest/v1/reports?id=eq." + encodeURIComponent(report.id),
      {
        method: "PATCH",
        headers: {
          apikey: apiKey,
          Authorization: "Bearer " + token,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify({ translation_status: "translated" }),
      },
    );
    if (!statusResponse.ok) return json({ error: "translation_status_update_failed" }, 500);

    return json({
      translatedText,
      sourceLanguage: source,
      targetLanguage: "en",
      method: "machine",
      verificationStatusChanged: false,
    });
  } catch (error) {
    console.error("ACCESS PULSE report translation failed:", error);
    return json({ error: "translation_failed" }, 500);
  }
});
