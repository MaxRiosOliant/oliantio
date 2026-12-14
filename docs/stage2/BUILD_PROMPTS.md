# Oliant.io Stage 2 — Cursor build prompts

Paste each prompt into Cursor (Agent mode) on a fresh branch, in order. Each one is one PR.
Visual validation: `docs/stage2/VISUAL_QA.md`. Brand adjustments for screens: `docs/stage2/BRAND_APPLICATION.md`.
The two rule files in `.cursor/rules/` apply automatically; the page copy is in `docs/stage2/COPY.md`.

| # | Branch | What it does | Merge when |
| --- | --- | --- | --- |
| 0 | `stage2/audit` | Read-only audit, no code changes | Nothing to merge |
| 1a | `stage2/visual-check` | /brand-check page (preview only) + screenshot and contrast script | As soon as it runs on a preview |
| 1b | `stage2/brand-foundation` | Brand tokens, fonts, base components | After the visual checks. Real-device pass is after merge, on production |
| 2 | `stage2/nav-and-redirects` | New navigation, retire staff aug + Odoo, 301s, cross-link, schema | As soon as checks pass |
| 3 | `stage2/hubspot` | Forms, newsletter and tracking to HubSpot | After HubSpot forms exist and a test lead lands |
| 4 | `stage2/new-pages` | Solutions, Growth Systems, How we work, Delivery regions, case study | When every "(confirm)" in COPY.md is resolved |
| 5 | `stage2/homepage` | New homepage | On or after 2026-12-21 |
| 6 | `stage2/qa-reframe` | QA page intro + link to Oliant.com | On or after 2026-12-21 |

---

## Prompt 0 — Audit (no changes)

```
Read .cursor/rules/oliant-brand.mdc, .cursor/rules/oliant-io-stage2.mdc and docs/stage2/BUILD_PROMPTS.md.
Do not change any files. Produce docs/stage2/AUDIT.md (this is the only file you may create) listing:
1. Where design tokens live today (Tailwind v4 @theme / globals.css), current colours and fonts, and every place they differ from the brand rules.
2. Where the logo SVGs are and which lockups exist (horizontal, imagotype, isotype; colour and desaturated; light and dark).
3. The header, footer and mobile nav components and where nav items are defined.
4. Where 301 redirects are defined, and every existing redirect whose destination is the staff augmentation page or any Odoo page.
5. Exact paths and slugs of: homepage, QA service page, staff augmentation, digital marketing & SEO, every Odoo/partner page, contact, schedule a call, newsletter form, about, case studies.
6. The Zod schemas for each content collection and how service pages are rendered.
7. The contact, schedule-a-call and newsletter handlers: fields, honeypot, time check, Resend, Campaign Monitor.
8. Whether a cookie consent banner exists, and how GA4 is loaded.
9. Organization JSON-LD location and current content.
Finish with a list of risks or surprises.
```

Review AUDIT.md before running prompt 1a.

---

## Prompt 1a — Visual check tools

```
Branch: stage2/visual-check. Follow both rule files and docs/stage2/VISUAL_QA.md.
1. Create app route /brand-check: rendered only when VERCEL_ENV !== 'production' (return notFound() in production), robots noindex, excluded from the sitemap. Build it with the site's current tokens and components so it shows today's state; PR 1b will update it automatically by using the same tokens. Contents exactly as listed in VISUAL_QA.md section 1. Compute contrast ratios at runtime from the CSS variables (WCAG relative luminance) and show pass/fail for normal and large text.
2. Add devDependencies @playwright/test and @axe-core/playwright. Create scripts/visual-check.mjs and the npm script "visual:check" as described in VISUAL_QA.md section 2: BASE_URL and optional VERCEL_BYPASS env vars (send x-vercel-protection-bypass and x-vercel-set-bypass-cookie headers when set), five viewports, page list at the top of the script, wait for fonts (document.fonts.ready) before each screenshot, full-page PNGs, contact-sheet.html, axe-summary.md with colour-contrast first. Do not install browsers in CI; document `npx playwright install chromium webkit` in the README.
3. Run chromium for all viewports and webkit for the two phone viewports (closer to iPhone Safari).
4. Add visual-checks/ to .gitignore. Do not add the script to the CI build.
Check: lint and build pass; /brand-check returns 200 on the preview and 404 on a production build (VERCEL_ENV=production next build && next start); run visual:check against the preview and attach the contact sheet and axe summary to the PR as today's baseline.
```

