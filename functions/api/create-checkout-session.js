// ============================================================================
// CHECKMYTOY LLC — CLOUDFLARE PAGES EDGE FUNCTION (/api/create-checkout-session)
// Standalone $6.99 Form CMT-BOS-50 Stripe Checkout Creator (Edge V8 Native)
// Version: v38 rev11 (December 10, 2026) — Stripe Managed Payments Tax Code Support
// ============================================================================

const ALLOWED_ORIGINS = new Set([
  "https://www.checkmytoy.com",
  "https://checkmytoy.com",
]);

const CANONICAL_CLICKWRAP_VERSION = "2026-12-09";
const BOS_UNIT_AMOUNT_CENTS = 699;
const BOS_CURRENCY = "usd";
// Eligible Stripe Managed Payments digital tax code:
// txcd_10103000 = Software as a service (SaaS) - personal use
// Override anytime via Cloudflare Pages env var STRIPE_PRODUCT_TAX_CODE if desired.
const DEFAULT_MANAGED_TAX_CODE = "txcd_10103000";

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
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
  };
}

function sanitizeHttpBaseUrl(candidate) {
  const cleaned = String(candidate || "")
    .trim()
    .replace(/^["']+|["']+$/g, "")
    .replace(/\s+/g, "")
    .replace(/\/+$/, "");
  if (!cleaned) return "";
  try {
    const parsed = new URL(cleaned);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.origin;
    }
  } catch {
    return "";
  }
  return "";
}

function resolveBaseUrl(env, origin, requestUrl) {
  if (env && env.SITE_BASE_URL) {
    const fromEnv = sanitizeHttpBaseUrl(env.SITE_BASE_URL);
    if (fromEnv) return fromEnv;
  }
  if (origin && isAllowedOrigin(origin)) {
    const fromOrigin = sanitizeHttpBaseUrl(origin);
    if (fromOrigin) return fromOrigin;
  }
  if (requestUrl) {
    const fromReq = sanitizeHttpBaseUrl(requestUrl);
    if (fromReq && isAllowedOrigin(fromReq)) return fromReq;
  }
  return "https://www.checkmytoy.com";
}

export async function onRequestOptions(context) {
  const origin = context.request.headers.get("Origin") || "";
  return new Response(null, { status: 204, headers: corsHeaders(origin) });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const origin = (request.headers.get("Origin") || "").trim();
  const headers = corsHeaders(origin);

  if (origin && !isAllowedOrigin(origin)) {
    return new Response(JSON.stringify({ error: "Origin not permitted." }), {
      status: 403,
      headers,
    });
  }

  const stripeSecretKey = env && env.STRIPE_SECRET_KEY ? String(env.STRIPE_SECRET_KEY).trim() : "";
  if (!stripeSecretKey) {
    return new Response(
      JSON.stringify({
        error:
          "Checkout is temporarily unavailable. Please try again shortly or message us via Support Chat / support@checkmytoy.com.",
      }),
      { status: 503, headers }
    );
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ error: "Invalid checkout request payload." }), {
      status: 400,
      headers,
    });
  }

  // Strict 17-character powersports VIN validation (49 CFR § 565: no I, O, or Q)
  const rawVin = String((body && (body.vin || body.identifier)) || "").trim().toUpperCase();
  if (/[IOQ]/.test(rawVin)) {
    return new Response(
      JSON.stringify({
        error: "VINs cannot contain letters I, O, or Q (use 1 or 0) before unlocking your Bill of Sale.",
      }),
      { status: 400, headers }
    );
  }
  const vin = rawVin.replace(/[^A-HJ-NPR-Z0-9]/g, "");
  if (vin.length !== 17) {
    return new Response(
      JSON.stringify({
        error: "Please enter a valid 17-digit powersports VIN before starting checkout.",
      }),
      { status: 400, headers }
    );
  }

  // Enforce affirmative unchecked 18+ clickwrap consent & current legal version hash
  if (!body || body.clickwrapAccepted !== true) {
    return new Response(
      JSON.stringify({
        error:
          "Please confirm you are 18+ and accept the Terms of Service, Privacy Policy, Refund & Delivery Policy, and Binding Arbitration Agreement before checkout.",
      }),
      { status: 400, headers }
    );
  }

  const clickwrapVersion = String(body.clickwrapVersion || "").trim();
  if (clickwrapVersion !== CANONICAL_CLICKWRAP_VERSION) {
    return new Response(
      JSON.stringify({
        error:
          "Please refresh the page to review and accept the latest Terms of Service before checkout.",
      }),
      { status: 409, headers }
    );
  }

  const clientIp =
    (request.headers.get("CF-Connecting-IP") ||
      request.headers.get("X-Forwarded-For") ||
      "unavailable")
      .split(",")[0]
      .trim()
      .slice(0, 64);
  const userAgent = String(request.headers.get("User-Agent") || "unavailable").slice(0, 250);
  const secGpcHeader = request.headers.get("Sec-GPC") === "1";
  const gpcSignal = secGpcHeader || body.gpcSignal === true ? "1" : "0";
  const consentTimestampUtc = new Date().toISOString();

  const baseUrl = resolveBaseUrl(env, origin, request.url);
  const successUrl = `${baseUrl}/?bos_checkout=success&session_id={CHECKOUT_SESSION_ID}&vin=${encodeURIComponent(vin)}`;
  const cancelUrl = `${baseUrl}/?bos_checkout=canceled&vin=${encodeURIComponent(vin)}`;

  // Build Stripe Checkout Session form payload (server-locked $6.99; Stripe Managed Payments compatible)
  const form = new URLSearchParams();
  form.set("mode", "payment");
  form.set("success_url", successUrl);
  form.set("cancel_url", cancelUrl);
  form.set("billing_address_collection", "auto");
  form.set("customer_creation", "if_required");
  form.set("submit_type", "pay");

  const configuredPriceId =
    env && env.STRIPE_BOS_PRICE_ID ? String(env.STRIPE_BOS_PRICE_ID).trim() : "";
  const productTaxCode =
    env && env.STRIPE_PRODUCT_TAX_CODE
      ? String(env.STRIPE_PRODUCT_TAX_CODE).trim()
      : DEFAULT_MANAGED_TAX_CODE;

  if (configuredPriceId && configuredPriceId.startsWith("price_")) {
    form.set("line_items[0][price]", configuredPriceId);
    form.set("line_items[0][quantity]", "1");
  } else {
    form.set("line_items[0][price_data][currency]", BOS_CURRENCY);
    form.set("line_items[0][price_data][unit_amount]", String(BOS_UNIT_AMOUNT_CENTS));
    form.set(
      "line_items[0][price_data][product_data][name]",
      "50-State Powersports Bill of Sale PDF (Form CMT-BOS-50)"
    );
    form.set(
      "line_items[0][price_data][product_data][description]",
      `VIN-prefilled 1-page powersports Bill of Sale PDF (VIN: ${vin}). Instant digital on-screen unlock with emailed receipt; no physical shipping. Not a government/DMV form and not legal advice.`
    );
    form.set("line_items[0][price_data][product_data][tax_code]", productTaxCode);
    form.set("line_items[0][quantity]", "1");
  }

  // Note: Do NOT pass automatic_tax[enabled]=true when Stripe Managed Payments is active,
  // because Managed Payments automatically calculates, collects, and remits indirect tax.

  // PaymentIntent description & Visa Compelling Evidence 3.0 (CE 3.0) metadata
  form.set(
    "payment_intent_data[description]",
    `CheckMyToy Form CMT-BOS-50 Digital PDF — VIN ${vin}`
  );

  const ce3Metadata = {
    product: "cmt_bos_50",
    form_code: "CMT-BOS-50",
    vin: vin,
    asset_type: "VIN",
    amount_usd: "6.99",
    fulfillment_type: "instant_digital_pdf",
    clickwrap_accepted: "true",
    clickwrap_version: clickwrapVersion,
    clickwrap_timestamp_utc: consentTimestampUtc,
    client_ip: clientIp,
    user_agent: userAgent,
    gpc_signal: gpcSignal,
  };

  for (const [k, v] of Object.entries(ce3Metadata)) {
    form.set(`metadata[${k}]`, v);
    form.set(`payment_intent_data[metadata][${k}]`, v);
  }

  try {
    const stripeRes = await fetch("https://api.stripe.com/v1/checkout/sessions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${stripeSecretKey}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: form.toString(),
    });

    const data = await stripeRes.json().catch(() => ({}));
    if (!stripeRes.ok || !data || !data.url) {
      const stripeMsg =
        data && data.error && data.error.message ? String(data.error.message) : "";
      const stripeCode =
        data && data.error && data.error.code ? String(data.error.code) : "";
      const stripeParam =
        data && data.error && data.error.param ? String(data.error.param) : "";
      return new Response(
        JSON.stringify({
          error:
            "Unable to start $6.99 Stripe Checkout session. Please try again or contact support@checkmytoy.com.",
          stripe_status: stripeRes.status,
          stripe_code: stripeCode || undefined,
          stripe_param: stripeParam || undefined,
          stripe_detail: stripeMsg || undefined,
          sent_urls: {
            base_url: baseUrl,
            success_url: successUrl,
            cancel_url: cancelUrl,
          },
        }),
        { status: 400, headers }
      );
    }

    return new Response(
      JSON.stringify({
        id: data.id,
        url: data.url,
      }),
      { status: 200, headers }
    );
  } catch (err) {
    return new Response(
      JSON.stringify({
        error:
          "Checkout is temporarily unavailable. Please try again shortly or message us via Support Chat / support@checkmytoy.com.",
        detail: err && err.message ? String(err.message).slice(0, 160) : "network_error",
      }),
      { status: 500, headers }
    );
  }
}
