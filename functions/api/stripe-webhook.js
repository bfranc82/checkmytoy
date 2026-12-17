// ============================================================================
// CHECKMYTOY LLC — CLOUDFLARE PAGES EDGE FUNCTION (/api/stripe-webhook)
// Edge V8 Web Crypto HMAC-SHA256 Stripe Webhook + Visa CE 3.0 Audit + Resend Notice
// Version: v38 rev18 (December 17, 2026) — Stripe Managed Payments (Sold through Link, LLC)
// Subscribed Event: checkout.session.completed
// ============================================================================

const SIGNATURE_TOLERANCE_SECONDS = 300; // 5-minute replay protection window

function jsonResponse(payload, status = 200) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function parseStripeSignatureHeader(headerValue) {
  const result = { timestamp: null, signatures: [] };
  if (!headerValue) return result;
  const parts = String(headerValue).split(",");
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key === "t" && /^\d+$/.test(val)) {
      result.timestamp = Number(val);
    } else if (key === "v1" && /^[a-f0-9]{64}$/i.test(val)) {
      result.signatures.push(val.toLowerCase());
    }
  }
  return result;
}

function bytesToHex(bytes) {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

function timingSafeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret) {
  const parsed = parseStripeSignatureHeader(sigHeader);
  if (!parsed.timestamp || parsed.signatures.length === 0) {
    return { valid: false, reason: "Missing timestamp or v1 signature." };
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - parsed.timestamp) > SIGNATURE_TOLERANCE_SECONDS) {
    return { valid: false, reason: "Signature timestamp outside tolerance window." };
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(webhookSecret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signedPayload = `${parsed.timestamp}.${rawBody}`;
  const sigBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(signedPayload));
  const expectedHex = bytesToHex(new Uint8Array(sigBuffer));

  const matched = parsed.signatures.some((candidate) => timingSafeEqualHex(candidate, expectedHex));
  return matched
    ? { valid: true }
    : { valid: false, reason: "Signature verification mismatch." };
}

async function claimIdempotencyEvent(env, eventId) {
  const url = env && env.UPSTASH_REDIS_REST_URL;
  const token = env && env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || !eventId) return { duplicate: false };
  const key = `cmt:stripe:evt:${eventId}`;
  try {
    // Atomic SET NX EX 604800 (7-day deduplication window for Stripe retries)
    const res = await fetch(`${url}/set/${encodeURIComponent(key)}/1?EX=604800&NX=true`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return { duplicate: false };
    const data = await res.json();
    return { duplicate: data.result !== "OK" };
  } catch {
    return { duplicate: false };
  }
}

async function logCe3AuditRecord(env, sessionId, record) {
  const url = env && env.UPSTASH_REDIS_REST_URL;
  const token = env && env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || !sessionId) return;
  const key = `cmt:ce3:bos:${sessionId}`;
  try {
    await fetch(`${url}/set/${encodeURIComponent(key)}?EX=7776000`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(record),
    });
  } catch {
    // Non-blocking audit log fallback (primary CE 3.0 record persists in Stripe PaymentIntent metadata)
  }
}

