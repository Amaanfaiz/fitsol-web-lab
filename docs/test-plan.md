# Test plan

Automated: `npm test` (Vitest + React Testing Library, jsdom).

| ID | Requirement | Preconditions | Steps | Expected | Actual | Pass/Fail | Evidence | Defect |
|----|-------------|---------------|-------|----------|--------|-----------|----------|--------|
| TL-01 | Valid task is accepted and trimmed | none | `validateNewTask` with padded title | trimmed value | as expected | Pass | `src/lib/tasks.test.ts` | |
| TL-02 | Empty title rejected with message | none | submit blank | “Enter a task name.” + `aria-invalid` | as expected | Pass | unit + component test | |
| TL-03 | Title over 120 chars rejected | none | validate 121 chars | rejected | as expected | Pass | unit test | |
| TL-04 | Add, persist, complete | empty storage | type, Add, tick | saved to localStorage, checkbox checked | as expected | Pass | `TaskApp.test.tsx` | |
| TL-05 | Delete task | 3 sample tasks | click delete | 2 tasks remain | as expected | Pass | component test | |
| TL-06 | Filter and search | mixed list | filter/search | correct subset | as expected | Pass | unit test | |
| TL-07 | Corrupt storage handled | `{broken` stored | load page | error card, recovery works | as expected | Pass | component test | |
| TL-08 | Persist across refresh | browser | add samples, tick one, reload | state kept | as expected | Pass | manual, 8 Dec | |
| TL-09 | Responsive 375/768/1440 | browser | resize | no overflow or clipping | as expected | Pass | manual screenshots, 8 Dec | |
| TL-10 | Screen reader pass | NVDA/Narrator | add, complete, delete | announced correctly | not run | Skipped | needs manual check by trainee | |

Never mark a test passed without running it. Record skipped tests and why.
