# Stage 2 audit

Read-only snapshot of the repo against `.cursor/rules/oliant-brand.mdc` and `.cursor/rules/oliant-io-stage2.mdc`. No other files were changed. Generated content under `lib/content/generated/` is produced by `scripts/build-content.mts` (`postinstall` / `dev` / `build`) and is gitignored.

---

## 1. Design tokens

**Where they live.** Tailwind v4, no `tailwind.config`. The only theme file is `app/globals.css`:

- `:root` holds layout sizes, `--background: #ffffff`, `--foreground: #201e28`.
- `@theme inline` (lines 18–36) maps fonts and colours into Tailwind utilities (`bg-ink`, `text-brand-5`, `bg-neutral-1`, and so on).
- Many components also hardcode the same hex values instead of the tokens.

**Fonts loaded.** `app/layout.tsx` uses `next/font/google`:

| Family | How it is loaded | CSS variable | Theme name |
| --- | --- | --- | --- |
| Montserrat | Latin, no `weight` (variable font, every weight available) | `--font-montserrat` | `--font-sans` |
| Raleway | Latin, weight 900 only | `--font-raleway` | `--font-display` |

Body (`app/globals.css`) is Montserrat, 16px, line-height `1.5rem` (1.5). Fallback is Arial. Montserrat Alternates is not loaded.

**Current colour tokens**

| Token | Hex | Closest brand token |
| --- | --- | --- |
| `--color-ink` | `#201e28` | Not brand ink. Brand ink is `#142314`. |
| `--color-paper` | `#ffffff` | `--color-white` |
| `--color-brand` | `#9fc418` | `--color-green-200` |
| `--color-brand-2` | `#87bd1f` | Not in the brand palette. |
| `--color-brand-3` | `#71b726` | `--color-green-400` |
| `--color-brand-4` | `#5ab12d` | `--color-green-500` |
| `--color-brand-5` | `#45ab34` | `--color-green-600` |
| `--color-brand-6` | `#142314` | This is brand ink, under the wrong name. |
| `--color-neutral-1` | `#e1e3e1` | `--color-mist` |
| `--color-neutral-2` | `#adb2ad` | Not in the brand palette. |
| `--color-neutral-3` | `#808680` | Not in the brand palette. |
| `--color-sky` | `#00b6ff` | Not in the brand palette (blue). |
| `--foreground` / `--background` | `#201e28` / `#ffffff` | Same split as ink / paper. |

Brand green `#8abe1f` (`--color-green-300`) is not defined. There is no named brand gradient token. `--radius-main: 1rem` exists; corner radii in components are still one-off (`rounded-2xl`, `rounded-tl-[3rem]`, `rounded-tr-[15rem]`).

**Where this differs from the brand rules**

- **Wrong ink.** UI text, borders, and the scrolled header use `#201e28`. Brand ink `#142314` appears as `--color-brand-6` and in the dark footer gradient and `.process-step-text`, so the page mixes two near-blacks.
- **Off-palette colours in real UI.** `#87bd1f` is a theme stop and is used as green menu text (`.is-green` in `app/globals.css`, mobile group labels in `components/layout/Nav.tsx`). `#00b6ff` (`sky`) is the end of the card border gradient in `components/sections/ServiceGrid.tsx` and `components/sections/ReasonColumns.tsx`. `#adb2ad` and `#808680` are input borders, placeholders, and eyebrows. `components/sections/ArticleGrid.tsx` also uses `#a0a1a0`. Form errors use `#9f1239` and `#ffb4b4` (`components/forms/FormControls.tsx`).
- **Display face is Raleway, not Montserrat Alternates.** Homepage H1 (`components/sections/Hero.tsx`), page heroes (`components/sections/PageHero.tsx`), and the insights title (`components/sections/Insights.tsx`) use `font-display` plus `.text-outline` (transparent fill, 0.6px white stroke). Service H1s are Montserrat 900 (`ServiceHero.tsx`), not Alternates.
- **Weights outside the allowed set.** Brand allows Montserrat 400, 600, 700, 900. The site uses 800 (`font-extrabold`) widely for H3/H4 and footer headings, 700 (`font-bold`) for emphasis, and 500 (`font-medium`) on form labels and service hero text. Because Montserrat is loaded as a variable font, those weights actually render.
- **Eyebrows** are Montserrat 600, uppercase, tracked, in `neutral-3` or `#a0a1a0`. They are not Montserrat Alternates 300.
- **Body line-height is 1.5**, not 1.6. Service hero body copy is 20px (`text-xl`).
- **Buttons** (`components/ui/ButtonLink.tsx`): primary is a five-stop gradient `#9fc418 → #87bd1f → #71b726 → #5ab12d → #45ab34` with ink text. Brand primary is a flat green-600 (`#45ab34`) background with ink text. Focus ring is `outline-brand` (`#9fc418`).
- **Green text on light backgrounds.** Links and meta text use brand green as the text colour, which fails the “ink text, green underline” rule:
  - `components/sections/ProseSection.tsx` and `ServiceCatalog.tsx`: `text-brand-5` (`#45ab34`) on white.
  - `ArticleBody.tsx`: green underline, hover turns the link `text-brand-5`.
  - `ArticleAuthor.tsx`, `ArticleByline.tsx`, `Insights.tsx`: `text-brand-4` (`#5ab12d`).
  - `ShareLinks.tsx`: hover `text-brand-5`.
  - Header and footer hovers: `hover:text-[#9fc418]`. On the dark header this is allowed; on the light footer (services, blog, contact) it is green text on white.
