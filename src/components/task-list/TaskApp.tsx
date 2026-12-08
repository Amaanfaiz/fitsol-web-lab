"use client";

import { useEffect, useId, useReducer, useRef, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import {
  PRIORITIES,
  TITLE_MAX,
  addTask,
  clearCompleted,
  createTask,
  newId,
  parseStoredTasks,
  removeTask,
  toggleTask,
  validateNewTask,
  visibleTasks,
  type Filter,
  type Priority,
  type Task,
} from "@/lib/tasks";

export const STORAGE_KEY = "fitsol-lab:tasks";

type State =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; tasks: Task[] };

type Action =
  | { type: "loaded"; tasks: Task[] }
  | { type: "failed"; message: string };

function reducer(state: State, action: Action): State {
  switch (action.type) {
    case "loaded":
      return { status: "ready", tasks: action.tasks };
    case "failed":
      return { status: "error", message: action.message };
  }
}

const SAMPLE_TASKS: { title: string; priority: Priority }[] = [
  { title: "Review booking dashboard wireframes", priority: "high" },
  { title: "Write Given/When/Then for the booking form", priority: "medium" },
  { title: "Read the Next.js routing guide", priority: "low" },
];

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "active", label: "Active" },
  { value: "done", label: "Completed" },
];

const PRIORITY_STYLE: Record<Priority, string> = {
  high: "bg-danger-50 text-danger-600",
  medium: "bg-warning-50 text-warning-700",
  low: "bg-success-50 text-success-700",
};

/**
 * After a row disappears, keep keyboard focus nearby: the row now in the same position,
 * the last row, or the fallback (the new-task field) when nothing is left.
 */
function focusNearRow(next: Task[], filter: Filter, query: string, index: number, fallback: HTMLElement | null) {
  const rows = visibleTasks(next, filter, query);
  const target = rows[Math.min(index, rows.length - 1)];
  const el = target ? document.getElementById(`task-${target.id}`) : fallback;
  el?.focus();
}

