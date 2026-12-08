import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { STORAGE_KEY, TaskApp } from "./TaskApp";

beforeEach(() => window.localStorage.clear());
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

const saved = () => JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]") as { title: string }[];

async function addTask(user: ReturnType<typeof userEvent.setup>, title: string) {
  await user.type(await screen.findByLabelText("New task"), title);
  await user.click(screen.getByRole("button", { name: "Add task" }));
}

describe("TaskApp", () => {
  it("shows the empty state when nothing is saved", async () => {
    render(<TaskApp />);
    expect(await screen.findByText("No tasks yet")).toBeTruthy();
  });

  it("adds a task, saves it, and marks it complete", async () => {
    const user = userEvent.setup();
    render(<TaskApp />);

    await user.type(await screen.findByLabelText("New task"), "Design six screens");
    await user.click(screen.getByRole("button", { name: "Add task" }));

    const checkbox = screen.getByRole("checkbox", { name: "Design six screens" }) as HTMLInputElement;
    expect(checkbox.checked).toBe(false);
    expect(JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]")).toHaveLength(1);

    await user.click(checkbox);
    expect(checkbox.checked).toBe(true);
    expect(screen.getByRole("button", { name: "Clear completed (1)" })).toBeTruthy();
  });

  it("shows a validation error for an empty task", async () => {
    const user = userEvent.setup();
    render(<TaskApp />);

    await user.click(await screen.findByRole("button", { name: "Add task" }));
    expect(screen.getByText("Enter a task name.")).toBeTruthy();
    expect(screen.getByLabelText("New task").getAttribute("aria-invalid")).toBe("true");
  });

  it("shows an error state and recovers when saved data is corrupt", async () => {
    window.localStorage.setItem(STORAGE_KEY, "{broken");
    const user = userEvent.setup();
    render(<TaskApp />);

    expect(await screen.findByText("We couldn’t load your tasks.")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Start a fresh list" }));
    expect(await screen.findByText("No tasks yet")).toBeTruthy();
  });

  it("deletes a task", async () => {
    const user = userEvent.setup();
    render(<TaskApp />);

    await user.click(await screen.findByRole("button", { name: "Add sample tasks" }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(3);
    await user.click(screen.getByRole("button", { name: "Delete “Read the Next.js routing guide”" }));
    expect(screen.getAllByRole("checkbox")).toHaveLength(2);
  });

  describe("review fixes (Codex, 8 Dec)", () => {
    it("keeps a task added in another tab instead of overwriting it (finding 1)", async () => {
      const user = userEvent.setup();
      render(<TaskApp />);
      await addTask(user, "Draft test plan");

      // Another tab saves its own task without this tab knowing.
      const otherTab = [
        ...saved(),
        { id: "other-tab", title: "Review wireframes", done: false, priority: "low", createdAt: new Date().toISOString() },
      ];
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(otherTab));

      await addTask(user, "Write README");
      expect(saved().map((t) => t.title).sort()).toEqual(["Draft test plan", "Review wireframes", "Write README"]);
    });

    it("shows changes from another tab when the storage event fires (finding 1)", async () => {
      render(<TaskApp />);
      await screen.findByText("No tasks yet");
      const value = JSON.stringify([
        { id: "x", title: "From the other tab", done: false, priority: "high", createdAt: new Date().toISOString() },
      ]);
      window.localStorage.setItem(STORAGE_KEY, value);
      act(() => {
        window.dispatchEvent(
          new StorageEvent("storage", { key: STORAGE_KEY, newValue: value, storageArea: window.localStorage }),
        );
      });
      expect(screen.getByRole("checkbox", { name: "From the other tab" })).toBeTruthy();
    });

    it("moves focus to the title field and describes the error on empty submit (finding 3)", async () => {
      const user = userEvent.setup();
      render(<TaskApp />);
      await user.click(await screen.findByRole("button", { name: "Add task" }));

      const input = screen.getByLabelText("New task");
      expect(document.activeElement).toBe(input);
      const describedBy = input.getAttribute("aria-describedby") ?? "";
      expect(document.getElementById(describedBy)?.textContent).toBe("Enter a task name.");
    });

    it("keeps focus on the list when a completed task leaves the Active filter (finding 4)", async () => {
      const user = userEvent.setup();
      render(<TaskApp />);
      await user.click(await screen.findByRole("button", { name: "Add sample tasks" }));
      await user.click(screen.getByRole("button", { name: "Active" }));

      const first = screen.getByRole("checkbox", { name: "Review booking dashboard wireframes" });
      first.focus();
      await user.keyboard(" ");
      expect(document.activeElement).toBe(
        screen.getByRole("checkbox", { name: "Write Given/When/Then for the booking form" }),
      );
    });

    it("moves focus to the next row after deleting a task (finding 4)", async () => {
      const user = userEvent.setup();
      render(<TaskApp />);
      await user.click(await screen.findByRole("button", { name: "Add sample tasks" }));

      await user.click(screen.getByRole("button", { name: "Delete “Review booking dashboard wireframes”" }));
      expect(document.activeElement).toBe(
        screen.getByRole("checkbox", { name: "Write Given/When/Then for the booking form" }),
      );
    });

    it("moves focus to the title field after clearing the last tasks (finding 4)", async () => {
      const user = userEvent.setup();
      render(<TaskApp />);
      await addTask(user, "Only task");
      await user.click(screen.getByRole("checkbox", { name: "Only task" }));
      await user.click(screen.getByRole("button", { name: "Clear completed (1)" }));

      expect(screen.getByText("No tasks yet")).toBeTruthy();
      expect(document.activeElement).toBe(screen.getByLabelText("New task"));
    });

    it("adds tasks when crypto.randomUUID is unavailable (finding 5)", async () => {
      const real = globalThis.crypto;
      vi.stubGlobal("crypto", { getRandomValues: real.getRandomValues.bind(real) });
      const user = userEvent.setup();
      render(<TaskApp />);
      await user.click(await screen.findByRole("button", { name: "Add sample tasks" }));
      await addTask(user, "Plain HTTP preview");
      expect(screen.getAllByRole("checkbox")).toHaveLength(4);
    });

    it("warns when broken saved data cannot be cleared (finding 7)", async () => {
      window.localStorage.setItem(STORAGE_KEY, "{broken");
      vi.spyOn(Storage.prototype, "removeItem").mockImplementation(() => {
        throw new Error("blocked");
      });
      const user = userEvent.setup();
      render(<TaskApp />);
      await user.click(await screen.findByRole("button", { name: "Start a fresh list" }));

      expect(await screen.findByText("No tasks yet")).toBeTruthy();
      expect(screen.getByRole("alert").textContent).toContain("This fresh list is temporary");
    });
  });

  describe("recheck fixes (Codex, 8 Dec)", () => {
    const stored = (title: string, extra: Record<string, unknown> = {}) => ({
      id: title.toLowerCase().replace(/\W+/g, "-"),
      title,
      done: false,
      priority: "medium",
      createdAt: new Date().toISOString(),
      ...extra,
    });
    const fireStorage = (newValue: string | null) =>
      act(() => {
        window.dispatchEvent(new StorageEvent("storage", { key: STORAGE_KEY, newValue, storageArea: window.localStorage }));
      });

    it("ignores a queued event carrying an older snapshot", async () => {
      const user = userEvent.setup();
      render(<TaskApp />);
      const older = JSON.stringify([stored("From tab B")]);
      window.localStorage.setItem(STORAGE_KEY, older);
      await addTask(user, "Newer local task"); // saved on top of tab B's list

      fireStorage(older); // B's event arrives late
      expect(screen.getByRole("checkbox", { name: "Newer local task" })).toBeTruthy();
      expect(screen.getByRole("checkbox", { name: "From tab B" })).toBeTruthy();
    });

    it("keeps unsaved edits when another tab syncs after a failed save", async () => {
      const user = userEvent.setup();
      render(<TaskApp />);
      await screen.findByText("No tasks yet");
      vi.spyOn(Storage.prototype, "setItem").mockImplementationOnce(() => {
        throw new Error("quota");
      });
      await addTask(user, "Unsaved task");
      expect(screen.getByRole("alert").textContent).toContain("could not be saved");

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([stored("Other tab task")]));
      fireStorage(window.localStorage.getItem(STORAGE_KEY));
      expect(screen.getByRole("checkbox", { name: "Unsaved task" })).toBeTruthy();
      expect(screen.getByRole("alert").textContent).toContain("could not be saved");
    });

    it("clears only the completed tasks the button counted", async () => {
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([stored("Done here", { done: true }), stored("Still open")]),
      );
      const user = userEvent.setup();
      render(<TaskApp />);
      await screen.findByRole("button", { name: "Clear completed (1)" });

      // Another tab completes "Still open" without this tab hearing about it yet.
      window.localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([stored("Done here", { done: true }), stored("Still open", { done: true })]),
      );
      await user.click(screen.getByRole("button", { name: "Clear completed (1)" }));

      expect(saved().map((t) => t.title)).toEqual(["Still open"]);
      expect(screen.getByText("Cleared 1 completed task.")).toBeTruthy();
    });

    it("moves focus when another tab removes the focused row", async () => {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([stored("First"), stored("Second")]));
      render(<TaskApp />);
      const first = await screen.findByRole("checkbox", { name: "First" });
      first.focus();

      window.localStorage.setItem(STORAGE_KEY, JSON.stringify([stored("Second")]));
      fireStorage(window.localStorage.getItem(STORAGE_KEY));
      expect(document.activeElement).toBe(screen.getByRole("checkbox", { name: "Second" }));
    });
  });
});
