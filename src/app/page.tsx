import { TaskApp } from "@/components/task-list/TaskApp";

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-8 sm:py-12">
      <header className="mb-6">
        <p className="text-sm font-medium text-brand-600">FITSOL Web Lab</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">Task list</h1>
        <p className="mt-2 text-ink-muted">
          Track your training work. Tasks are saved in this browser only.
        </p>
      </header>
      <TaskApp />
    </main>
  );
}