async function sendResendReceiptEmail(env, details) {
  const resendApiKey = env && env.RESEND_API_KEY ? String(env.RESEND_API_KEY).trim() : "";
  if (!resendApiKey || !details.customerEmail) {
    return { sent: false, reason: !resendApiKey ? "resend_not_configured" : "no_customer_email" };
  }

  const fromEmail =
    (env && env.RESEND_FROM_EMAIL) || "CheckMyToy Support <support@checkmytoy.com>";
  const replyToEmail = (env && env.SUPPORT_TO_EMAIL) || "support@checkmytoy.com";

  const receiptHtml = `
  <div style="font-family:Inter,Arial,sans-serif;color:#0F172A;max-width:620px;margin:0 auto;">
    <div style="background:#0F172A;color:#FFFFFF;padding:18px 22px;border-radius:12px 12px 0 0;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;color:#38BDF8;">CheckMyToy LLC &bull; Fulfillment &amp; Reprint Confirmation</div>
      <h2 style="margin:6px 0 0 0;font-size:19px;">Form CMT-BOS-50 Unlocked ($${escapeHtml(details.amountFormatted)})</h2>
    </div>
    <div style="border:1px solid #CBD5E1;border-top:none;border-radius:0 0 12px 12px;padding:20px 22px;background:#FFFFFF;">
      <p style="font-size:14px;line-height:1.55;margin-top:0;">Thank you for using <strong>CheckMyToy.com</strong>. Your one-time order of <strong>$${escapeHtml(details.amountFormatted)}</strong> has been confirmed and your customized 1-page <strong>Form CMT-BOS-50 (50-State Powersports Bill of Sale PDF)</strong> was unlocked immediately on-screen for printing or saving to your device. <strong>No physical goods are shipped.</strong></p>

      <div style="background:#FFFBEB;border:1px solid #FDE68A;border-radius:8px;padding:10px 13px;font-size:12px;line-height:1.5;color:#78350F;margin:12px 0;">
        <strong>Single-Charge Note:</strong> Your official tax-compliant payment receipt is emailed separately by <strong>Link (Stripe Managed Payments)</strong>. This email is a complimentary fulfillment and reprint reference from <strong>CheckMyToy LLC</strong> &mdash; <strong>not a second charge</strong>.
      </div>

      <table style="width:100%;border-collapse:collapse;font-size:13px;margin:16px 0;">
        <tr><td style="padding:7px 10px;border:1px solid #CBD5E1;background:#F8FAFC;font-weight:700;width:38%;">Deliverable</td><td style="padding:7px 10px;border:1px solid #CBD5E1;">Form CMT-BOS-50 — 50-State Powersports Bill of Sale PDF (Proprietary Software Template)</td></tr>
        <tr><td style="padding:7px 10px;border:1px solid #CBD5E1;background:#F8FAFC;font-weight:700;">17-Digit VIN</td><td style="padding:7px 10px;border:1px solid #CBD5E1;font-family:monospace;font-weight:700;">${escapeHtml(details.vin)}</td></tr>
        <tr><td style="padding:7px 10px;border:1px solid #CBD5E1;background:#F8FAFC;font-weight:700;">Total Charged</td><td style="padding:7px 10px;border:1px solid #CBD5E1;"><strong>$${escapeHtml(details.amountFormatted)}</strong> (One-Time incl. applicable tax &bull; Zero Subscriptions)</td></tr>
        <tr><td style="padding:7px 10px;border:1px solid #CBD5E1;background:#F8FAFC;font-weight:700;">Merchant / Seller of Record</td><td style="padding:7px 10px;border:1px solid #CBD5E1;"><strong>Sold through Link, LLC</strong> (Merchant of Record) &bull; <strong>CheckMyToy LLC</strong> (Seller of Record)</td></tr>
        <tr><td style="padding:7px 10px;border:1px solid #CBD5E1;background:#F8FAFC;font-weight:700;">Card Statement Descriptor</td><td style="padding:7px 10px;border:1px solid #CBD5E1;"><strong>LINK.COM* CHECKMYTOY</strong></td></tr>
        <tr><td style="padding:7px 10px;border:1px solid #CBD5E1;background:#F8FAFC;font-weight:700;">Checkout Reference</td><td style="padding:7px 10px;border:1px solid #CBD5E1;font-family:monospace;font-size:12px;">${escapeHtml(details.sessionId)}</td></tr>
        <tr><td style="padding:7px 10px;border:1px solid #CBD5E1;background:#F8FAFC;font-weight:700;">Confirmed (UTC)</td><td style="padding:7px 10px;border:1px solid #CBD5E1;">${escapeHtml(details.paidAtUtc)}</td></tr>
        <tr><td style="padding:7px 10px;border:1px solid #CBD5E1;background:#F8FAFC;font-weight:700;">Legal Terms Accepted</td><td style="padding:7px 10px;border:1px solid #CBD5E1;">18+ Clickwrap v${escapeHtml(details.clickwrapVersion)} (<a href="https://www.checkmytoy.com/terms" style="color:#0284C7;">Terms</a> &bull; <a href="https://www.checkmytoy.com/privacy" style="color:#0284C7;">Privacy</a> &bull; <a href="https://www.checkmytoy.com/refunds" style="color:#0284C7;">Refunds</a>)</td></tr>
      </table>

      <div style="background:#F0F9FF;border:1px solid #BAE6FD;border-radius:8px;padding:12px 14px;font-size:12.5px;line-height:1.5;color:#0C4A6E;">
        <strong>Need to Reprint or Request Support?</strong> Reply directly to this email, message us via <strong>Support Chat</strong> at <a href="https://www.checkmytoy.com/#support" style="color:#0284C7;">www.checkmytoy.com</a>, email <a href="mailto:support@checkmytoy.com" style="color:#0284C7;">support@checkmytoy.com</a>, or leave a voicemail at <strong>(856) 367-8177</strong> with your VIN and checkout reference above. We respond within 1 business day (Mon&ndash;Fri, 9:00 AM &ndash; 6:00 PM ET). You may also submit billing or refund requests through your Link receipt email.
      </div>

      <p style="font-size:11px;color:#64748B;margin-top:16px;line-height:1.45;">
        <em>Notice: Form CMT-BOS-50 is a proprietary CheckMyToy software template &mdash; not a government/DMV form and not legal advice. CheckMyToy LLC is not a law firm, not a Consumer Reporting Agency (Non-FCRA), and not a party to your private-party transaction.</em><br/><br/>
        CheckMyToy LLC (NJ Entity #0451550823) &bull; Registered Office: 971 US Highway 202N, Ste N, Branchburg, NJ 08876 &bull; Phone (Voicemail): (856) 367-8177 &bull; https://www.checkmytoy.com
      </p>
    </div>
  </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [details.customerEmail],
        reply_to: replyToEmail,
        subject: `CheckMyToy Fulfillment Reference: Form CMT-BOS-50 ($${details.amountFormatted}) — VIN ${details.vin}`,
        html: receiptHtml,
      }),
    });
    return { sent: res.ok, status: res.status };
  } catch {
    return { sent: false, reason: "network_error" };
  }
}

export async function onRequestPost(context) {
  const { request, env } = context;

  const webhookSecret =
    env && env.STRIPE_WEBHOOK_SECRET ? String(env.STRIPE_WEBHOOK_SECRET).trim() : "";
  if (!webhookSecret) {
    return jsonResponse({ received: false, error: "Webhook endpoint not configured." }, 500);
  }

  const sigHeader = request.headers.get("Stripe-Signature") || "";
  const rawBody = await request.text();

  const verification = await verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret);
  if (!verification.valid) {
    return jsonResponse({ received: false, error: "Invalid webhook signature." }, 400);
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ received: false, error: "Malformed webhook JSON." }, 400);
  }

  if (!event || !event.id || !event.type) {
    return jsonResponse({ received: false, error: "Invalid Stripe event structure." }, 400);
  }

  // Only process completed Checkout Sessions; acknowledge all other events cleanly with 200 OK
  if (event.type !== "checkout.session.completed") {
    return jsonResponse({ received: true, ignored: true, type: event.type }, 200);
  }

  // Deduplicate Stripe webhook retries via Upstash Redis (if configured)
  const dedup = await claimIdempotencyEvent(env, event.id);
  if (dedup.duplicate) {
    return jsonResponse({ received: true, duplicate: true, eventId: event.id }, 200);
  }

  const session = (event.data && event.data.object) || {};
  if (session.payment_status !== "paid") {
    return jsonResponse({ received: true, skipped: "payment_not_settled" }, 200);
  }

  const meta = session.metadata || {};
  const rawVin = String(meta.vin || "").trim().toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "");
  const vin = rawVin.length === 17 ? rawVin : "UNSPECIFIED";
  const clickwrapVersion = String(meta.clickwrap_version || "2026-12-09");
  const amountCents = Number(session.amount_total || 699);
  const amountFormatted = (amountCents / 100).toFixed(2);
  const customerEmail = String(
    (session.customer_details && session.customer_details.email) || session.customer_email || ""
  ).trim();
  const paidAtUtc = new Date().toISOString();

  // Send complimentary fulfillment & reprint confirmation via Plus Five Five, Inc. d/b/a Resend
  const receiptResult = await sendResendReceiptEmail(env, {
    customerEmail,
    vin,
    amountFormatted,
    sessionId: String(session.id || ""),
    clickwrapVersion,
    paidAtUtc,
  });

  // Record de-identified Visa CE 3.0 audit log in Upstash Redis (zero raw card data)
  await logCe3AuditRecord(env, session.id, {
    event_id: event.id,
    session_id: session.id,
    payment_intent: session.payment_intent || null,
    product: meta.product || "cmt_bos_50",
    vin: vin,
    amount_total_cents: amountCents,
    currency: session.currency || "usd",
    clickwrap_accepted: meta.clickwrap_accepted === "true",
    clickwrap_version: clickwrapVersion,
    clickwrap_timestamp_utc: meta.clickwrap_timestamp_utc || null,
    client_ip: meta.client_ip || null,
    user_agent: meta.user_agent || null,
    gpc_signal: meta.gpc_signal || "0",
    receipt_sent: receiptResult.sent,
    paid_at_utc: paidAtUtc,
  });

  return jsonResponse(
    {
      received: true,
      eventId: event.id,
      sessionId: session.id,
      receiptSent: receiptResult.sent,
    },
    200
  );
}