- **Checked form controls** use `checked:bg-brand` (`#9fc418`) with a white tick (`components/layout/NewsletterForm.tsx`, `ContactSection.tsx`).
- **Footer dark band** `linear-gradient(180deg,#45ab34,#142314)` matches the allowed “green into ink” gradient. The light footer (`theme="light"`) is white with the current ink.
- **Graphic behind copy.** `public/images/home/wordmark.svg` (the colour spiral, despite the filename) is a full-section background on `WhyWorkWithUs`, behind the section text.

---

## 2. Logo SVGs

There is no set of approved lockup files (colour and desaturated, light and dark). What exists:

| File | What it actually is | Colour | Where used |
| --- | --- | --- | --- |
| `public/images/home/logo.svg` | Horizontal lockup, viewBox `0 0 132 28`. Isotype is a **plain ring**, not the spiral. Wordmark to the right. `fill="currentColor"`. | Desaturated; colour follows the parent. | Not referenced. The header inlines the same paths. |
| `components/layout/Logo.tsx` | Same horizontal lockup as `logo.svg`, copied as inline SVG. | `currentColor`. Header sets `text-paper`, so it renders white on the dark bar. | Site header, links to `/`. |
| `public/images/home/footer-logo.svg` | Imagotype: spiral isotype (stroked ellipses) **above** the wordmark. viewBox `0 0 390 116`. `currentColor`. | Desaturated. Dark footer → white. Light footer → `#201e28`. | `components/layout/Footer.tsx` injects the file with `dangerouslySetInnerHTML`. |
| `public/images/home/wordmark.svg` | **Isotype only** (the spiral). Gradient stops `#9FC418` → `#45AB34`. No wordmark. | Full colour. | Background image on `WhyWorkWithUs`. |
| `public/images/home/logo.png` | Colour spiral isotype. Raster reads as a black field behind the green spiral. | Full colour. | Organization JSON-LD `logo` only (`lib/seo.ts`). Not shown in the header or footer. |

**Missing lockups**

- No horizontal lockup whose isotype is the spiral.
- No colour (green-gradient) horizontal or imagotype. Colour exists only as the isotype.
- No separate light and dark files. Light/dark is `currentColor` plus the parent’s text colour.
- No desaturated isotype-only SVG.
- **No tagline.** “CONNECT DATA WITH DECISIONS” does not appear in any SVG or in the footer.

Other SVGs under `public/images/` are page illustrations, check icons, and social marks, not logo lockups.

---

## 3. Header, footer, mobile nav

| Piece | File | Notes |
| --- | --- | --- |
| Header | `components/layout/Header.tsx` | Client component. Fixed bar, height `5.125rem`. `Logo` + `Nav` + desktop CTA. |
| Primary + mobile nav | `components/layout/Nav.tsx` | One component. Desktop mega menu at `desk` (`73rem`). Below that, a hamburger opens a panel (`bg-ink`) with the same items, group labels, and the CTA. |
| Shell | `components/layout/SiteShell.tsx` | Skip link, header, `<main id="main">`, footer. |
| Footer | `components/layout/Footer.tsx` | Imagotype, three link columns, BBB badge, “Get in touch” card, phone, `NewsletterForm`, social icons. |

