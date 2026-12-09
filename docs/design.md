# Design

Tokens live in `src/app/globals.css` (`@theme`) and are used as Tailwind classes
(`bg-brand-600`, `text-ink-muted`, `rounded-md`, …). Figma file: _link to add once the six screens
are drawn_ (Figma is outside the code repo).

## Typography
Geist Sans (body and UI), Geist Mono (code). Scale: 12 / 14 / 16 (base) / 18 / 24 / 30 px,
using Tailwind `text-xs … text-3xl`. Body line height 1.5.

## Colour tokens
| Token | Hex | Use | Contrast |
|-------|-----|-----|----------|
| brand-600 | #0b7f6f | primary buttons, links, selected filter | 4.9:1 with white |
| brand-700 | #0a665a | hover | 6.5:1 on brand-50 |
| ink | #16191f | body text | 17.6:1 on white |
| ink-muted | #5a6270 | secondary text | 6.2:1 on white, 5.7:1 on canvas |
| canvas / surface | #f6f7f9 / #ffffff | page / cards | n/a |
| border | #dde1e7 | dividers only | decorative (1.3:1) |
| border-strong | #767f8e | input, select, search and filter outlines | 4.0:1 on white, 3.8:1 on canvas (needs 3:1) |
| danger-600 on danger-50 | #c62828 | errors, delete, high priority | 5.6:1 on white |
| warning-700 on warning-50 | #8a5300 | save warnings, medium priority | 5.9:1 |
| success-700 on success-50 | #1d6b34 | low priority, success | 6.1:1 |

Every text pairing meets WCAG 2.2 AA (4.5:1), and form-control outlines meet the 3:1 non-text
minimum. `src/app/tokens.test.ts` enforces both, so a colour change that breaks them fails the tests.

## Spacing and shape
4/8-point spacing via Tailwind (`p-1`=4px, `p-2`=8px, `p-4`=16px …). Radius: sm 6px (inputs,
buttons), md 10px, lg 16px (cards). Touch targets at least 36px; primary controls 44px.

## Components (task-list lab)
Card, text input with label and inline error, select, primary / secondary / ghost buttons,
segmented filter (`aria-pressed`), priority badge, icon button with accessible name.

## States
| State | How it appears |
|-------|----------------|
| Loading | three pulsing skeleton rows (`role="status"`) |
| Empty | dashed card, explanation, “Add sample tasks” |
| No matches | “No tasks match this filter.” |
| Validation error | red border, `aria-invalid`, message linked by `aria-describedby` |
| Load error | alert card with “Start a fresh list” recovery |
| Save error | warning banner when the browser refuses storage |
| Success | screen-reader announcement (“Added …”) via `aria-live` |

## Components (booking dashboard)
App header with `aria-current` on the active link and a mobile menu (`aria-expanded`), page
header, stat cards in a `<dl>`, service cards, status badge (text + colour, never colour alone),
booking cards on mobile that become a table from 768px, booking form with time-slot select,
confirmation panel.

| Booking state | How it appears |
|---------------|----------------|
| Loading | `loading` skeletons inside `<Suspense>` while server data streams in |
| Empty | dashed card with a next action ("Create a booking", "Clear filters") |
| Error | `error.tsx` alert card with "Try again" (calls `retry`) and the error digest |
| Not found | `not-found.tsx` with a link back to the dashboard |
| Slots loading / failed | "Loading times…" disabled select; hint with "Try again" |
| Slot taken (409) | time cleared, message on the time field, slots refreshed |
| Validation error | per-field messages, focus moved to the first invalid field |
| Success | confirmation panel; its heading receives focus |

## Three design choices
1. **Teal brand colour, darkened to 600** so white button text passes AA, rather than the brighter
   500 which fails.
2. **Form stacks vertically under 640px** so the input and Add button are full-width thumb targets.
3. **Filters as a segmented control with `aria-pressed`**, so the active filter is clear visually
   and to screen readers.

## Responsive checks (8 Dec)
Checked at 375, 768 and 1440 px in the browser: no horizontal overflow (scrollWidth = 375 at
mobile), text wraps in long task names, no clipped controls.

## Responsive checks (8 Dec, booking dashboard)
Checked `/`, `/services`, `/bookings`, `/bookings/new` and `/tasks` at 375, 768 and 1440 px:
scrollWidth equals the viewport width on every page. Under 768px the nav collapses into a menu
that closes after navigating; bookings show as cards under 768px and a table from 768px.
Screenshots (9 Dec, production build): [`docs/screenshots/`](screenshots/README.md).