---

## Prompt 1b — Brand foundation

```
Branch: stage2/brand-foundation. Follow .cursor/rules/oliant-brand.mdc strictly and use docs/stage2/AUDIT.md.
1. In app/globals.css (@theme inline): set --color-ink to #142314 (today it is #201e28) and make --color-brand-6 an alias of it, then remove the alias once nothing uses it. Define green-600…200, mist and white, and the brand gradient. Replace #87bd1f with green-300 (#8abe1f). #00b6ff is off-palette: replace each use with green-600 or ink depending on role, and list every replacement in the PR. Remove unused colour tokens.
2. Load Montserrat (400, 600, 700, 900) and Montserrat Alternates (300, 900) with next/font/google (display swap, latin). Replace Raleway 900 (today's display font) with Montserrat Alternates 900 and remove Raleway entirely.
3. Typography scale: hero H1 in Montserrat Alternates 900; H2/H3 in Montserrat 700; body Montserrat 400 at 16–18px / 1.6; eyebrows in Montserrat Alternates 300, uppercase, letter-spaced.
4. Base components (create or restyle, reuse existing ones where possible): Button (primary: green-600 bg + ink text; secondary: ink outline; on-dark variant), Section (white | mist | ink backgrounds, consistent vertical rhythm), TextCard (title + body + optional link, no image), Eyebrow, CTA band (ink background).
5. Logos: use only the files in public/brand/ (see public/brand/README.md); delete the plain-ring mark in components/layout/Logo.tsx. Header: oliant-horizontal.svg (oliant-horizontal-on-dark.svg on ink), 32–48px tall desktop, 28–32px mobile. Footer: oliant-stacked.svg (or -on-dark). Favicon (16, 32, 48) and apple-touch-icon (180): oliant-isotype-white.svg centred on an ink (#142314) square with ~12% padding, generated with a script into app/ (icon.png, apple-icon.png) and committed. Default OG image: oliant-stacked-on-dark.svg on ink. Render logos with <img> or next/image (unoptimized, explicit width/height), not inlined into JS; header logo gets priority loading. The tagline "CONNECT DATA WITH DECISIONS" must not appear anywhere; grep for it and remove any occurrence.
6. Contrast: no green text on white or mist. The audit found green text in links, meta lines and the light footer: change all of them to ink, with green underlines for links.
7. Do not change page copy, routes, titles or meta in this PR.
8. Add application tokens (link-on-light, focus ring, border, hover/pressed) as the brand rules describe, and record any that are not already in docs/stage2/BRAND_APPLICATION.md as `proposed`.
Check: lint and build pass; run Lighthouse on the preview for / and /contact-us and report CLS/LCP before vs after; run visual:check and attach the contact sheet next to the 1a baseline; zero axe colour-contrast violations. The real-device pass in VISUAL_QA.md section 3 happens after merge, on production; fixes from that pass go in a follow-up PR `stage2/brand-device-fixes` as application-token changes.
```

---

## Prompt 2 — Navigation, retirements, redirects, cross-link