**Where items are defined (two sources, not one)**

- Primary nav, including the mobile menu: `config/navigation.ts` → `primaryNav`.
- Header CTA label and href: `content/home.ts` → `home.header` (`"Schedule a Call"` → `/schedule-a-call`). The mobile menu repeats that CTA.
- Footer columns, newsletter labels, schedule/contact buttons, social links: `content/home.ts` → `home.footer`. Footer does **not** read `primaryNav`.
- Careers URL: `config/site.ts` → `site.careersUrl` (`https://oliant.factorialhr.com/`). Header careers link and footer “Job Opportunities” both use it, with `data-track="careers-click"`.

**`primaryNav` today**

- Our Services
  - Enterprise Solutions: Web Development `/services/web`, Staff Augmentation `/services/staff-augmentation`, Custom Development `/services/custom-development`, MVP Development `/services/mvp-development`
  - QA Testing & Automation `/services/qa`: Manual Testing, Automation, Performance Testing (in-page hashes)
  - Digital Marketing & SEO `/services/digital-marketing-seo`: SEO Optimization, Content Marketing, Social Media Marketing (hashes)
  - Partners: “Google Cloud Partner” and “Odoo” — **labels only, no `href`**. Rendered as text, not links.
- Technologies: Languages (`.Net / C#`, Java, Node, Python), Frameworks (React, Angular), No Code (WebFlow, WordPress), Cloud (Google Cloud Platform, AWS, Microsoft Azure). Paths are `/services/development/<slug>`.
- Blog `/blog`, About Us `/about-us`, Contact Us `/contact-us`, Careers (external).

**Footer columns today** (`content/home.ts`)

- Discover Oliant: Web Development, QA Testing & Automation, Digital Marketing & SEO, **Products Partnership → `/schedule-a-call`**
- Resources: Blog
- Oliant: About Us, Contact Us, Job Opportunities (Factorial), Privacy Policy

Staff augmentation is in the header and on the homepage service grid. It is not a footer link. Odoo is only the unlinked nav label.

**Header modes.** `transparent` on the homepage (`app/(site)/layout.tsx`); solid after 30px scroll (`bg-[#201e28e6]`). Other routes use `solid` (`bg-ink`) unless the page body starts with `<PageHero>` (`darkHero` in the page build).

**Footer themes.** Default is the green→ink gradient. Light (white) footer: `app/(services)/layout.tsx`, `app/(light)/layout.tsx` (blog, articles, categories), and `content/pages/contact-us.mdx` (`footer: light`).

---

## 4. 301 redirects

**Defined in** `config/redirects.ts`. Applied by `proxy.ts` (Next.js 16 request proxy, not `next.config.ts`). `next.config.ts` says redirects stay in the proxy so the destination drops the query string. The proxy matcher is only the two sources below. Both are `permanent: true` → **301**. The destination URL has an empty search string.

| Source | Destination |
| --- | --- |
| `/all-articles` | `/blog` |
| `/oliant-form-usa` | `/contact-us` |

**Redirects whose destination is the staff augmentation page or any Odoo page: none.** There is no Odoo URL in the redirect table, and nothing points at `/services/staff-augmentation`.

---

## 5. Paths and slugs

Canonical host in `config/site.ts` is `https://www.oliant.io` (no trailing slash). `lib/seo.ts` `absoluteUrl` strips trailing slashes.

| Asked for | Path | Slug / source | Document `<title>` |
| --- | --- | --- | --- |
| Homepage | `/` | `app/(site)/page.tsx` (not a content document) | `Software Development and Team Augmentation in Europe and LATAM \| OLIANT` (`absoluteTitle`) |
| QA service | `/services/qa` | `content/services/qa.mdx`, slug `qa` | `QA Services & Software Testing` (`seo.title`, passed as `absoluteTitle`, so the layout template does not append `\| Oliant`) |
| Staff augmentation | `/services/staff-augmentation` | slug `staff-augmentation` | `Staff Augmentation Services \| Nearshore Teams \| OLIANT` |
| Digital marketing & SEO | `/services/digital-marketing-seo` | slug `digital-marketing-seo` | `Digital Marketing & SEO Services \| OLIANT` |
| Contact | `/contact-us` | `content/pages/contact-us.mdx`, slug `contact-us` | `Contact Us` |
| Schedule a call | `/schedule-a-call` | `content/pages/schedule-a-call.mdx`, slug `schedule-a-call` | `Schedule a Call` |
| Newsletter form | No page. Rendered in the footer by `components/layout/NewsletterForm.tsx`. Posts to `/api/forms/newsletter`. | — | — |
| About | `/about-us` | `content/pages/about-us.mdx`, slug `about-us` | `About Us` |
| Case studies | **No case-study route.** | See below. | — |

