# Brand application decisions — oliant.io

The brand manual says what the brand is. This log says how it is applied on screens, and why.
Cursor adds entries with status `proposed`; only Oliant sets `approved` or `rejected`.
`proposed` tokens may appear on previews, never in production.

| ID | Decision | Why | Seen on (device / page) | Contrast | Screenshot | Status |
| --- | --- | --- | --- | --- | --- | --- |
| A1 | Text and links on white/mist use Ink (#142314); links carry a green-600 underline | Brand greens on white are 2.0–2.95:1, below AA | All | Ink on white ≈ 16:1 | /brand-check | approved (default in rules) |
| A2 | Primary button = green-600 background, Ink text | White on green-600 is 2.95:1 | All | 5.57:1 | /brand-check | approved (default in rules) |
| A3 | Montserrat Alternates 300 only at 14px or larger | Thin strokes break up on Windows and low-DPI screens | Windows laptop | n/a | | proposed |

## How to add an entry
1. Describe the problem as seen (device, browser, page, light or dark section).
2. Propose the smallest application-token change that fixes it (name the token, old → new value).
3. Show the contrast ratio and a before/after screenshot from `npm run visual:check` or a phone photo.
4. Set status `proposed` and list the entry in the PR description.
