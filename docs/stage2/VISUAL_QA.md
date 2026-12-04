# Visual QA — how to check a preview

Three tools, from quickest to most real. Use all three on PRs 1b and 5 (brand foundation, homepage); tools 1 and 2 on every other UI PR.

## 1. `/brand-check` page (preview only)
A page that exists only on previews and local dev (returns 404 in production, `noindex`). It shows, on white, mist and ink backgrounds side by side:
- every brand and application colour token, with its hex and its live contrast ratio against each background (pass/fail AA);
- the type scale (H1–H3, body, eyebrow, small) in every font and weight in use;
- buttons (primary, secondary, on-dark) in default, hover, focus and disabled states;
- links, TextCard, Section, CTA band, form fields with error state;
- every logo lockup on white and on ink;
- a "graphic element" sample.
Open it on your phone and laptop: it is the fastest way to judge contrast and rendering on a real screen.

## 2. `npm run visual:check` (automated screenshots + contrast audit)
Playwright script that loads a list of pages on a preview URL at five viewports and saves full-page screenshots plus an axe-core accessibility report.

```
BASE_URL=https://<preview>.vercel.app \
VERCEL_BYPASS=<Protection Bypass for Automation secret, if previews are protected> \
npm run visual:check
```

- Viewports: 375×667 (small phone), 393×852 (modern phone), 820×1180 (tablet), 1366×768 (common Windows laptop), 1920×1080 (desktop).
- Pages: /, /brand-check, /contact-us, one solution page, one technology page, one blog post (edit the list in the script).
- Output: `visual-checks/<date>-<branch>/` with PNGs, `contact-sheet.html` (all screenshots in a grid, one row per page) and `axe-summary.md` (violations grouped by rule, colour-contrast first).
- `visual-checks/` is git-ignored; attach the contact sheet and summary to the PR.

## 3. Real devices
Emulators don't show colour and font rendering faithfully.

Brand foundation (PR 1b): the real-device pass happens after merge, on production. Fixes go in a follow-up PR `stage2/brand-device-fixes` as application-token changes.
Homepage (PR 5): still on the preview, before that PR merges.

Check:
- [ ] an iPhone (Safari), at full and at low brightness
- [ ] an Android phone (Chrome)
- [ ] a Windows laptop (Chrome or Edge), at 100% and 125% display scaling: thin weights and small text
- [ ] a Mac (Safari)
- [ ] one phone outdoors or by a window: greens on Ink and Mist backgrounds wash out first

## What to look for
- Text you have to squint at, especially small text on Mist or green.
- Green that looks yellow or muddy on one screen (the lighter greens #8abe1f/#9fc418 vary most).
- Headings in Montserrat Alternates 900 wrapping badly on small phones.
- Logo too small or crowded in the mobile header.
- Buttons and links you can't tell apart from plain text.
- Focus ring visible when tabbing with a keyboard.

Anything that needs a fix → an entry in `BRAND_APPLICATION.md`.