**Odoo and partner pages.** There is no Odoo document and no `/odoo` (or similar) route. Nav “Odoo” and “Google Cloud Partner” have no href. Footer “Products Partnership” goes to `/schedule-a-call`. The only page that states the Google Cloud partner line is:

- `/services/development/google-cloud-platform` — slug `google-cloud-platform`, parent `development`. Copy includes “OLIANT is a registered partner in the Google Cloud Partner Network.”

**Other public service paths** (all `layout: landing`). A service that is a parent of other services gets `path: null` in `scripts/build-content.mts` and is not routed.

Top-level (`app/(services)/services/[slug]/page.tsx`):

| Path | Slug |
| --- | --- |
| `/services/web` | `web` |
| `/services/staff-augmentation` | `staff-augmentation` |
| `/services/mvp-development` | `mvp-development` |
| `/services/qa` | `qa` |
| `/services/digital-marketing-seo` | `digital-marketing-seo` |
| `/services/custom-development` | `custom-development` |

Nested (`app/(services)/services/[slug]/[child]/page.tsx`), parent slug `development`. **`/services/development` itself 404s** (`content/services/development.mdx` is only a parent, `path: null`).

| Path | Slug |
| --- | --- |
| `/services/development/net` | `net` |
| `/services/development/react` | `react` |
| `/services/development/angular` | `angular` |
| `/services/development/java` | `java` |
| `/services/development/node` | `node` |
| `/services/development/python` | `python` |
| `/services/development/webflow` | `webflow` |
| `/services/development/wordpress` | `wordpress` |
| `/services/development/google-cloud-platform` | `google-cloud-platform` |
| `/services/development/aws` | `aws` |
| `/services/development/microsoft-azure` | `microsoft-azure` |

**Case studies.** Collection is `content/projects/`. One document: `content/projects/gmail-thread-tracking.mdx`. Slug comes from the filename (`gmail-thread-tracking`), not frontmatter. It is not a page. `ServiceProjects` inlines it on:

- `/services/development/google-cloud-platform` (`projectsHeading: "Our Google Cloud work"`)
- `/services/development/aws` (`projectsHeading: "Our AWS work"`)

**Other indexable routes** (for later sitemap work): `/blog`, `/articles/<slug>`, `/categories/<slug>` (`technology`, `innovation`, `biz-tech`, `talent`, `software-development`), `/privacy-policy`. Sitemap is `app/sitemap.ts` from `lib/content` `sitemapPaths`, plus `/` and `/blog`. No `noindex: true` documents were found. `app/robots.ts` allows `/` for every user agent and does not vary by environment.

---

## 6. Zod schemas and service rendering

Schemas: `lib/content/schemas.ts`. The build script parses frontmatter, validates, and writes `lib/content/generated/meta.ts` plus MDX loaders. `lib/content/index.ts` exports `articles`, `authors`, `categories`, `projects`, `services`, `pages`.

| Schema | Collection | Required fields (short) |
| --- | --- | --- |
| `articleSchema` | `content/articles/*.md` | `title`, `slug`, `date`, `author`, `category`, `excerpt`, `coverImage {src, alt}`, optional `heading`, `updated`, `draft` (default false), `relatedServices`, `relatedArticles`, `faq`, `seo`. Cover must live under `/images/articles/<slug>/`. |
| `authorSchema` | `content/authors/*.md` | `name`, `slug`, optional `role`, `avatar` (must be `/images/authors/<slug>/…`). |
| `categorySchema` | `content/categories/*.mdx` | `name`, `slug`, optional `description`, `order`, `seo`. Path `/categories/<slug>`. |
| `pageSchema` | `content/pages/*.mdx` | `title`, `slug`, optional `heading`, `layout` (`document` \| `landing` \| `standalone`), `footer` (`dark` \| `light`), `seo`. Path `/<slug>`. |
| `projectSchema` | `content/projects/*.mdx` | `title`, `label`, `stack[] {name, description}`. Slug is the filename. Body is stored as a string, not MDX. |
| `serviceSchema` | `content/services/*.mdx` | `title`, `slug`, `summary`, `order`, optional `parent`, `heading`, `layout` (`document` \| `landing`), `projectsHeading` (default `"Our work"`), `projects` (slugs), `seo`. |
| `seoSchema` | nested | optional `title`, `description`, `image`, `noindex` (default false). |