```
Branch: stage2/nav-and-redirects. Follow both rule files; use AUDIT.md for paths.
1. Navigation is defined twice today (config/navigation.ts for the header, a separate list in content/home.ts for the footer). Make config/navigation.ts the single source for header and footer, then apply the new structure. Primary nav: Solutions (AI Engineering, Human Operations, AI Quality, Growth Systems) · How we work · Case studies · Insights · Company (About, Delivery regions, Careers → https://oliant.factorial.com/) · CTA button "Book a workflow review" → /contact-us.
   The Solutions/How we work/Delivery regions pages arrive in PR 4: until then, hide those items behind a config flag that is OFF in production, so no nav link 404s.
2. Add a secondary "Engineering capabilities" menu group (Custom development, MVP, Web, technology pages, cloud pages) in the nav dropdown and the footer.
3. Staff augmentation: remove it from the header, footer, the homepage service section (body only; the homepage <title> stays), both form topic lists, the sitemap and internal links. Add its URL to config/redirects.ts → /contact-us for now (PR 4 repoints it to /how-we-work).
   Redirects are applied in proxy.ts: confirm they answer with status 301 (not 307/308) and a single hop; fix proxy.ts if needed, including the two existing redirects.
4. Odoo and "Google Cloud Partner" are menu labels with no URL. Remove the Odoo label everywhere. Replace the Google Cloud label with the approved sentence as plain footer text: "OLIANT is a registered partner in the Google Cloud Partner Network". No redirects needed for these.
5. Digital marketing & SEO: keep the URL; remove it from the primary nav (it returns as Growth Systems in PR 4).
6. Footer: add "Part of Oliant. For distributed QA operations, visit Oliant.com." linking to https://www.oliant.com/?utm_source=oliant.io&utm_medium=referral&utm_campaign=oliant-family (rel="noopener"). Same company line, phone and address as today.
7. Organization JSON-LD (homepage only today; keep it there): name OLIANT, legalName Oliant LLC, url https://www.oliant.io, sameAs includes https://www.oliant.com plus existing social profiles.
8. Do not touch the homepage or QA page <title>.
Check: lint and build pass; curl -I on each retired URL on the preview returns a single 301 hop to the right destination; the sitemap no longer lists retired URLs; no internal links point at retired URLs (grep). Run visual:check on the preview and attach the contact sheet and axe summary.
```

---

## Prompt 3 — HubSpot forms, newsletter, tracking

Before running: in HubSpot, create the forms "oliant.io – Contact", "oliant.io – Schedule a call", "oliant.io – Newsletter"; the contact properties `business_unit` (dropdown: AI Automation & Operations, Distributed Quality Operations) and `lead_need` (dropdown, options in COPY.md); the oliant.io newsletter subscription type; and a Meetings link. Put the portal id and form IDs in Vercel env vars. This account rejects private app tokens, so do not create one.

```
Branch: stage2/hubspot. Follow both rule files; use AUDIT.md for the current handlers.
1. There is no .env.example yet: create it listing every env var the app already uses (Resend, Campaign Monitor, GA, etc.) plus the new ones, each with a one-line comment and no values. New: HUBSPOT_PORTAL_ID, HUBSPOT_REGION, HUBSPOT_FORM_CONTACT, HUBSPOT_FORM_SCHEDULE, HUBSPOT_FORM_NEWSLETTER, NEXT_PUBLIC_HUBSPOT_PORTAL_ID, NEXT_PUBLIC_HUBSPOT_MEETINGS_URL. Do not add HUBSPOT_PRIVATE_APP_TOKEN.
2. A server-only lib/hubspot.ts that POSTs to https://api-na2.hsforms.com/submissions/v3/integration/submit/{portalId}/{formGuid} with no Authorization header; body = fields[], context { hutk (hubspotutk cookie), pageUri, pageName }, legalConsentOptions when the newsletter checkbox is used. Typed result, 8s timeout, one retry on 5xx.
3. Contact form: add required "What would you like help with?" (lead_need options from COPY.md). Send hidden business_unit = "AI Automation & Operations", source page, and utm_source / utm_medium / utm_campaign captured on first landing (sessionStorage) and posted with the form.
4. Order in each handler: honeypot → time check → Zod validation → HubSpot submit → on HubSpot failure send the existing Resend email with the full payload and log the error. The user sees success if either path succeeded.
5. Schedule a call: replace the email-only flow with the HubSpot Meetings link (embed or link-out, whichever keeps CLS at 0); keep a plain contact fallback.
6. Newsletter: submit to the newsletter form (oliant.io subscription type). Remove the Campaign Monitor call but keep its code path documented in the PR description for the subscriber export.
7. Consent (there is no banner today, and GA4 loads without one): use HubSpot's cookie consent banner, configured in HubSpot for oliant.io and matching oliant.com's policy. Load the HubSpot tracking script (js.hs-scripts.com/{portalId}.js) on production only (afterInteractive). Gate GA4 on the visitor's analytics consent using HubSpot's privacy consent listener (_hsp.push(['addPrivacyConsentListener', …])) with Google Consent Mode v2 defaults set to denied for EU/EEA/UK visitors. Add lead_need to generate_lead. If Oliant decides on a different consent approach, stop and ask.
Check: lint and build pass; on the preview, submit each form and confirm the contact appears in HubSpot with business_unit and lead_need; force a HubSpot failure (bad form id in a preview env) and confirm the Resend fallback arrives.
```

