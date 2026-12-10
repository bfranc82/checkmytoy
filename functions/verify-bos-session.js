// ============================================================================
// CHECKMYTOY LLC — CLOUDFLARE PAGES EDGE FUNCTION (/api/verify-bos-session)
// Strict Server-Side Stripe Checkout Verification for $6.99 USD Form CMT-BOS-50
// Version: v38 rev8 (December 9, 2026) — Zero Client Paywall Bypass / Zero PII Leak
// ============================================================================

const ALLOWED_ORIGINS = new Set([
  "https://www.checkmytoy.com",
  "https://checkmytoy.com",
]);

const EXPECTED_SUBTOTAL_CENTS = 699;
const SESSION_ID_REGEX = /^cs_(live|test)_[A-Za-z0-9]{16,120}$/;

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const u = new URL(origin);
    return (
      u.hostname.endsWith(".pages.dev") ||
      u.hostname === "localhost" ||
      u.hostname === "127.0.0.1"
    );
  } catch {
    return false;
  }
}

function corsHeaders(origin) {
  const allow = origin && isAllowedOrigin(origin) ? origin : "https://www.checkmytoy.com";
  return {
    "Access-Control-Allow-Origin": allow,
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  };
}

export async function onRequestOptions(context) {
  const origin = context.request.headers.get("Origin") || "";
  return new Response(null, { status: 204, headers: corsHeaders(origin) });
}

export async function onRequestGet(context) {
  const { request, env } = context;
  const origin = request.headers.get("Origin") || "";
  const headers = corsHeaders(origin);

  if (origin && !isAllowedOrigin(origin)) {
    return new Response(JSON.stringify({ paid: false, error: "Origin not permitted." }), {
      status: 403,
      headers,
    });
  }

  const url = new URL(request.url);
  const sessionId = String(url.searchParams.get("session_id") || "").trim();

  if (!SESSION_ID_REGEX.test(sessionId)) {
    return new Response(
      JSON.stringify({ paid: false, payment_status: "invalid", error: "Invalid checkout session reference." }),
      { status: 400, headers }
    );
  }

  const stripeSecretKey = env && env.STRIPE_SECRET_KEY ? String(env.STRIPE_SECRET_KEY).trim() : "";
  if (!stripeSecretKey) {
    return new Response(
      JSON.stringify({
        paid: false,
        payment_status: "unavailable",
        error: "Payment verification is temporarily unavailable. Please contact support@checkmytoy.com.",
      }),
      { status: 503, headers }
    );
  }

  try {
    const stripeRes = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: "GET",
        headers: {
          Authorization: `Bearer ${stripeSecretKey}`,
        },
      }
    );

    if (!stripeRes.ok) {
      return new Response(
        JSON.stringify({
          paid: false,
          payment_status: "not_found",
          error: "Could not verify payment session.",
        }),
        { status: stripeRes.status === 404 ? 404 : 502, headers }
      );
    }

    const session = await stripeRes.json();
    const meta = (session && session.metadata) || {};

    const isComplete = session && session.status === "complete";
    const isPaidStatus = session && session.payment_status === "paid";
    const isUsd = session && String(session.currency || "").toLowerCase() === "usd";
    const amountTotal = Number((session && session.amount_total) || 0);
    const amountSubtotal =
      session && session.amount_subtotal != null ? Number(session.amount_subtotal) : amountTotal;
    // Accepts exact $6.99 subtotal (and allows Stripe Tax add-on in amount_total if enabled later)
    const isExpectedAmount = amountSubtotal === EXPECTED_SUBTOTAL_CENTS && amountTotal >= EXPECTED_SUBTOTAL_CENTS;
    const isBosProduct = !meta.product || meta.product === "cmt_bos_50";

    const verifiedPaid = Boolean(isComplete && isPaidStatus && isUsd && isExpectedAmount && isBosProduct);

    const rawVin = String(meta.vin || "").trim().toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");
    const vin = rawVin.length === 17 ? rawVin : "UNSPECIFIED";

    // Strictly zero customer PII returned on public GET verification endpoint
    return new Response(
      JSON.stringify({
        paid: verifiedPaid,
        payment_status: verifiedPaid ? "paid" : String((session && session.payment_status) || "unpaid"),
        status: String((session && session.status) || "unknown"),
        vin: vin,
        product: "cmt_bos_50",
        clickwrap_version: String(meta.clickwrap_version || "2026-12-09"),
        amount_total_cents: amountTotal,
        currency: String((session && session.currency) || "usd"),
      }),
      { status: 200, headers }
    );
  } catch {
    return new Response(
      JSON.stringify({
        paid: false,
        payment_status: "error",
        error: "Temporary verification error. Please refresh or contact support@checkmytoy.com.",
      }),
      { status: 502, headers }
    );
  }
}
