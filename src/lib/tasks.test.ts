import { describe, expect, it } from "vitest";
import {
  addTask,
  clearCompleted,
  createTask,
  parseStoredTasks,
  removeTask,
  toggleTask,
  validateNewTask,
  visibleTasks,
  type Task,
} from "./tasks";

const now = new Date("2026-12-08T10:00:00.000Z");
const make = (id: string, title: string, done = false): Task => ({
  ...createTask({ title, priority: "medium" }, id, now),
  done,
});

describe("validateNewTask", () => {
  it("trims and accepts a valid task", () => {
    expect(validateNewTask({ title: "  Write tests  ", priority: "high" })).toEqual({
      ok: true,
      value: { title: "Write tests", priority: "high" },
    });
  });

  it("rejects an empty or whitespace title with a helpful message", () => {
    expect(validateNewTask({ title: "   ", priority: "low" })).toEqual({ ok: false, error: "Enter a task name." });
  });

  it("rejects titles over 120 characters", () => {
    const result = validateNewTask({ title: "x".repeat(121), priority: "low" });
    expect(result.ok).toBe(false);
  });

  it("rejects an unknown priority", () => {
    expect(validateNewTask({ title: "Task", priority: "urgent" }).ok).toBe(false);
  });
});

describe("list operations", () => {
  const list = [make("a", "Alpha"), make("b", "Beta", true)];

  it("adds new tasks to the top", () => {
    expect(addTask(list, make("c", "Gamma")).map((t) => t.id)).toEqual(["c", "a", "b"]);
  });

  it("toggles only the matching task and does not mutate the input", () => {
    const next = toggleTask(list, "a");
    expect(next[0].done).toBe(true);
    expect(next[1].done).toBe(true);
    expect(list[0].done).toBe(false);
  });

  it("removes a task", () => {
    expect(removeTask(list, "a").map((t) => t.id)).toEqual(["b"]);
  });

  it("clears completed tasks", () => {
    expect(clearCompleted(list).map((t) => t.id)).toEqual(["a"]);
  });

  it("filters by status and case-insensitive search", () => {
    expect(visibleTasks(list, "active", "").map((t) => t.id)).toEqual(["a"]);
    expect(visibleTasks(list, "done", "").map((t) => t.id)).toEqual(["b"]);
    expect(visibleTasks(list, "all", "  BET ").map((t) => t.id)).toEqual(["b"]);
  });
});

describe("parseStoredTasks", () => {
  it("treats missing data as an empty list", () => {
    expect(parseStoredTasks(null)).toEqual({ ok: true, tasks: [] });
  });

  it("round-trips valid tasks", () => {
    const tasks = [make("a", "Alpha")];
    expect(parseStoredTasks(JSON.stringify(tasks))).toEqual({ ok: true, tasks });
  });

  it("reports corrupt JSON instead of throwing", () => {
    expect(parseStoredTasks("{not json").ok).toBe(false);
  });

  it("reports data with the wrong shape", () => {
    expect(parseStoredTasks(JSON.stringify([{ id: 1, title: "" }])).ok).toBe(false);
  });
});
