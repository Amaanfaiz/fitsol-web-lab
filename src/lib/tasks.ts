import { z } from "zod";

/** Task-list domain logic. Pure functions only, so it is easy to unit test. */

export const PRIORITIES = ["low", "medium", "high"] as const;
export type Priority = (typeof PRIORITIES)[number];

export const TITLE_MAX = 120;

export const taskSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(TITLE_MAX),
  done: z.boolean(),
  priority: z.enum(PRIORITIES),
  createdAt: z.iso.datetime(),
});
export type Task = z.infer<typeof taskSchema>;

export const newTaskSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a task name.")
    .max(TITLE_MAX, `Keep it under ${TITLE_MAX} characters.`),
  priority: z.enum(PRIORITIES),
});
export type NewTask = z.infer<typeof newTaskSchema>;

export type Filter = "all" | "active" | "done";

/** Validate form input. Returns the cleaned value or a user-facing message. */
export function validateNewTask(
  input: unknown,
): { ok: true; value: NewTask } | { ok: false; error: string } {
  const result = newTaskSchema.safeParse(input);
  if (result.success) return { ok: true, value: result.data };
  return { ok: false, error: result.error.issues[0]?.message ?? "Invalid task." };
}

/**
 * Unique ID for a new task. `crypto.randomUUID` only exists on secure origins (https, localhost),
 * so fall back to `getRandomValues`, which also works on plain-HTTP network previews.
 */
export function newId(cryptoImpl: Pick<Crypto, "getRandomValues"> & Partial<Pick<Crypto, "randomUUID">> = crypto): string {
  if (typeof cryptoImpl.randomUUID === "function") return cryptoImpl.randomUUID();
  const bytes = cryptoImpl.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function createTask(input: NewTask, id: string, now: Date): Task {
  return { id, title: input.title, priority: input.priority, done: false, createdAt: now.toISOString() };
}

export function addTask(tasks: Task[], task: Task): Task[] {
  return [task, ...tasks];
}

export function toggleTask(tasks: Task[], id: string): Task[] {
  return tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t));
}

export function removeTask(tasks: Task[], id: string): Task[] {
  return tasks.filter((t) => t.id !== id);
}

/**
 * Remove completed tasks. Pass `onlyIds` to limit removal to the tasks the user saw as completed,
 * so a task completed meanwhile in another tab is not deleted without warning.
 */
export function clearCompleted(tasks: Task[], onlyIds?: readonly string[]): Task[] {
  const allowed = onlyIds ? new Set(onlyIds) : null;
  return tasks.filter((t) => !t.done || (allowed !== null && !allowed.has(t.id)));
}

export function visibleTasks(tasks: Task[], filter: Filter, query: string): Task[] {
  const q = query.trim().toLowerCase();
  return tasks.filter((t) => {
    if (filter === "active" && t.done) return false;
    if (filter === "done" && !t.done) return false;
    return q === "" || t.title.toLowerCase().includes(q);
  });
}

const storedTasksSchema = z
  .array(taskSchema)
  .refine((tasks) => new Set(tasks.map((t) => t.id)).size === tasks.length, "Duplicate task IDs.");

/**
 * Parse stored JSON. Bad or tampered data is reported rather than trusted,
 * so the UI can show an error state instead of crashing.
 */
export function parseStoredTasks(
  raw: string | null,
): { ok: true; tasks: Task[] } | { ok: false; error: string } {
  if (raw === null) return { ok: true, tasks: [] };
  try {
    const result = storedTasksSchema.safeParse(JSON.parse(raw));
    if (result.success) return { ok: true, tasks: result.data };
    return { ok: false, error: "Saved tasks are in an unexpected format." };
  } catch {
    return { ok: false, error: "Saved tasks could not be read." };
  }
}
