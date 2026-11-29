/**
 * CheckMyToy LLC (www.checkmytoy.com) — Cloudflare Pages Edge Function
 * Route: POST /api/create-checkout-session
 * File Path: functions/api/create-checkout-session.js
 * Canonical Version: v38 ($6.99 Standalone Form CMT-BOS-50 Stripe Checkout)
 *
 * Required Encrypted Secrets in Cloudflare Pages:
 *   - STRIPE_SECRET_KEY (sk_test_... in Preview; sk_live_... in Production)
 * Optional Environment Variables:
 *   - SITE_URL (defaults to request origin or https://www.checkmytoy.com)
 */

const ALLOWED_ORIGINS = new Set([
  "https://www.checkmytoy.com",
  "https://checkmytoy.com",
  "http://localhost:8788",
  "http://localhost:3000",
  "http://127.0.0.1:8788"
]);

// Server-enforced canonical price ($6.99 USD) — never trust client-submitted price
const FORM_BOS_UNIT_AMOUNT_CENTS = 699;

function isAllowedOrigin(origin) {
  if (!origin) return false;
  return (
    ALLOWED_ORIGINS.has(origin) ||
    /^https:\/\/([a-z0-9-]+\.)?checkmytoy[a-z0-9-]*\.pages\.dev$/i.test(origin)
  );
}

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const allowOrigin = isAllowedOrigin(origin) ? origin : "https://www.checkmytoy.com";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    "Vary": "Origin"
  };
}

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: corsHeaders(context.request) });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const headers = corsHeaders(request);

  if (!env || !env.STRIPE_SECRET_KEY) {
    return new Response(
      JSON.stringify({
        error: "Stripe Checkout is not configured yet. Set STRIPE_SECRET_KEY in Cloudflare Pages Encrypted Secrets."
      }),
      { status: 503, headers }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch (e) {
    return new Response(JSON.stringify({ error: "Invalid JSON request payload." }), { status: 400, headers });
  }

  // Enforce affirmative 18+ clickwrap acceptance server-side (NJ Atalese / Visa CE 3.0)
  if (body.clickwrapAccepted !== true) {
    return new Response(
      JSON.stringify({ error: "Mandatory 18+ Terms, Refund Policy & Binding Arbitration clickwrap assent is required." }),
      { status: 400, headers }
    );
  }

  const rawVin = String(body.vin || body.identifier || "")
    .trim()
    .toUpperCase()
    .replace(/[^A-HJ-NPR-Z0-9]/g, "")
    .slice(0, 17);

  const safeVin = rawVin.length === 17 ? rawVin : "UNSPECIFIED";
  const clickwrapVersion = String(body.clickwrapVersion || "2026-11-29").slice(0, 32);
  const gpcHeader = request.headers.get("Sec-GPC") === "1" || body.gpcSignal === true;
  const clientIp = (request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "unknown")
    .split(",")[0]
    .trim()
    .slice(0, 64);
  const userAgent = String(request.headers.get("User-Agent") || "unknown").slice(0, 220);

  const reqOrigin = request.headers.get("Origin") || "";
  const baseUrl = isAllowedOrigin(reqOrigin)
    ? reqOrigin
    : String(env.SITE_URL || "https://www.checkmytoy.com").replace(/\/+$/, "");

  const successUrl =
    baseUrl +
    "/?bos_checkout=success&session_id={CHECKOUT_SESSION_ID}" +
    (safeVin !== "UNSPECIFIED" ? "&vin=" + encodeURIComponent(safeVin) : "");
  const cancelUrl =
    baseUrl +
    "/?bos_checkout=canceled" +
    (safeVin !== "UNSPECIFIED" ? "&vin=" + encodeURIComponent(safeVin) : "");

  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("payment_method_types[0]", "card");
  params.set("line_items[0][quantity]", "1");
  params.set("line_items[0][price_data][currency]", "usd");
  params.set("line_items[0][price_data][unit_amount]", String(FORM_BOS_UNIT_AMOUNT_CENTS));
  params.set("line_items[0][price_data][product_data][name]", "Form CMT-BOS-50 — 50-State Powersports Bill of Sale PDF");
  params.set(
    "line_items[0][price_data][product_data][description]",
    safeVin !== "UNSPECIFIED"
      ? "VIN-Prefilled 50-State Powersports Transfer Contract & UCC § 2-312 Lien-Free Promise (VIN: " + safeVin + ")"
      : "50-State Powersports Bill of Sale & UCC § 2-312 Lien-Free Promise (Instant Printable 1-Page PDF)"
  );
  params.set("success_url", successUrl);
  params.set("cancel_url", cancelUrl);
  params.set("client_reference_id", safeVin);
  params.set("submit_type", "pay");

  // Visa Compelling Evidence 3.0 (CE 3.0) Audit Trail Metadata
  params.set("metadata[form_code]", "CMT-BOS-50");
  params.set("metadata[product]", "cmt_bos_50");
  params.set("metadata[vin]", safeVin);
  params.set("metadata[clickwrap_accepted]", "true");
  params.set("metadata[clickwrap_version]", clickwrapVersion);
  params.set("metadata[accepted_at_utc]", new Date().toISOString());
  params.set("metadata[client_ip]", clientIp);
  params.set("metadata[user_agent]", userAgent);
  params.set("metadata[gpc_signal]", gpcHeader ? "1" : "0");

  const idempotencyKey =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? "cmt-bos-" + crypto.randomUUID()
      : "cmt-bos-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);

  try {
    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + env.STRIPE_SECRET_KEY,
        "Content-Type": "application/x-www-form-urlencoded",
        "Idempotency-Key": idempotencyKey
      },
      body: params.toString()
    });

    const stripeData = await stripeRes.json().catch(() => ({}));
    if (!stripeRes.ok || !stripeData || !stripeData.url) {
      const msg = (stripeData && stripeData.error && stripeData.error.message) || "Stripe Checkout rejected the session request.";
      return new Response(JSON.stringify({ error: msg }), { status: 502, headers });
    }

    return new Response(
      JSON.stringify({
        id: stripeData.id,
        url: stripeData.url
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ error: "Network error communicating with Stripe Checkout. Please try again." }),
      { status: 502, headers }
    );
  }
}