`content/home.ts` is a plain TypeScript module. It is not Zod-validated and not MDX. The homepage is composed in `app/(site)/page.tsx` from `Hero`, `ServiceGrid`, `WhyWorkWithUs`, `Process`, `Insights`.

**How a service page renders**

1. One-level pages: `app/(services)/services/[slug]/page.tsx`. `generateStaticParams` lists services with no `parent` and a non-null `path`. `ensureStatic = "navigation"`. Metadata via `buildMetadata` (`lib/seo.ts`): `absoluteTitle` is `seo.title` when set.
2. Nested pages: `app/(services)/services/[slug]/[child]/page.tsx`. Params are parent slug + child slug.
3. Both render `components/sections/ServiceDocument.tsx`:
   - Breadcrumb: Home / Services / [parent title, plain text because the parent path is null] / service title. BreadcrumbList JSON-LD from `components/sections/Breadcrumbs.tsx`.
   - `layout: "landing"` (every public service): MDX body, with a `ServiceProjects` override that injects referenced projects.
   - Otherwise (`document`, unused by current public services): `PageIntro` + `ContentBody`.
4. Pages in `content/pages` render through `app/[slug]/page.tsx` → `PageDocument`. `landing` and `standalone` render the MDX body; `document` uses breadcrumbs + intro + body.

---

## 7. Form handlers

Shared gate: `lib/forms/http.ts` `admit()`, used by all three.

Order: **rate limit → honeypot → time check → JSON parse → Zod → send.**

| Check | Behaviour |
| --- | --- |
| Rate limit | `lib/forms/spam.ts`. 5 requests / 10 minutes / IP (`x-forwarded-for` first hop, else `x-real-ip`). In-memory map on that server instance. Over limit → 429. |
| Honeypot | Field `hp_field`. UI: `components/forms/FormControls.tsx` `Honeypot` (visually hidden “Company website”). Any non-empty value returns **200 `{ ok: true }`** and does not send. |
| Time check | Client stores `startedAt` on mount (`useFormSubmit`). Server requires elapsed time between **3 seconds** and **24 hours**. Fail → 400. |
| Client extras | `useFormSubmit` also sends `pageUrl` (`window.location.href`) and, on success, `generate_lead` with `{ form_name }`. |

**Contact** — page `/contact-us`, UI `components/sections/ContactSection.tsx`, `POST /api/forms/contact-us` → `lib/forms/contact.ts` → `handleEmailForm` → **Resend** (`lib/forms/email.ts`).

| Field | Rule |
| --- | --- |
| `name` | Required, trim, max 256 |
| `email` | Required email, max 254 |
| `company` | Optional, max 256 |
| `topic` | Required enum from `lib/forms/topics.ts`: `web-development`, `staff-augmentation`, `custom-development`, `mvp-development`, `qa-testing`, `cloud`, `digital-marketing-seo`, `other` |
| `message` | Required, 20–2000 characters |
| `consent` | Must be `true` (Privacy Policy checkbox) |
| `pageUrl` | Optional, max 2000; only http(s) is written into the email |

`?topic=` on `/contact-us` pre-selects a topic. Service pages rewrite the nav “Contact Us” link via `contactHrefForPath`. Email subject `[oliant.io] Contact: <topic> — <name>`. Reply-To is the submitter.

**Schedule a call** — page `/schedule-a-call`, UI `components/sections/ScheduleForm.tsx`, `POST /api/forms/schedule-a-call` → `lib/forms/schedule.ts` → **Resend**. No HubSpot Meetings embed.

| Field | Rule |
| --- | --- |
| `name` | Optional, max 256 |
| `email` | Required |
| `message` | Required, max 5000 (“How can I help you?”) |
| `topic` | Optional. One of `Web Development`, `QA & Testing`, `Digital Marketing`, `Staff Augmentation`, `Other`, or `""` |
| `pageUrl` | Same as contact |

