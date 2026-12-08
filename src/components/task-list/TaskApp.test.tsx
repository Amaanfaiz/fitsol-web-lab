import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { STORAGE_KEY, TaskApp } from "./TaskApp";

beforeEach(() => window.localStorage.clear());
afterEach(cleanup);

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
});
