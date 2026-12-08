import type { Metadata } from "next";
import { TaskApp } from "@/components/task-list/TaskApp";
import { PageHeader } from "@/components/ui/states";

export const metadata: Metadata = { title: "Tasks" };

export default function TasksPage() {
  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="Task list" description="Track your training work. Tasks are saved in this browser only." />
      <TaskApp />
    </div>
  );
}
