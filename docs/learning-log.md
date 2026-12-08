# Learning log

## Tue 8 Dec 2026
- Set up the web lab: Next.js + TypeScript + Tailwind + ESLint; lint, typecheck and build pass.
- Concepts to explain without AI: _fill in_
- What failed and how I diagnosed it: _fill in_
- Built the task-list lab: pure logic in `src/lib/tasks.ts`, UI in `TaskApp.tsx`, 18 tests.
- Problem hit: ESLint `react-hooks/set-state-in-effect` flagged saving in an effect. Fix: save
  inside the event handler (`update()`), which is what the React docs recommend.
- Problem hit: `@testing-library/jest-dom` latest needs Vitest 5, which needs Node 24.15+ (we have
  24.13). Fix: Vitest 4 + jsdom 27, without jest-dom.
- Five examples to explain without AI: (1) why `useEffect` is needed to read localStorage,
  (2) how `useReducer` models loading/error/ready, (3) why task functions return new arrays,
  (4) how Zod `safeParse` protects against corrupt saved data, (5) how `aria-describedby` links an
  error to its input.
- Codex review found 7 issues (0 critical). I had checked text contrast but missed the input
  borders: non-text UI needs 3:1 (WCAG 1.4.11). Fixed all 7, each with a regression test, and
  confirmed the new tests fail on the old code.
- Concepts learned: `storage` events between tabs, `flushSync` for focusing elements right after
  a state change, secure-context-only browser APIs (`crypto.randomUUID`).
- First CI run failed at typecheck: `LayoutProps` not found. It is generated into `.next/` by
  Next.js, so it existed locally but not on a clean CI checkout. Fix: `next typegen && tsc --noEmit`
  (from the Next.js CLI docs). Lesson: reproduce CI on a clean clone, not in a working folder.
