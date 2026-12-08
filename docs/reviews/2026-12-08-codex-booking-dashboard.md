# Codex review: booking dashboard (feat/booking-dashboard)

Date: 8 Dec 2026 (Wednesday's pack task, built early). Reviewer: Codex CLI 0.174.0,
`codex exec -s read-only` on `git diff master...feat/booking-dashboard` (package-lock excluded).
Codex could read the repo but not edit it.

## Findings (verbatim)

1. **Medium** [src/server/booking-store.ts:114](src/server/booking-store.ts#L114) — The server accepts appointments 
whose start time has already passed. At 15:30 London time, today’s 09:00 slot can still appear in the form and a 
booking for it can return `201`. The slots endpoint also advertises times on past dates and dates beyond the 60-day 
window that POST rejects. Use a shared server-side eligibility check for slot lookup and creation, based on the 
current London date and time. Add clock-controlled tests for both endpoints.

2. **Medium** [src/components/booking/BookingForm.tsx:121](src/components/booking/BookingForm.tsx#L121) — A slot 
conflict leaves keyboard and screen-reader users without a reliable error announcement. On `409`, the form disables 
the Time select while it refreshes availability, then immediately tries to focus that disabled control. The live 
region announces loading and availability, while the conflict message sits outside it. Announce the conflict in a live 
error region and move focus to an enabled recovery target. The existing `409` test checks the text and cleared value 
but misses focus during the refresh. WCAG 2.2 SC 4.1.3.

3. **Medium** [src/components/booking/BookingForm.tsx:41](src/components/booking/BookingForm.tsx#L41) — The URL’s 
service selection is used only when the form mounts. If a same-route navigation changes `?service=` while React 
preserves the form, the select retains the previous service and the user can book it. Key the form by the validated 
service parameter or explicitly handle parameter changes and clear the dependent time selection. Test a parameter 
change after the initial render.

4. **Medium** [src/app/api/bookings/route.ts:15](src/app/api/bookings/route.ts#L15) — The handler reads and parses the 
entire request body before applying field limits. An oversized JSON body can consume memory and parsing time even when 
its fields are eventually rejected or stripped. Enforce a small byte limit while reading the body and return `413` 
when it is exceeded. Apply a maximum length to the email field before storing it.

5. **Low** [src/components/shell/AppHeader.tsx:27](src/components/shell/AppHeader.tsx#L27) — The mobile menu only 
closes when the pathname changes. At mobile width, open the menu on `/services` and activate **Services** again. The 
menu remains open. Close it when a mobile navigation link is activated and extend the existing test to cover the 
current-page link.

**Verdict — Request changes before merging.**

## Triage

| # | Severity | Decision | Fix | Tests |
|---|----------|----------|-----|-------|
| 1 | Medium | Accepted | `businessNow`, `isBookableDate`, `isFutureSlot` shared by slots and create; schema rejects past times today | BD-15 |
| 2 | Medium | Accepted | conflict shown in `role="alert"`; focus moves after the refresh to Time, or Date if no times left | BD-16 |
| 3 | Medium | Accepted | form follows a changed `initialServiceId`, clears the time, keeps customer details | BD-17 |
| 4 | Medium | Accepted | body read with an 8 KB limit (413); email max 254 | BD-18 |
| 5 | Low | Accepted | mobile links close the menu on click | BD-19 |

All new tests were run against the pre-fix code and failed there.
