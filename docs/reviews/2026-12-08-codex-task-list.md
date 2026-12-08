# Review: feat/task-list (Codex, 8 Dec 2026)

- **Reviewer:** Codex CLI 0.174.0 (`codex exec -s read-only`), given the diff `master...feat/task-list`
  (excluding package-lock.json). The reviewer did not modify files.
- **Note:** `codex review --base master` could not run `git diff` under the read-only sandbox on
  Windows, so the diff was supplied in the prompt instead.
- **Codex verdict:** request changes.

## Triage (trainee verifies each finding before fixing)

| # | Codex severity | Finding | Verified? | Agreed severity | Action |
|---|---|---|---|---|---|
| 1 | High | Two open tabs overwrite each other's changes | Yes, by reading the code: each tab saves its own full list | Medium (single-user lab, localStorage) | Sync tabs with the `storage` event and re-read before writing; IndexedDB is out of scope |
| 2 | Medium | `crypto.randomUUID()` unavailable on plain-HTTP LAN URLs | Yes, it is secure-context only (localhost is fine) | Low | Fallback ID generator |
| 3 | Medium | Duplicate IDs in stored data pass validation | Yes, the schema has no uniqueness check | Low (needs tampered storage) | Reject duplicates in `parseStoredTasks` |
| 4 | Medium | Input border 1.31:1 and placeholder 3.91:1 fail WCAG | Yes, recalculated: 1.31:1 (needs 3:1) and 3.91:1 (needs 4.5:1) | Medium | Darker control-border token; full-opacity placeholder |
| 5 | Medium | Empty submit leaves focus on the button, error not announced | Yes | Medium | Focus the title input on error |
| 6 | Medium | Focus lost when a row disappears (filter, delete, clear) | Yes | Medium | Move focus to the next row, or a stable control |
| 7 | Low | Failed storage reset is not reported | Yes | Low | Show a warning |

## Resolution (8 Dec 2026)

All 7 findings fixed on `feat/task-list`. Each has a regression test. All 12 new tests failed
against the pre-fix code and pass after the fix.

| # | Fix | Regression test |
|---|---|---|
| 1 | `update()` re-reads the latest saved list before applying a change; a `storage` listener shows other tabs' changes | `TaskApp.test.tsx`: "keeps a task added in another tab…", "shows changes from another tab…"; manual two-tab check in browser |
| 2 | New `border-strong` token #767f8e (4.0:1 on white, 3.8:1 on canvas) on inputs, select, search and filter; placeholder at full `ink-muted` (6.2:1) | `src/app/tokens.test.ts` checks every text and border token pair |
| 3 | Empty submit renders the error, then focuses the title field (error linked by `aria-describedby`) | "moves focus to the title field and describes the error…" |
| 4 | `focusNear()` moves focus to the row now in the same position, else the last row, else the title field | three focus tests: Active-filter toggle, delete, clear completed |
| 5 | `newId()` falls back to `crypto.getRandomValues` when `randomUUID` is missing | unit test plus component test with `randomUUID` removed |
| 6 | Stored-list schema rejects duplicate IDs, which shows the existing load-error state | "rejects stored data with duplicate task IDs" |
| 7 | A failed reset shows "This fresh list is temporary and won't be saved." | "warns when broken saved data cannot be cleared" |

## Recheck (Codex, 8 Dec 2026)