No consent checkbox. Subject `[oliant.io] Schedule a Call — <name or email>`.

**Newsletter** — footer only, `POST /api/forms/newsletter` → `lib/forms/subscribe.ts` → **`lib/forms/newsletter.ts` Campaign Monitor**. Resend is not used.

| Field | Rule |
| --- | --- |
| `email` | Required |
| `terms` | Must be `true`. Label text is “Terms and Conditions” (`home.footer.terms`). It is not a link. |
| `pageUrl` | Accepted by the schema, not sent to Campaign Monitor |

Campaign Monitor: `POST https://api.createsend.com/api/v3.3/subscribers/{CAMPAIGN_MONITOR_LIST_ID}.json`, Basic auth `CAMPAIGN_MONITOR_API_KEY` as the username. Body: `EmailAddress`, empty `Name`, `Resubscribe: true`, `ConsentToTrack: "Yes"`. HTTP 2xx is success. HTTP 400 with `Code: 201` (“Already subscribed”) is also success.

**Resend** (`sendFormEmail`): `RESEND_API_KEY`, `FORM_FROM_EMAIL` (must contain `no-reply@`), `FORM_TO_EMAIL`. Text email only. Failure is logged and returned as 500. There is no HubSpot submit and no fallback chain, because HubSpot is not called.

**Env vars are not documented.** There is no `.env.example`. `README.md` is still the create-next-app text and mentions Geist. The variables the handlers read are `RESEND_API_KEY`, `FORM_FROM_EMAIL`, `FORM_TO_EMAIL`, `CAMPAIGN_MONITOR_API_KEY`, `CAMPAIGN_MONITOR_LIST_ID`.

---

## 8. Cookie consent and GA4

**No cookie consent banner.** Nothing in `components/` implements a consent UI, Consent Mode, or a cookie category. `content/pages/privacy-policy.mdx` describes cookies in prose only.

**GA4** — `components/analytics/Analytics.tsx`, mounted from `app/layout.tsx`.

- Measurement ID `G-TRJ5D6DPZ8` in `config/site.ts` (`site.analytics.gaId`).
- Loads only when `process.env.NEXT_PUBLIC_VERCEL_ENV === "production"`. `next.config.ts` copies `VERCEL_ENV` into that public env. Local `npm start` and Vercel preview do not load the tag.
- `next/script` `strategy="afterInteractive"`: `gtag/js?id=G-TRJ5D6DPZ8`, then an inline snippet that sets `window.gtag` and calls `gtag('config', 'G-TRJ5D6DPZ8')` immediately. No consent wait.
- Events (`lib/analytics.ts`): `generate_lead` with `form_name` (`Contact Us`, `Schedule a Call`, or `Newsletter`) on a successful form response; `careers_click` from `components/analytics/CareerClicks.tsx` when a `[data-track='careers-click']` element is clicked. No `lead_need` parameter.
- Ahrefs: `site.analytics.ahrefsKey` is `""`, so `analytics.ahrefs.com/analytics.js` is not injected. The slot is there if the key is set, production only, also `afterInteractive`.

---

## 9. Organization JSON-LD

**Defined in** `lib/seo.ts` `organizationJsonLd()`. **Emitted only on the homepage**, `app/(site)/page.tsx`, as `<script type="application/ld+json">`.

Current object:

```json
{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Oliant",
  "url": "https://www.oliant.io",
  "logo": "https://www.oliant.io/images/home/logo.png",
  "sameAs": [
    "https://www.facebook.com/profile.php?id=61563344463128",
    "https://www.instagram.com/oliantllc/",
    "https://www.linkedin.com/company/oliant",
    "https://x.com/OliantGlobal",
    "https://www.youtube.com/@Oliant-Orbit"
  ]
}
```

`name` is `site.name` (`"Oliant"`). There is no `legalName`. `sameAs` does not include `https://www.oliant.com`. `logo` is the colour isotype PNG, not a wordmark lockup.

Other JSON-LD: `breadcrumbJsonLd` (breadcrumbs) and `faqJsonLd` (`components/sections/FaqSection.tsx`). No site-wide Organization node outside the homepage.

---

## Risks and surprises

