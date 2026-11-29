/**
 * CheckMyToy LLC (www.checkmytoy.com) — Cloudflare Pages Edge Function
 * Route: GET /api/verify-bos-session?session_id=cs_...
 * File Path: functions/api/verify-bos-session.js
 * Canonical Version: v38 (Strict Server-Side Stripe Paid Verification — Zero Bypass)
 *
 * Required Encrypted Secrets in Cloudflare Pages:
 *   - STRIPE_SECRET_KEY
 */

const ALLOWED_ORIGINS = new Set([
  "https://www.checkmytoy.com",
  "https://checkmytoy.com",
  "http://localhost:8788",
  "http://localhost:3000",
  "http://127.0.0.1:8788"
]);

function corsHeaders(request) {
  const origin = request.headers.get("Origin") || "";
  const allowOrigin =
    ALLOWED_ORIGINS.has(origin) || /^https:\/\/([a-z0-9-]+\.)?checkmytoy[a-z0-9-]*\.pages\.dev$/i.test(origin)
      ? origin
      : "https://www.checkmytoy.com";
  return {
    "Access-Control-Allow-Origin": allowOrigin,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store, no-cache, must-revalidate",
    "Vary": "Origin"
  };
}

export async function onRequestOptions(context) {
  return new Response(null, { status: 204, headers: corsHeaders(context.request) });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const headers = corsHeaders(request);

  if (!env || !env.STRIPE_SECRET_KEY) {
    return new Response(
      JSON.stringify({ paid: false, error: "Stripe verification secret not configured." }),
      { status: 503, headers }
    );
  }

  const url = new URL(request.url);
  const sessionId = String(url.searchParams.get("session_id") || "").trim();

  if (!/^cs_(live|test)_[A-Za-z0-9_]{10,120}$/.test(sessionId)) {
    return new Response(
      JSON.stringify({ paid: false, error: "Invalid Stripe session identifier format." }),
      { status: 400, headers }
    );
  }

  try {
    const stripeRes = await fetch(
      "https://api.stripe.com/v1/checkout/sessions/" + encodeURIComponent(sessionId),
      {
        method: "GET",
        headers: {
          "Authorization": "Bearer " + env.STRIPE_SECRET_KEY
        }
      }
    );

    if (!stripeRes.ok) {
      return new Response(
        JSON.stringify({ paid: false, error: "Unable to locate Stripe Checkout session." }),
        { status: 402, headers }
      );
    }

    const session = await stripeRes.json();
    const isPaid =
      session &&
      session.payment_status === "paid" &&
      session.status === "complete" &&
      session.metadata &&
      session.metadata.form_code === "CMT-BOS-50" &&
      Number(session.amount_total) >= 699;

    if (!isPaid) {
      return new Response(
        JSON.stringify({
          paid: false,
          payment_status: (session && session.payment_status) || "unpaid"
        }),
        { status: 402, headers }
      );
    }

    return new Response(
      JSON.stringify({
        paid: true,
        payment_status: "paid",
        form_code: "CMT-BOS-50",
        vin: (session.metadata && session.metadata.vin) || "UNSPECIFIED",
        amount_total: session.amount_total
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({ paid: false, error: "Stripe verification request failed." }),
      { status: 502, headers }
    );
  }
}