export function TaskApp() {
  const [state, dispatch] = useReducer(reducer, { status: "loading" });
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Priority>("medium");
  const [formError, setFormError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [announcement, setAnnouncement] = useState("");
  const ids = { title: useId(), priority: useId(), error: useId(), search: useId() };
  const titleRef = useRef<HTMLInputElement>(null);

  // localStorage only exists in the browser, so load after the first render.
  useEffect(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch {
      dispatch({ type: "failed", message: "This browser is blocking saved data." });
      return;
    }
    const parsed = parseStoredTasks(raw);
    dispatch(parsed.ok ? { type: "loaded", tasks: parsed.tasks } : { type: "failed", message: parsed.error });
  }, []);

  // Another tab changed the saved list: show its version so this tab doesn't overwrite it.
  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.storageArea !== window.localStorage) return;
      if (event.key !== STORAGE_KEY && event.key !== null) return;
      // This tab holds edits it couldn't save. Keep them, and the warning, rather than replace them.
      if (saveError !== null) return;
      // Read the current value, not event.newValue: a queued event can carry an older snapshot.
      let raw: string | null;
      try {
        raw = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        return;
      }
      const parsed = parseStoredTasks(raw);
      if (!parsed.ok) return;

      const focused = document.activeElement;
      const rows = Array.from(document.querySelectorAll("[data-task-row]"));
      const focusedIndex = rows.findIndex((row) => focused !== null && row.contains(focused));
      flushSync(() => dispatch({ type: "loaded", tasks: parsed.tasks }));
      if (focusedIndex >= 0 && focused !== null && !focused.isConnected) {
        focusNearRow(parsed.tasks, filter, query, focusedIndex, titleRef.current);
      }
    }
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [saveError, filter, query]);

  /**
   * Apply a change to the latest saved list, save it, and show a warning if the browser refuses.
   * Reading storage first means a change made in another tab is kept, not overwritten.
   * Renders synchronously so callers can move focus to elements that now exist.
   */
  function update(fn: (tasks: Task[]) => Task[]): Task[] {
    if (state.status !== "ready") return [];
    let base = state.tasks;
    if (saveError === null) {
      try {
        const latest = parseStoredTasks(window.localStorage.getItem(STORAGE_KEY));
        if (latest.ok) base = latest.tasks;
      } catch {
        // Storage unreadable: fall back to what this tab has.
      }
    }
    const next = fn(base);
    flushSync(() => dispatch({ type: "loaded", tasks: next }));
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSaveError(null);
    } catch {
      setSaveError("Changes could not be saved in this browser. They will be lost on refresh.");
    }
    return next;
  }

  function focusNear(next: Task[], index: number) {
    focusNearRow(next, filter, query, index, titleRef.current);
  }

  function handleToggle(task: Task, index: number) {
    const next = update((t) => toggleTask(t, task.id));
    if (!visibleTasks(next, filter, query).some((t) => t.id === task.id)) focusNear(next, index);
  }

  function handleDelete(task: Task, index: number) {
    const next = update((t) => removeTask(t, task.id));
    setAnnouncement(`Deleted “${task.title}”.`);
    focusNear(next, index);
  }

  /** Clear only the completed tasks this tab showed, and announce how many were really removed. */
  function handleClearCompleted(shownIds: string[]) {
    let removed = 0;
    const next = update((t) => {
      const kept = clearCompleted(t, shownIds);
      removed = t.length - kept.length;
      return kept;
    });
    setAnnouncement(`Cleared ${removed} completed ${removed === 1 ? "task" : "tasks"}.`);
    focusNear(next, 0);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = validateNewTask({ title, priority });
    if (!result.ok) {
      // Render the error first so the field's description is in place when focus lands on it.
      flushSync(() => setFormError(result.error));
      titleRef.current?.focus();
      return;
    }
    const task = createTask(result.value, newId(), new Date());
    update((t) => addTask(t, task));
    setTitle("");
    setFormError(null);
    setAnnouncement(`Added “${task.title}”.`);
  }

  function addSamples() {
    const now = new Date();
    const created = SAMPLE_TASKS.map((s) => createTask(s, newId(), now));
    update((t) => [...created, ...t]);
    setAnnouncement("Added 3 sample tasks.");
  }

  function resetStorage() {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      setSaveError(null);
    } catch {
      setSaveError("The old saved data couldn’t be cleared. This fresh list is temporary and won’t be saved.");
    }
    dispatch({ type: "loaded", tasks: [] });
  }

  if (state.status === "loading") {
    return (
      <div role="status" className="space-y-3" aria-label="Loading tasks">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-14 animate-pulse rounded-md bg-border/60" />
        ))}
      </div>
    );
  }

  if (state.status === "error") {
    return (
      <div role="alert" className="rounded-md border border-danger-600/30 bg-danger-50 p-4">
        <p className="font-medium text-danger-600">We couldn’t load your tasks.</p>
        <p className="mt-1 text-sm text-ink-muted">{state.message}</p>
        <button
          type="button"
          onClick={resetStorage}
          className="mt-3 rounded-sm bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
        >
          Start a fresh list
        </button>
      </div>
    );
  }

  const shown = visibleTasks(state.tasks, filter, query);
  const remaining = state.tasks.filter((t) => !t.done).length;
  const doneCount = state.tasks.length - remaining;

  return (
    <div className="space-y-6">
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>

      {saveError && (
        <p role="alert" className="rounded-md bg-warning-50 p-3 text-sm text-warning-700">
          {saveError}
        </p>
      )}

      <form onSubmit={handleSubmit} noValidate className="rounded-lg border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor={ids.title} className="block text-sm font-medium">
              New task
            </label>
            <input
              id={ids.title}
              ref={titleRef}
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (formError) setFormError(null);
              }}
              maxLength={TITLE_MAX + 20}
              aria-invalid={formError !== null}
              aria-describedby={formError ? ids.error : undefined}
              placeholder="e.g. Sketch the booking screen"
              className="mt-1 h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-base placeholder:text-ink-muted aria-invalid:border-danger-600"
            />
          </div>
          <div>
            <label htmlFor={ids.priority} className="block text-sm font-medium">
              Priority
            </label>
            <select
              id={ids.priority}
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="mt-1 h-11 w-full rounded-sm border border-border-strong bg-surface px-3 text-base capitalize sm:w-32"
            >
              {PRIORITIES.map((p) => (
                <option key={p} value={p}>
                  {p[0].toUpperCase() + p.slice(1)}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="h-11 rounded-sm bg-brand-600 px-5 font-medium text-white hover:bg-brand-700"
          >
            Add task
          </button>
        </div>
        {formError && (
          <p id={ids.error} className="mt-2 text-sm text-danger-600">
            {formError}
          </p>
        )}
      </form>

      {state.tasks.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border bg-surface p-8 text-center">
          <p className="font-medium">No tasks yet</p>
          <p className="mt-1 text-sm text-ink-muted">Add your first task above, or start with some examples.</p>
          <button
            type="button"
            onClick={addSamples}
            className="mt-4 rounded-sm border border-brand-600 px-4 py-2 text-sm font-medium text-brand-600 hover:bg-brand-50"
          >
            Add sample tasks
          </button>
        </div>
      ) : (
        <section aria-labelledby="task-list-heading" className="rounded-lg border border-border bg-surface">
          <div className="flex flex-col gap-3 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
            <h2 id="task-list-heading" className="text-lg font-semibold">
              Tasks <span className="text-sm font-normal text-ink-muted">({remaining} left)</span>
            </h2>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div>
                <label htmlFor={ids.search} className="sr-only">
                  Search tasks
                </label>
                <input
                  id={ids.search}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search tasks"
                  className="h-10 w-full rounded-sm border border-border-strong px-3 placeholder:text-ink-muted text-sm sm:w-48"
                />
              </div>
              <div role="group" aria-label="Filter tasks" className="flex rounded-sm border border-border-strong p-0.5">
                {FILTERS.map((f) => (
                  <button
                    key={f.value}
                    type="button"
                    aria-pressed={filter === f.value}
                    onClick={() => setFilter(f.value)}
                    className="min-h-9 flex-1 rounded-[4px] px-3 text-sm aria-pressed:bg-brand-600 aria-pressed:text-white"
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {shown.length === 0 ? (
            <p className="p-6 text-center text-sm text-ink-muted">No tasks match this filter.</p>
          ) : (
            <ul className="divide-y divide-border">
              {shown.map((task, index) => (
                <li key={task.id} data-task-row className="flex items-center gap-3 px-4 py-3">
                  <input
                    id={`task-${task.id}`}
                    type="checkbox"
                    checked={task.done}
                    onChange={() => handleToggle(task, index)}
                    className="size-5 shrink-0 accent-brand-600"
                  />
                  <label
                    htmlFor={`task-${task.id}`}
                    className={`min-w-0 flex-1 break-words ${task.done ? "text-ink-muted line-through" : ""}`}
                  >
                    {task.title}
                  </label>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-medium capitalize ${PRIORITY_STYLE[task.priority]}`}>
                    {task.priority}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleDelete(task, index)}
                    aria-label={`Delete “${task.title}”`}
                    className="grid size-9 shrink-0 place-items-center rounded-sm text-ink-muted hover:bg-danger-50 hover:text-danger-600"
                  >
                    <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5" fill="currentColor">
                      <path d="M8 2h4a1 1 0 0 1 1 1v1h4v2H3V4h4V3a1 1 0 0 1 1-1Zm-3 6h10l-.8 9.1A1 1 0 0 1 13.2 18H6.8a1 1 0 0 1-1-.9L5 8Z" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          )}

          {doneCount > 0 && (
            <div className="border-t border-border p-3 text-right">
              <button
                type="button"
                onClick={() => handleClearCompleted(state.tasks.filter((t) => t.done).map((t) => t.id))}
                className="rounded-sm px-3 py-2 text-sm text-ink-muted hover:bg-canvas hover:text-ink"
              >
                Clear completed ({doneCount})
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
