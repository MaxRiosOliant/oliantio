This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

## Visual check

`/brand-check` renders on local dev and preview deployments. A production build (`VERCEL_ENV=production`) returns 404, and the route is `noindex` and left out of the sitemap.

Install the screenshot browsers once on your machine (they are not installed in CI):

```bash
npx playwright install chromium webkit
```

Then run the screenshot and contrast audit. `BASE_URL` is required. Set `VERCEL_BYPASS` when the preview is behind Vercel Deployment Protection; the script sends `x-vercel-protection-bypass` and `x-vercel-set-bypass-cookie`.

```bash
BASE_URL=http://localhost:3000 npm run visual:check
```

```powershell
$env:BASE_URL = "http://localhost:3000"
npm run visual:check
```

Output is written to `visual-checks/` (git-ignored): full-page PNGs, `contact-sheet.html`, and `axe-summary.md`. Edit the page list at the top of `scripts/visual-check.mjs`.

Fonts load through `next/font`: Montserrat (400, 500, 600, 700, 900) and Montserrat Alternates (300, 900).

Regenerate the favicon, Apple touch icon, and default Open Graph image from `public/brand/` with `npm run brand:images`.

## Environment

Copy `.env.example` to `.env.local`. Leave values empty in the example. The GA4 measurement id `G-TRJ5D6DPZ8` lives in `config/site.ts`, not in an environment variable.

Form submits go to HubSpot's unauthenticated Forms API. `HUBSPOT_REGION=na2` sends them to `api-na2.hsforms.com`. If `HUBSPOT_PORTAL_ID` is unset, submits use portal `246357902`. The contact form id is `HUBSPOT_FORM_CONTACT`; schedule and newsletter use `HUBSPOT_FORM_SCHEDULE` and `HUBSPOT_FORM_NEWSLETTER`. The Oliant.AI early-access form uses `HUBSPOT_FORM_OLIANT_AI`. Newsletter signups send communication consent for `HUBSPOT_NEWSLETTER_SUBSCRIPTION_ID`, and early-access signups send it for `HUBSPOT_OLIANT_AI_SUBSCRIPTION_ID`. A missing form id or subscription id is logged and the lead is emailed. Resend receives the same payload only when HubSpot fails, on preview and on production, so `RESEND_API_KEY`, `FORM_FROM_EMAIL`, and `FORM_TO_EMAIL` must be set for both. Campaign Monitor is not called; `lib/forms/newsletter.ts` documents the subscriber export.

`NEXT_PUBLIC_HUBSPOT_MEETINGS_URL` is the Schedule a call link. The HubSpot tracking snippet and GA4 load on production only, and GA4 waits for analytics consent from HubSpot's cookie banner.

Contact, schedule, and Oliant.AI early-access submissions are classified before HubSpot when `TRIAGE_ENABLED=true`. `false` or an empty value sends every submission on as a lead. A timeout, error, or confidence below `TRIAGE_MIN_CONFIDENCE` (default 0.8) is also a lead. Vendor pitches and job applications get a plain-text reply and are not sent to HubSpot. Spam is stored and nothing is sent. The browser gets the same success response either way. `generate_lead` fires only when the response includes `"t": 1`.

Rows are stored in Neon (`DATABASE_URL`) with `@neondatabase/serverless`. The build does not migrate. After a database is created, and whenever a new file is added under `db/migrations`, run `npm run db:migrate` with that database's `DATABASE_URL`. Production and Preview must use different databases (a Neon branch, or a second database, for Preview and Development) so a test submission never lands next to a real one. In Vercel, scope the production connection string to Production only, and scope the other connection string to Preview and Development. Set the same split for any local `.env.local`: it should point at the non-production database.

A filled honeypot is stored with category `honeypot`. It is not sent to HubSpot, it is not classified, and it does not send its own email. Each day at 13:15 UTC, `/api/cron/form-honeypot-digest` emails `FORM_TO_EMAIL` one digest of the honeypot rows from before the current day in America/Chicago, and only when there is at least one. The digest lists the time, form, name, and email, so a person caught by the hidden field is still visible the next day.

After the honeypot, a submission is checked against `form_blocklist`. `email` matches the whole address, `domain` matches the host after `@`, and `pattern` is a case-insensitive regular expression on the whole address. A match is stored with category `blocked`, returns the usual success response, and does not send email, run triage, or call HubSpot. The same hold applies to a Gmail address whose local part has 4 or more dots, and to a name that is one word of 15 or more letters in random mixed case. Add a row with `npm run blocklist:add -- <value> [email|domain|pattern]`. The migration seeds `v.an.ess.a.drj.ij.n.i.zhs.t.ephe.n.s@gmail.com`.

`npm run db:delete-contact -- person@example.com` deletes that address from the database in `DATABASE_URL`. A daily cron (`/api/cron/form-retention`) deletes spam, honeypot, and blocked rows older than `TRIAGE_RETENTION_SPAM_DAYS` (default 90) and every other row older than `TRIAGE_RETENTION_DAYS` (default 730). The honeypot digest and the retention route both require `Authorization: Bearer $CRON_SECRET`.

`npm run triage:eval` runs `tests/triage.fixtures.json` against the live model and prints expected against actual. It is manual. It is not part of `npm test` or CI.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.
