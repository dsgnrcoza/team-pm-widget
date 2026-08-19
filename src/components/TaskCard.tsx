"use client";

import { useEffect, useState } from "react";
import { supabase } from "@/lib/supabaseClient";
import { logTaskEvent } from "@/lib/events";
import type { Task, TaskAttachment } from "@/lib/types";

function formatDue(iso: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  const now = new Date();
  const sameYear = d.getFullYear() === now.getFullYear();
  return d.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export default function TaskCard({
  task,
  workspaceId,
  actor,
  onEdit,
}: {
  task: Task;
  workspaceId: string;
  actor: string;
  onEdit: () => void;
}) {
  const [attachments, setAttachments] = useState<TaskAttachment[]>([]);

  useEffect(() => {
    let active = true;
    supabase
      .from("task_attachments")
      .select("*")
      .eq("task_id", task.id)
      .then(({ data }) => {
        if (active && data) setAttachments(data as TaskAttachment[]);
      });

    const channel = supabase
      .channel(`attachments-${task.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "task_attachments", filter: `task_id=eq.${task.id}` },
        () => {
          supabase
            .from("task_attachments")
            .select("*")
            .eq("task_id", task.id)
            .then(({ data }) => {
              if (active && data) setAttachments(data as TaskAttachment[]);
            });
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [task.id]);

  async function handleDelete() {
    if (!confirm(`Delete "${task.title}"?`)) return;
    await logTaskEvent({
      workspaceId,
      taskId: task.id,
      action: "delete",
      actor,
      diff: { before: task },
    });
    await supabase.from("tasks").delete().eq("id", task.id);
  }

  const due = formatDue(task.due_at);
  const overdue = task.due_at && new Date(task.due_at) < new Date() && task.status !== "Done";

  return (
    <div className="group rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <button onClick={onEdit} className="text-left text-sm font-medium hover:underline">
          {task.title}
        </button>
        <button
          onClick={handleDelete}
          className="shrink-0 text-xs text-slate-300 opacity-0 transition hover:text-red-500 group-hover:opacity-100"
          aria-label="Delete task"
        >
          ✕
        </button>
      </div>

      {task.description && (
        <p className="mt-1 line-clamp-2 text-xs text-slate-500">{task.description}</p>
      )}

      <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
        {task.assignee && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
            {task.assignee}
          </span>
        )}
        {due && (
          <span className={overdue ? "text-red-500" : "text-slate-400"}>
            {overdue ? "⚠ " : "🕓 "}
            {due}
          </span>
        )}
        {attachments.length > 0 && (
          <span className="flex items-center gap-1 text-slate-400" title={attachments.map((a) => a.file_name).join(", ")}>
            📎 {attachments.length}
          </span>
        )}
      </div>
    </div>
  );
}