Codex rechecked the fix commit `4274c19` (read-only, diff plus full component supplied). It marked
5 findings resolved and 2 partly resolved (#1 and #4), and raised 3 new cross-tab issues.

| Item | Decision | Fix / test |
|---|---|---|
| New: an old storage event can roll back the list | Fixed | Sync reads the current storage value, not `event.newValue`. Test: "ignores a queued event carrying an older snapshot" |
| New: sync after a failed save drops unsaved edits | Fixed | Sync is skipped while this tab has unsaved edits; the warning stays. Test: "keeps unsaved edits…" |
| New: "Clear completed (1)" can delete more than one | Fixed | Clears only the IDs the button counted and announces the real count. Test: "clears only the completed tasks the button counted" |
| #4 partial: sync can remove the focused row | Fixed | Focus moves to the nearest row after a sync. Test: "moves focus when another tab removes the focused row" |
| #1 partial: two tabs writing at the same instant | **Accepted limitation** | localStorage has no locking or transactions. A full fix needs IndexedDB transactions or the Web Locks API, which is out of scope for a single-user training lab. It must be addressed when this pattern is reused with a real backend (the database will own concurrency there). |

All 4 new tests failed on `4274c19` and pass after the fix. Suite: 41 tests.

## Raw Codex recheck output

| # | Status | Reason |
|---|---|---|
| 1 | Partially resolved | Re-reading storage preserves changes already saved by another tab, but simultaneous 
read–modify–write operations can still overwrite each other. |
| 2 | Resolved | The input borders now use `border-strong`, and both placeholders use full-strength `ink-muted`, 
meeting the respective 3:1 and 4.5:1 thresholds on the supplied backgrounds. |
| 3 | Resolved | Clicking Add task with an empty title renders the error and connects it via `aria-describedby` before 
moving focus to the title field. |
| 4 | Partially resolved | Local toggle, delete, and clear actions restore focus, but a storage event can remove the 
focused row without moving focus. |
| 5 | Resolved | Both task creation paths use `newId()`, which falls back to `crypto.getRandomValues()` on plain HTTP. 
|
| 6 | Resolved | The storage parser rejects lists containing duplicate task IDs. |
| 7 | Resolved | A failed reset now displays a visible alert when the fresh list opens. |

### New issues

- **High — `src/components/task-list/TaskApp.tsx:82`, incoming sync can discard unsaved edits.** If a tab’s write 
fails and another tab saves successfully, the storage listener replaces the first tab’s in-memory list and silently 
drops its unsaved edits. Preserve pending edits separately and reapply them to the incoming saved list. Regression 
test: force a write failure, add a task, deliver a storage event containing a different task, and verify both tasks 
remain visible and the unsaved warning remains.
- **Medium — `src/components/task-list/TaskApp.tsx:88`, a queued storage event can roll back the visible list.** Tab B 
saves, then tab A reads that snapshot and successfully adds a task before B’s event reaches A. When the event arrives, 
A renders B’s older snapshot and its own saved task disappears from view. Read the current storage value when handling 
the event. Regression test: deliver an older event after a newer successful local save and verify the newer task stays 
visible.
- **Medium — `src/components/task-list/TaskApp.tsx:140`, Clear completed can delete more tasks than its label 
indicates.** If the button says “Clear completed (1)” and another tab completes a second task before the click, the 
handler clears both from the latest snapshot and announces one. Capture the completed IDs represented by the button, 
remove only those still completed, and announce the actual removal count. Regression test: change storage without 
delivering its event, click “Clear completed (1),” and verify the newly completed task survives and the announcement 
reports one deletion.

**Verdict:** Request changes before merging. Cross-tab data loss remains possible, and incoming sync introduces a path 
that silently discards unsaved edits.

## Raw Codex output
## Critical

None found.

## High

- **High — `src/components/task-list/TaskApp.tsx:71–92` — One tab can silently overwrite another tab’s changes.** The
component reads storage on mount and writes the entire list from its own state on every edit. Open two tabs on an
empty list, add “Draft test plan” in the first, then add “Review wireframes” in the second. Refresh and only the
second task remains. Apply mutations to the latest persisted state and serialize cross-tab writes, for example with
IndexedDB read-write transactions. Keep open tabs in sync. Add a two-tab browser test that writes from both tabs and
verifies that both tasks survive a reload.

## Medium

- **Medium — `src/components/task-list/TaskApp.tsx:104–114` — Adding tasks fails on ordinary HTTP preview URLs.** Both
add paths call `crypto.randomUUID()` before reaching the save error handler. On a LAN preview such as
`http://192.168.1.20:3000`, that secure-context API is unavailable, so both buttons fail without user-facing feedback.
Use an ID generator that works on supported preview origins, or detect the unavailable API and show an actionable
error. Test both add paths with `randomUUID` unavailable.

- **Medium — `src/lib/tasks.ts:77` — Stored tasks can share an ID.** Two otherwise valid records with the same ID pass
validation. Both rows then share a React key and checkbox ID, and clicking Delete on either row removes both records.
Validate ID uniqueness when parsing storage and route duplicates through the existing load-error state. Add a parser
test with two valid records sharing an ID and assert that parsing fails.

- **Medium — `src/components/task-list/TaskApp.tsx:183–200, 249–259` — Form controls have insufficient contrast.** The
`#dde1e7` border against white is about 1.3:1, below the 3:1 threshold for identifying control boundaries. The
new-task placeholder at 80% opacity is also below 4.5:1. A low-vision user can have difficulty finding the empty title
and search fields before focusing them. Use a darker control-border token and full-opacity placeholder text with
sufficient contrast. Add a browser test that checks the computed contrast for the fields in their unfocused state,
including the rendered placeholder color.

- **Medium — `src/components/task-list/TaskApp.tsx:97–102` — Invalid submission leaves the error unannounced when
focus stays on Add task.** A keyboard or screen-reader user can tab to Add task and submit an empty form. The error is
inserted and associated with the title input, but the user remains on the submit button and the error has no live
region. Focus the title field after its error markup renders. Extend the invalid-submit test to assert that the title
field receives focus and has the error as its accessible description.

- **Medium — `src/components/task-list/TaskApp.tsx:275–291, 307–311` — List mutations can remove the focused
control.** With the Active filter selected, pressing Space on a task’s checkbox removes the row and drops focus to the
document. Deleting a focused task or clearing completed tasks can produce the same result. Move focus to the next
visible task, the previous one if needed, or a stable control when the list is empty. Add keyboard tests for
completing an active task, deleting a focused row, and clearing the last completed task.

## Low

- **Low — `src/components/task-list/TaskApp.tsx:117–123` — Recovery hides a failed storage reset.** If removing the
corrupt entry throws, “Start a fresh list” shows an empty list with no warning. Reloading can show the same load error
again. Set a warning when removal fails and explain that the fresh list is temporary. Add a component test that seeds
corrupt storage, makes `removeItem` throw, and verifies that recovery displays both the empty list and a warning.

**Verdict: Request changes before merging due to silent cross-tab data loss and keyboard and screen-reader
accessibility gaps.**
