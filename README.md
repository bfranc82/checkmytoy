# CheckMyToy LLC — Production Website & Cloudflare Pages Edge Repository (v38)

Official repository for **[www.checkmytoy.com](https://www.checkmytoy.com)** — 17-digit powersports VIN verification (NHTSA + U.S. CPSC `SaferProducts.gov` recalls + 77-brand WMI/PIN decoder), VinAudit NMVTIS referral integration, and $6.99 Stripe-unlocked 50-State Form CMT-BOS-50 Bill of Sale.

## Repository Layout (Cloudflare Pages)

- `public/` — Cloudflare Pages **Build output directory** (static frontend, favicons, OG image, Google Search Console verification file, `_headers`, `_redirects`, `robots.txt`, `sitemap.xml`, `site.webmanifest`)
- `functions/api/` — Cloudflare Pages Edge Functions (must stay at repo root outside `public/`):
  - `decode-vin.js` — NHTSA vPIC/Recalls + U.S. CPSC `SaferProducts.gov` + 77-WMI fallback + optional Upstash Redis cache
  - `create-checkout-session.js` — Server-enforced $6.99 Stripe Checkout session creator with Visa CE 3.0 audit metadata
  - `verify-bos-session.js` — Strict server-side `200 OK` Stripe payment verification
  - `stripe-webhook.js` — Web Crypto HMAC-SHA256 webhook handler + Resend confirmation receipt email

## Cloudflare Pages Build Settings

- **Framework preset:** `None`
- **Build command:** *(leave blank)*
- **Build output directory:** `public`
- **Compatibility date:** `2026-11-29`
- **Compatibility flag:** `nodejs_compat`
