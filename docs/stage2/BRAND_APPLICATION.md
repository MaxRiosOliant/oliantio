# Brand application decisions — oliant.io

The brand manual says what the brand is. This log says how it is applied on screens, and why.
Cursor adds entries with status `proposed`; only Oliant sets `approved` or `rejected`.
`proposed` tokens may appear on previews, never in production.

| ID | Decision | Why | Seen on (device / page) | Contrast | Screenshot | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | Text and links on white/mist use Ink (#142314); links carry a green-600 underline | Brand greens on white are 2.0–2.95:1, below AA | All | Ink on white ≈ 16:1 | /brand-check | approved (default in rules) |
| A2 | Primary button = green-600 background, Ink text | White on green-600 is 2.95:1 | All | 5.57:1 | /brand-check | approved (default in rules) |
| A3 | Montserrat Alternates 300 only at 14px or larger | Thin strokes break up on Windows and low-DPI screens | Windows laptop | n/a | | proposed |
| A4 | Header uses the horizontal lockup from the original files with the retired tagline removed and the wordmark re-centred on the ring | Tagline retired (Oliant, 2026-12-04) | Rendered at 28px and 40px | n/a | public/brand/oliant-horizontal.svg | proposed |
| A5 | Only the "Reduction" artwork is used at every size | Many-ring originals blur on screens | All | n/a | public/brand/README.md | approved (Oliant, 2026-12-04) |
| A6 | Interim favicon: white isotype on an ink square | Colour line art is nearly invisible at 16–32px; white on ink is the most legible option until a favicon-specific design exists | Browser tab, 16 and 32px | n/a | logo review sheet | proposed |
| A7 | Tagline "CONNECT DATA WITH DECISIONS" retired everywhere | Old phrase no longer used | All | n/a | | approved (Oliant, 2026-12-04) |

## How to add an entry
1. Describe the problem as seen (device, browser, page, light or dark section).
2. Propose the smallest application-token change that fixes it (name the token, old → new value).
3. Show the contrast ratio and a before/after screenshot from `npm run visual:check` or a phone photo.
4. Set status `proposed` and list the entry in the PR description.
