// ============================================================================
// CHECKMYTOY LLC — CLOUDFLARE PAGES EDGE FUNCTION (/api/support-message)
// Direct-Send Support Chat Delivery via Plus Five Five, Inc. d/b/a Resend
// Zero Monthly Overhead ($0.00/mo Resend Free + Optional Upstash Redis Rate Limit)
// Version: v38 rev18 (December 17, 2026) — Stripe Managed Payments (Sold through Link, LLC)
// ============================================================================

const ALLOWED_ORIGINS = new Set([
  "https://www.checkmytoy.com",
  "https://checkmytoy.com",
]);

function isAllowedOrigin(origin) {
  if (!origin) return true;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const u = new URL(origin);
    return u.hostname.endsWith(".pages.dev") || u.hostname === "localhost" || u.hostname === "127.0.0.1";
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

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

async function checkUpstashRateLimit(env, ip) {
  const url = env.UPSTASH_REDIS_REST_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token || !ip) return { allowed: true };
  const key = `cmt:support:rl:${ip}`;
  try {
    const incrRes = await fetch(`${url}/incr/${encodeURIComponent(key)}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!incrRes.ok) return { allowed: true };
    const data = await incrRes.json();
    const count = Number(data && data.result ? data.result : 1);
    if (count === 1) {
      await fetch(`${url}/expire/${encodeURIComponent(key)}/3600`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      });
    }
    return { allowed: count <= 5 };
  } catch {
    return { allowed: true };
  }
}

export async function onRequestOptions(context) {
  const origin = context.request.headers.get("Origin") || "";
  return new Response(null, { status: 204, headers: corsHeaders(origin) });
}

export async function onRequestPost(context) {
  const { request, env } = context;
  const origin = request.headers.get("Origin") || "";
  const headers = corsHeaders(origin);

  if (origin && !isAllowedOrigin(origin)) {
    return new Response(JSON.stringify({ ok: false, error: "Origin not permitted." }), {
      status: 403,
      headers,
    });
  }

  let body;
  try {
    body = await request.json();
  } catch {
    return new Response(JSON.stringify({ ok: false, error: "Invalid request payload." }), {
      status: 400,
      headers,
    });
  }

  // Silent honeypot filter for automated bots
  if (body && typeof body.company_website === "string" && body.company_website.trim().length > 0) {
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  }

  const email = String((body && body.email) || "").trim().slice(0, 160);
  const topic = String((body && body.topic) || "General Support").trim().slice(0, 120);
  const vin = String((body && body.vin) || "").trim().toUpperCase().replace(/[^A-HJ-NPR-Z0-9]/g, "").slice(0, 17);
  const message = String((body && body.message) || "").trim().slice(0, 2000);
  const pageUrl = String((body && body.pageUrl) || "https://www.checkmytoy.com/").trim().slice(0, 300);

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return new Response(JSON.stringify({ ok: false, error: "Please provide a valid email address." }), {
      status: 400,
      headers,
    });
  }
  if (message.length < 5) {
    return new Response(JSON.stringify({ ok: false, error: "Message is too short." }), {
      status: 400,
      headers,
    });
  }

  const clientIp = request.headers.get("CF-Connecting-IP") || request.headers.get("X-Forwarded-For") || "";
  const rl = await checkUpstashRateLimit(env, clientIp);
  if (!rl.allowed) {
    return new Response(
      JSON.stringify({ ok: false, error: "Too many messages submitted recently. Please email support@checkmytoy.com directly." }),
      { status: 429, headers }
    );
  }

  const resendApiKey = env.RESEND_API_KEY;
  if (!resendApiKey) {
    return new Response(
      JSON.stringify({ ok: false, error: "Support chat email delivery is initializing. Please use the email button below." }),
      { status: 503, headers }
    );
  }

  const supportInbox = env.SUPPORT_TO_EMAIL || "support@checkmytoy.com";
  const fromEmail = env.RESEND_FROM_EMAIL || "CheckMyToy Support <support@checkmytoy.com>";
  const submittedAt = new Date().toISOString();
  const vinSubjectSuffix = vin ? (" — VIN " + vin) : "";
  const vinReceiptSnippet = vin ? (" (VIN: <code>" + escapeHtml(vin) + "</code>)") : "";

  const ticketHtml = `
  <div style="font-family:Inter,Arial,sans-serif;color:#0F172A;max-width:600px;">
    <h2 style="margin:0 0 12px 0;color:#0284C7;">New CheckMyToy Support Chat Inquiry</h2>
    <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:14px;">
      <tr><td style="padding:6px 8px;border:1px solid #CBD5E1;font-weight:700;background:#F8FAFC;width:30%;">Customer Email</td><td style="padding:6px 8px;border:1px solid #CBD5E1;">${escapeHtml(email)}</td></tr>
      <tr><td style="padding:6px 8px;border:1px solid #CBD5E1;font-weight:700;background:#F8FAFC;">Topic</td><td style="padding:6px 8px;border:1px solid #CBD5E1;">${escapeHtml(topic)}</td></tr>
      <tr><td style="padding:6px 8px;border:1px solid #CBD5E1;font-weight:700;background:#F8FAFC;">17-Digit VIN</td><td style="padding:6px 8px;border:1px solid #CBD5E1;font-family:monospace;">${escapeHtml(vin || "Not provided")}</td></tr>
      <tr><td style="padding:6px 8px;border:1px solid #CBD5E1;font-weight:700;background:#F8FAFC;">Submitted (UTC)</td><td style="padding:6px 8px;border:1px solid #CBD5E1;">${escapeHtml(submittedAt)}</td></tr>
      <tr><td style="padding:6px 8px;border:1px solid #CBD5E1;font-weight:700;background:#F8FAFC;">Source URL</td><td style="padding:6px 8px;border:1px solid #CBD5E1;">${escapeHtml(pageUrl)}</td></tr>
    </table>
    <div style="padding:12px 14px;background:#F8FAFC;border:1px solid #CBD5E1;border-radius:8px;white-space:pre-wrap;font-size:14px;line-height:1.5;">${escapeHtml(message)}</div>
    <p style="font-size:11px;color:#64748B;margin-top:12px;">Reply directly to this email to respond to ${escapeHtml(email)}.</p>
  </div>
  `;

  try {
    const ticketRes = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [supportInbox],
        reply_to: email,
        subject: "[CheckMyToy Support] " + topic + vinSubjectSuffix,
        html: ticketHtml,
      }),
    });

    if (!ticketRes.ok) {
      return new Response(
        JSON.stringify({ ok: false, error: "Could not deliver message right now. Please use the direct email link below." }),
        { status: 502, headers }
      );
    }

    // Best-effort automated confirmation receipt to customer
    const receiptHtml = `
    <div style="font-family:Inter,Arial,sans-serif;color:#0F172A;max-width:600px;">
      <h2 style="margin:0 0 10px 0;color:#0284C7;">We received your message — CheckMyToy Support</h2>
      <p style="font-size:14px;line-height:1.5;">Thanks for reaching out to <strong>CheckMyToy LLC</strong>. Our team received your inquiry under <strong>${escapeHtml(topic)}</strong>${vinReceiptSnippet} and will respond within <strong>1 business day</strong> (Mon&ndash;Fri, 9:00 AM &ndash; 6:00 PM ET).</p>
      <p style="font-size:13px;color:#334155;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;padding:10px 12px;white-space:pre-wrap;">${escapeHtml(message)}</p>
      <p style="font-size:11px;color:#64748B;margin-top:14px;">CheckMyToy LLC (NJ Entity #0451550823) &bull; 971 US Highway 202N, Ste N, Branchburg, NJ 08876 &bull; Phone (Voicemail): (856) 367-8177 &bull; https://www.checkmytoy.com<br/>Reminder: On-site $6.99 Form CMT-BOS-50 orders are processed via <strong>Sold through Link, LLC (Stripe Managed Payments)</strong> as Merchant of Record (CheckMyToy LLC as Seller of Record) and appear on card statements as <strong>LINK.COM* CHECKMYTOY</strong>.</p>
    </div>
    `;

    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendApiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: fromEmail,
        to: [email],
        reply_to: supportInbox,
        subject: "CheckMyToy Support Receipt: " + topic,
        html: receiptHtml,
      }),
    }).catch(() => {});

    return new Response(JSON.stringify({ ok: true }), { status: 200, headers });
  } catch {
    return new Response(
      JSON.stringify({ ok: false, error: "Temporary network error. Please use the email button below." }),
      { status: 502, headers }
    );
  }
}
