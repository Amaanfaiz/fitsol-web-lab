# Screenshots

Evidence for the responsive checks (test plan TL-09 and BD-13). Full-page captures from a
production build (`next start`), seed data, at exact viewport widths.

## 9 Dec 2026: booking dashboard

| Page | 375 px (phone) | 768 px (tablet) | 1440 px (desktop) |
|------|----------------|-----------------|-------------------|
| Dashboard (`/`) | [375](2026-12-09/dashboard-375.png) | [768](2026-12-09/dashboard-768.png) | [1440](2026-12-09/dashboard-1440.png) |
| Services (`/services`) | [375](2026-12-09/services-375.png) | [768](2026-12-09/services-768.png) | [1440](2026-12-09/services-1440.png) |
| Bookings (`/bookings`) | [375](2026-12-09/bookings-375.png) | [768](2026-12-09/bookings-768.png) | [1440](2026-12-09/bookings-1440.png) |
| New booking (`/bookings/new`) | [375](2026-12-09/new-booking-375.png) | [768](2026-12-09/new-booking-768.png) | [1440](2026-12-09/new-booking-1440.png) |
| Task list (`/tasks`) | [375](2026-12-09/tasks-375.png) | [768](2026-12-09/tasks-768.png) | [1440](2026-12-09/tasks-1440.png) |

Every capture: `scrollWidth` equals the viewport width (no horizontal overflow), and no loading
skeletons are left on screen.

What to look for:
- **375:** the nav collapses into the menu button; booking rows are cards; the form is one column.
- **768:** the full nav shows; bookings become a table; form fields sit in pairs.
- **1440:** content is capped at a readable width; services show in three columns.

## How to retake them
See the header of [`scripts/screenshots.mjs`](../../scripts/screenshots.mjs). It uses Edge's
DevTools protocol, with no extra packages. Plain `msedge --headless --screenshot` can't make a
window narrower than about 500 px on Windows, so its 375 px shots come out cropped.
