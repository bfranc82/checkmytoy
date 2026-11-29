/**
 * CheckMyToy LLC (www.checkmytoy.com) — Cloudflare Pages Edge Function
 * Route: POST /api/stripe-webhook
 * File Path: functions/api/stripe-webhook.js
 * Canonical Version: v38 (Web Crypto HMAC-SHA256 + Idempotent Upstash + Resend CE 3.0 Receipt)
 *
 * Required Encrypted Secrets in Cloudflare Pages:
 *   - STRIPE_WEBHOOK_SECRET (whsec_...)
 * Optional Encrypted Secrets:
 *   - RESEND_API_KEY (re_...)
 *   - RESEND_FROM_EMAIL (default: "CheckMyToy Support <support@checkmytoy.com>")
 *   - UPSTASH_REDIS_REST_URL
 *   - UPSTASH_REDIS_REST_TOKEN
 */

const SIGNATURE_TOLERANCE_SECONDS = 300; // 5-minute replay protection window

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

async function computeHmacSha256Hex(secret, payload) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sigBuf = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  const bytes = new Uint8Array(sigBuf);
  let hex = "";
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return hex;
}

async function verifyStripeSignature(rawBody, sigHeader, webhookSecret) {
  if (!sigHeader || !webhookSecret) return false;
  const parts = sigHeader.split(",").map((p) => p.trim());
  let timestamp = null;
  const v1Signatures = [];
  for (const part of parts) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx);
    const v = part.slice(idx + 1);
    if (k === "t") timestamp = Number(v);
    if (k === "v1") v1Signatures.push(v);
  }
  if (!timestamp || !Number.isFinite(timestamp) || v1Signatures.length === 0) {
    return false;
  }
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - timestamp) > SIGNATURE_TOLERANCE_SECONDS) {
    return false;
  }
  const expected = await computeHmacSha256Hex(webhookSecret, timestamp + "." + rawBody);
  for (const candidate of v1Signatures) {
    if (timingSafeEqualHex(expected, candidate)) return true;
  }
  return false;
}

async function claimIdempotentEvent(env, eventId) {
  if (!env || !env.UPSTASH_REDIS_REST_URL || !env.UPSTASH_REDIS_REST_TOKEN) {
    return true; // Graceful $0-burn fallback when Redis is unset
  }
  try {
    const res = await fetch(env.UPSTASH_REDIS_REST_URL, {
      method: "POST",
      headers: {
        "Authorization": "Bearer " + env.UPSTASH_REDIS_REST_TOKEN,
        "Content-Type": "application/json"
      },
      body: JSON.stringify(["SET", "cmt:stripe:evt:" + eventId, "1", "NX", "EX", 604800])
    });
    if (!res.ok) return true;
    const data = await res.json();
    return data && data.result === "OK";
  } catch (e) {
    return true;
  }
}

async function sendReceiptEmail(env, session) {
  if (!env || !env.RESEND_API_KEY) return;
  const customerEmail = session && session.customer_details && session.customer_details.email;
  if (!customerEmail) return;

  const vin = (session.metadata && session.metadata.vin) || "UNSPECIFIED";
  const fromAddr = env.RESEND_FROM_EMAIL || "CheckMyToy Support <support@checkmytoy.com>";
  const returnLink =
    "https://www.checkmytoy.com/?bos_checkout=success&session_id=" +
    encodeURIComponent(session.id) +
    (vin !== "UNSPECIFIED" ? "&vin=" + encodeURIComponent(vin) : "");

  const html =
    '<div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#0F172A;line-height:1.6;">' +
    '<h2 style="color:#0284C7;margin-bottom:8px;">CheckMyToy LLC — Order Confirmation &amp; Receipt</h2>' +
    '<p>Thank you for purchasing <strong>Form CMT-BOS-50 (50-State Powersports Bill of Sale)</strong>.</p>' +
    '<table style="width:100%;border-collapse:collapse;margin:16px 0;font-size:14px;">' +
    '<tr><td style="padding:8px;border:1px solid #E2E8F0;font-weight:bold;">Product</td><td style="padding:8px;border:1px solid #E2E8F0;">Form CMT-BOS-50 — 50-State Powersports Bill of Sale PDF</td></tr>' +
    '<tr><td style="padding:8px;border:1px solid #E2E8F0;font-weight:bold;">VIN Scanned</td><td style="padding:8px;border:1px solid #E2E8F0;font-family:monospace;">' + vin + '</td></tr>' +
    '<tr><td style="padding:8px;border:1px solid #E2E8F0;font-weight:bold;">Amount Paid</td><td style="padding:8px;border:1px solid #E2E8F0;">$6.99 USD (Paid via Stripe)</td></tr>' +
    '<tr><td style="padding:8px;border:1px solid #E2E8F0;font-weight:bold;">Order Session ID</td><td style="padding:8px;border:1px solid #E2E8F0;font-family:monospace;font-size:12px;">' + session.id + '</td></tr>' +
    '</table>' +
    '<p><a href="' + returnLink + '" style="display:inline-block;background:#0284C7;color:#FFFFFF;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:8px;">Re-Open &amp; Print Your Unlocked Bill of Sale PDF &rarr;</a></p>' +
    '<p style="font-size:12px;color:#475569;margin-top:20px;">Need assistance? Reply or email support@checkmytoy.com.<br/>CheckMyToy LLC • 971 US Highway 202N, Ste N, Branchburg, NJ 08876 • www.checkmytoy.com</p>' +
    '</div>';

  await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Authorization": "Bearer " + env.RESEND_API_KEY,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      from: fromAddr,
      to: [customerEmail],
      reply_to: "support@checkmytoy.com",
      subject: "Your Unlocked Form CMT-BOS-50 Bill of Sale Receipt" + (vin !== "UNSPECIFIED" ? " (" + vin + ")" : ""),
      html
    })
  });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const jsonHeaders = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" };

  if (!env || !env.STRIPE_WEBHOOK_SECRET) {
    return new Response(JSON.stringify({ error: "STRIPE_WEBHOOK_SECRET not configured." }), { status: 500, headers: jsonHeaders });
  }

  // Read exact raw bytes before any JSON parsing
  const rawBody = await request.text();
  const sigHeader = request.headers.get("Stripe-Signature") || "";

  const isValid = await verifyStripeSignature(rawBody, sigHeader, env.STRIPE_WEBHOOK_SECRET);
  if (!isValid) {
    return new Response(JSON.stringify({ error: "Invalid Stripe webhook signature." }), { status: 400, headers: jsonHeaders });
  }

  let event;
  try {
    event = JSON.parse(rawBody);
  } catch (e) {
    return new Response(JSON.stringify({ error: "Malformed webhook JSON." }), { status: 400, headers: jsonHeaders });
  }

  if (event.type === "checkout.session.completed") {
    const session = event.data && event.data.object;
    if (session && session.payment_status === "paid") {
      const firstDelivery = await claimIdempotentEvent(env, event.id);
      if (firstDelivery) {
        try {
          context.waitUntil(sendReceiptEmail(env, session).catch(() => {}));
        } catch (e) {}
      }
    }
  }

  return new Response(JSON.stringify({ received: true, id: event.id }), { status: 200, headers: jsonHeaders });
}