1. **Frozen titles until 2026-12-21.** Homepage `<title>` is exactly `Software Development and Team Augmentation in Europe and LATAM | OLIANT`. QA `<title>` is exactly `QA Services & Software Testing` (no ` | Oliant` suffix, because `seo.title` is passed as `absoluteTitle`). Prompt 1b must not touch these. Prompt 5 replaces the homepage title only on or after that date; prompt 6 keeps the QA title.
2. **Brand ink is stored under `--color-brand-6`, and `--color-ink` is a different colour (`#201e28`).** A naive “use `ink`” restyle will not produce `#142314`.
3. **`#87bd1f` and `#00b6ff` are in the theme and on screen** (menu labels, button gradient, card borders). They are not brand colours. The manual’s blue/purple/red/orange graphic colourways are not allowed on oliant.io.
4. **Green text on white is widespread** (prose links, article meta, light-footer hover, form focus accents). Prompt 1b’s contrast bar will fail until those are ink-with-green-underline. Primary buttons are a gradient, not flat green-600.
5. **Raleway is the display font**, with a white outline treatment. Montserrat Alternates is absent. Prompt 1b has to remove Raleway and load Alternates 300 and 900. Heroes that use `.text-outline` will change.
6. **The header lockup is not the spiral.** `Logo.tsx` / `logo.svg` use a plain circle. The spiral imagotype exists only as `footer-logo.svg` (desaturated, no tagline). There is no colour horizontal lockup and no tagline lockup. Prompt 1b says to use existing SVGs only and not redraw. The horizontal file that exists is the plain-ring one.
7. **`wordmark.svg` is the colour isotype**, used as a background behind “Why work with us”. `logo.png` is the same spiral on a black field and is what Google would fetch as the Organization logo.
8. **Nav and footer are separate lists.** Changing `config/navigation.ts` does not change the footer. Footer “Products Partnership” points at `/schedule-a-call`. Staff augmentation is in the header, the homepage grid, both form topic lists, contact-topic routing, and article links. It is not in the footer.
9. **Odoo has no URL.** The nav label is not a link, so prompt 2’s “301 every Odoo URL” has nothing to redirect unless an old URL shows up outside this repo. Nothing in `config/redirects.ts` targets staff augmentation or Odoo. The only 301s are `/all-articles` → `/blog` and `/oliant-form-usa` → `/contact-us`, and the proxy **strips query strings**.
10. **`/services/development` does not exist.** Technology pages live at `/services/development/<slug>`. The parent document is a grouping node with `path: null`. Breadcrumbs show “Development” as plain text.
11. **No case-study URL.** The only case is `gmail-thread-tracking`, inlined on the GCP and AWS pages. Prompt 4’s “rewrite the Gmail case” edits that project and those two service pages, not a new route, unless a route is added.
12. **Homepage copy is `content/home.ts`, not MDX**, and it is outside the Zod schemas. It still says “Unlock Your Potential” and lists staff augmentation. The build’s placeholder check does not cover this file.
13. **Non-production is not noindexed.** `app/robots.ts` allows all crawlers on every environment. GA4 is correctly production-only; indexing is not. Stage 2 says non-production deployments stay noindexed.
14. **No cookie banner.** Prompt 3 can load the HubSpot script on production the same way as GA4 (afterInteractive, production only). There is no consent decision to wait for. GA4 has no Consent Mode.
15. **Forms are email and Campaign Monitor, not HubSpot.** Contact and schedule go straight to Resend; newsletter goes straight to Campaign Monitor and never to Resend. Prompt 3’s “Resend as fallback” has to wrap the current Resend path; the newsletter path has to be removed from the request flow but kept documented for the subscriber export. `ConsentToTrack: "Yes"` is sent for every newsletter signup.
16. **Form env vars are undocumented** and there is no `.env.example`. README still describes Geist.
17. **Rate limit is per server instance** and honeypot hits look like success. Schedule has no privacy checkbox. Newsletter “Terms and Conditions” is a checkbox label, not a page link (there is no terms page; privacy is `/privacy-policy`).
18. **`generate_lead` has `form_name` only.** Prompt 3 adds `lead_need`. Contact topics still include staff augmentation and digital marketing; those enums are what a later `lead_need` list would replace.
19. **Footer shows a BBB Accredited Business badge** (`/images/home/badge.avif`). Stage 2 forbids a Google partner badge; this is a different badge, and the partner sentence already lives on the GCP page.
20. **Light footer on every service page** means the imagotype and footer links sit on white, with green hover text. A brand pass that only styles the dark footer will miss the QA page, contact, and the blog.