After merge: export Campaign Monitor subscribers with consent dates, import into the oliant.io list in HubSpot, then cancel Campaign Monitor.

---

## Prompt 4 — New pages and Growth Systems

```
Branch: stage2/new-pages. Follow both rule files. Use docs/stage2/COPY.md as the only source of copy; if any text there is still marked (confirm), stop and list it instead of building that page.
1. Add a "solutions" content collection (or extend services) with a Zod schema: title, metaTitle, metaDescription, eyebrow, h1, intro, sections[], cta, order. Render with the PR 1 components: text-led, no stock images.
2. Create: /solutions/ai-engineering, /solutions/human-operations, /solutions/ai-quality, /how-we-work, /delivery-regions, using COPY.md.
3. Growth Systems: rewrite the existing digital marketing & SEO page in place (same URL) with the Growth Systems copy, new title, H1 and meta. Point the nav item "Growth Systems" at that URL.
4. Case studies: no case-study URL exists today (the Gmail case is inlined on the GCP and AWS pages). Add a case-studies collection, /case-studies (index) and /case-studies/gmail-thread-tracking from COPY.md. On the GCP and AWS pages keep a two-sentence summary of the case plus a link to the new page; do not delete their existing case text without replacing it this way. Add the payment-methods and Navegaxelmundo cases only if their COPY.md sections are complete.
5. Repoint the staff augmentation 301 to /how-we-work. Turn the nav flag from PR 2 ON.
6. Link GCP and AWS technology pages to the Gmail case study. Add each new page to the sitemap with a lastmod.
7. Each new page: one H1, canonical URL, OG tags, breadcrumb JSON-LD, internal links to two related solutions and to /contact-us.
Check: lint and build pass; every new URL returns 200 on the preview; no placeholder text; Lighthouse SEO and accessibility = 100 on each new page. Run visual:check on the preview and attach the contact sheet and axe summary.
```

---

## Prompt 5 — Homepage (merge on or after 2026-12-21)

```
Branch: stage2/homepage. Follow both rule files. Build the homepage from the "Homepage" section of docs/stage2/COPY.md, in this order: hero (ink band), problem, four solutions (TextCards), how we work (4 steps), proof (cases that exist + the partner line), where we deliver, Oliant-family band (ink) linking to Oliant.com with the UTM link, final CTA + newsletter.
Use the new meta title and description from COPY.md (replacing today's "Software Development and Team Augmentation in Europe and LATAM | OLIANT"). Remove the old "Unlock Your Potential" content, the generic service cards and the old "Why work with us" block. Keep the blog teaser, showing the latest posts.
No more than one visual on the whole page above the proof section, and it must be the brand isotype or graphic element, not a photo.
Check: lint and build pass; LCP and CLS on the preview no worse than the current production homepage; one H1; JSON-LD valid. Run visual:check on the preview and attach the contact sheet and axe summary.
Before merging, Oliant repeats the real-device pass (VISUAL_QA.md section 3) on the homepage.
Do not merge before 2026-12-21.
```

---

## Prompt 6 — QA page reframe (merge on or after 2026-12-21)

```
Branch: stage2/qa-reframe. Keep the URL and, until told otherwise, the current <title>. Replace the intro with the "QA page intro" text in COPY.md, add the Oliant.com box ("Need a dedicated QA team?") with the UTM link, and link to /solutions/ai-quality. Leave the rest of the page as it is.
Check: lint and build pass; run visual:check on the preview for the QA page.
```

---

## After launch
- Core Web Vitals baseline on the new homepage (PageSpeed Insights + Vercel Speed Insights).
- Watch Search Console Pages and queries weekly for 4 weeks before retiring any further pages.
- Submit the updated sitemap in Search Console.
