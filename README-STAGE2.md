# Oliant.io Stage 2 — Cursor pack

Copy these files into the root of the oliant.io repository (keep the folders):

- `.cursor/rules/oliant-brand.mdc` — brand rules from the Oliant Brand Identity Guide 2022 (always applied)
- `.cursor/rules/oliant-io-stage2.mdc` — positioning, claims, URL/SEO, HubSpot and workflow rules (always applied)
- `docs/stage2/BUILD_PROMPTS.md` — eight prompts (0, 1a, 1b, 2–6), one branch/PR each, in order
- `docs/stage2/VISUAL_QA.md` — how to check previews: /brand-check page, screenshot + contrast script, real-device list
- `docs/stage2/BRAND_APPLICATION.md` — log of screen-level brand adjustments (proposed → approved by Oliant)
- `public/brand/` — logo SVGs extracted from the brand manual (see its README)
- `docs/stage2/COPY.md` — the only source of page copy; resolve every "(confirm)" before PR 4

Commit them on a small branch (`stage2/cursor-pack`) and merge first, so every later branch has the rules.

Order: 0 audit → 1a visual-check tools → 1b brand → 2 nav/redirects → 3 HubSpot → 4 new pages → 5 homepage (on/after 2026-12-21) → 6 QA reframe (on/after 2026-12-21).
Do not commit the brand manual PDF (251 MB) to the repo.
