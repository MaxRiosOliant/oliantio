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
| A8 | `--color-link-on-light` #142314 | Named token for A1. Link text on white and mist is ink; the underline is green-600 | /brand-check, light pages | 16.40:1 on white, 12.71:1 on mist | /brand-check | proposed |
| A9 | `--color-focus` #142314, 2px outline, 2px offset | Keyboard focus on white and mist for buttons, links, fields, and nav | /brand-check | 16.40:1 against white (UI threshold 3:1) | /brand-check | proposed |
| A10 | `--color-focus-on-dark` #9fc418 (green-200), 2px outline, 2px offset | Keyboard focus on ink. Green-200 is the lightest brand green and the one that clears the focus ring | /brand-check, ink header | 8.11:1 on ink | /brand-check | proposed |
| A11 | `--color-border` #808680 | Card borders, dividers, and the light-header rule. Not used for text. Replaces the green-to-#00b6ff gradient border | Service cards, reason cards, light header | 3.72:1 on white, 4.41:1 on ink, 2.89:1 on mist | /brand-check | proposed |
| A12 | `--color-button-hover` #5ab12d | Primary button hover fill. Same hex as green-500, which the brand table already assigns to hover | /brand-check | Ink text 6.06:1 | /brand-check | proposed |
| A13 | `--color-button-pressed` #3f9c30 | Primary button pressed fill. Same hue as green-600 (111°); lightness 40% instead of 43.7% so ink text still clears AA | /brand-check | Ink text 4.69:1 | /brand-check | proposed |
| A14 | `--color-text-muted` #4f574f | Meta lines, captions, hints, and optional-field notes on white and mist. On ink, use green-200 instead | Article dates, breadcrumbs, form hints | 7.48:1 on white, 5.80:1 on mist, 2.19:1 on ink | /brand-check | proposed |
| A15 | `--color-error` #9f1239 | Form errors on white and mist. Kept from the existing form UI; it is not a brand green | Contact, schedule, newsletter | 8.02:1 on white, 6.21:1 on mist | /brand-check | proposed |
| A16 | `--color-error-on-dark` #ffb4b4 | Form errors on ink | /brand-check ink column | 9.72:1 on ink | /brand-check | proposed |
| A17 | On-ink secondary button: white text and border; hover fills white with ink text; pressed fills mist with ink text | A light outline disappears into an ink bar. No new hex | Header on ink, /brand-check | White on ink 16.40:1; ink on white 16.40:1; ink on mist 12.71:1 | /brand-check | proposed |
| A18 | On-ink field: white text and label, green-300 underline, green-200 placeholder | The newsletter sits on the mist card, so it uses the light field. The ink variant is for fields drawn on ink | /brand-check | White 16.40:1; green-300 7.39:1; green-200 8.11:1 | /brand-check | proposed |
| A19 | Hero, insights, closing bands, and the dark footer are solid ink. The brand gradient is a 4px accent, never a text background | Text was sitting on green that is lighter than the first third of ink to green-600 | Homepage hero, footer, insights | n/a | /brand-check | proposed |
| A20 | Headings that carry words are solid. Hero H1s, the insights title, and the contact title use Montserrat Alternates 900 with a solid fill. Other H2s and H3s use Montserrat 700 | Outline lettering disappeared on some screens and sat on the old gradient | Homepage, contact, insights | Ink or white on the section colour, both above 12:1 | /brand-check | proposed |
| A21 | The header is a solid bar: ink on dark heroes, white with a 1px #808680 border on light pages. No translucent overlay | The scrolled bar was #201e28 at 90% and let content show through | All pages | n/a | Header | proposed |
| A22 | Montserrat 500 stays loaded | Form labels and a few UI lines already use it. Added to the allowed weights in the brand rules | Forms | n/a | /brand-check | proposed |

## How to add an entry
1. Describe the problem as seen (device, browser, page, light or dark section).
2. Propose the smallest application-token change that fixes it (name the token, old → new value).
3. Show the contrast ratio and a before/after screenshot from `npm run visual:check` or a phone photo.
4. Set status `proposed` and list the entry in the PR description.
