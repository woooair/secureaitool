# SecureAITool — Deployment & Configuration Guide

A complete, build-free static site: **325 HTML pages, 200 genuinely working browser-local tools,
70 long-form guides, 4 pillar hubs, 13 category hub pages, 16 premium reports, 11 legal/compliance pages,
plus a lead-magnet page, bundle/team/enterprise licensing and donation channels.**
No backend is required and every tool runs on the visitor's device via standard Web Crypto / JavaScript APIs.

## 1. Deploy to Cloudflare Pages (5 minutes)

1. Zip the **contents of this folder** (the folder that contains `index.html`), not the folder itself.
2. Cloudflare dashboard → **Workers & Pages → Create → Pages → Upload assets**.
3. Upload and deploy. Leave **Build command** and **Output directory** at their defaults (no build step).
4. Optional: add a custom domain (`secureaitool.com`) under Pages → Custom domains.

The same files also work on Netlify, Vercel, GitHub Pages or any static host.

## 2. Replace these placeholders before going live

### `assets/js/main.js` — top `CONFIG` object
| Constant | What to put |
|---|---|
| `WEB3FORMS_KEY` | Access key from web3forms.com (free). Forms fall back to Formspree, then `mailto:` automatically. |
| `FORMSPREE_ENDPOINT` | Your Formspree form URL, if you prefer Formspree. |
| `CRISP_WEBSITE_ID` | Crisp chat ID; leave empty and no chat script loads (zero performance cost). |
| `ADSENSE_CLIENT` | `ca-pub-...` from your AdSense account. |
| `GA4_ID` / `PLAUSIBLE_DOMAIN` | Analytics IDs; empty = no analytics script. |
| `CONTACT_EMAIL` | Your real inbox (also used in legal pages and `security.txt` references). |
| `AFFILIATE_IDS` | Your affiliate IDs for each program. |

### `ads.txt`
Replace `pub-XXXXXXXXXXXXXXXX` with your real AdSense publisher ID.

### `checkout/index.html`
- Replace the QR placeholder blocks with real **USDT TRC20 / WeChat / Alipay** QR images (drop them in `assets/img/`).
- Replace the sample USDT address `TYourTRC20AddressPlaceholder`.
- Wire Stripe / Paddle / Lemon Squeezy / Gumroad / PayPal payment links in the payment-method section.
- A unique order reference is generated client-side for manual reconciliation.
- Note: a static site cannot store payment secrets or perform automatic delivery; use the payment
  provider's own hosted checkout / webhooks, or deliver manually after QR/crypto transfers.

### Other assets
- Add a real `og.png` (1200×630 social share image).
- Replace legal-page entity names and every `contact@secureaitool.com` occurrence with your real details.
- `.well-known/security.txt` contains the same contact address and an expiry date.

## 3. Monetization map (all wired, content-labeled for compliance)

1. **Google AdSense** — fixed-height slots (no layout shift), lazy-loaded, labeled `Advertisement`.
2. **Direct ad sales** — leaderboard / medium-rectangle / native sponsored placements; `/advertise/` captures leads with a media-kit request form.
3. **Affiliate** — password managers, VPN, encrypted mail, CDN/WAF; every outbound link uses `rel="sponsored nofollow noopener"` and the site-wide disclosure page.
4. **Premium digital products** — 10 report packs sold through `/checkout/` with cards, PayPal, crypto and QR options.
5. **Lead magnet & retention** — save/bookmark tools and recent-tool history (localStorage) drive repeat visits.

## 4. SEO included out of the box

- `sitemap.xml` (176 URLs), `robots.txt`, `llms.txt`, `ads.txt`, `_headers`, `_redirects`, `site.webmanifest`.
- Canonical URLs, Open Graph + Twitter tags, breadcrumbs on every page.
- JSON-LD: `WebSite`, `ItemList`, `SoftwareApplication`, `FAQPage`, `Article`, `Product`.
- Fully responsive (tested at 390 px mobile and desktop) with no horizontal overflow.

## 5. Rebuilding from source (optional)

Generator sources live in the `build/` folder. After editing content or tool code:

```
python3 build_all.py      # regenerate every page and SEO file
python3 regression.py     # Playwright full-site test (errors, links, tool runs, mobile)
```

AdSense approval ultimately depends on Google's review of content quality and account standing;
the site ships the full legal, labeling and original-content baseline required for application.
