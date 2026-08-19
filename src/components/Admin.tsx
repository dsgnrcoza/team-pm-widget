"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import { logTaskEvent } from "@/lib/events";
import NameGate from "./NameGate";
import TaskModal from "./TaskModal";
import type { Task, TaskEvent, Workspace } from "@/lib/types";
import { DEFAULT_COLUMNS } from "@/lib/types";

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diffMs / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  return `${days}d ago`;
}

export default function Admin({ workspace: initialWorkspace }: { workspace: Workspace }) {
  const [actor, setActor] = useState<string | null>(null);
  const [workspace, setWorkspace] = useState(initialWorkspace);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [events, setEvents] = useState<TaskEvent[]>([]);
  const [modalTask, setModalTask] = useState<Task | null | undefined>(undefined);
  const [columnsDraft, setColumnsDraft] = useState<string[]>(
    initialWorkspace.settings?.columns?.length
      ? initialWorkspace.settings.columns
      : DEFAULT_COLUMNS
  );
  const [savingColumns, setSavingColumns] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadAll() {
      const [{ data: taskData }, { data: eventData }] = await Promise.all([
        supabase
          .from("tasks")
          .select("*")
          .eq("workspace_id", workspace.id)
          .order("created_at", { ascending: false }),
        supabase
          .from("task_events")
          .select("*")
          .eq("workspace_id", workspace.id)
          .order("created_at", { ascending: false })
          .limit(200),
      ]);
      if (!active) return;
      if (taskData) setTasks(taskData as Task[]);
      if (eventData) setEvents(eventData as TaskEvent[]);
    }
    loadAll();

    const taskChannel = supabase
      .channel(`admin-tasks-${workspace.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `workspace_id=eq.${workspace.id}` },
        () => loadAll()
      )
      .subscribe();

    const eventChannel = supabase
      .channel(`admin-events-${workspace.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "task_events", filter: `workspace_id=eq.${workspace.id}` },
        () => loadAll()
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(taskChannel);
      supabase.removeChannel(eventChannel);
    };
  }, [workspace.id]);

  const userLog = useMemo(() => {
    const byActor = new Map<string, string>();
    for (const ev of events) {
      if (!ev.actor) continue;
      const existing = byActor.get(ev.actor);
      if (!existing || new Date(ev.created_at) > new Date(existing)) {
        byActor.set(ev.actor, ev.created_at);
      }
    }
    return Array.from(byActor.entries()).sort(
      (a, b) => new Date(b[1]).getTime() - new Date(a[1]).getTime()
    );
  }, [events]);

  async function handleDelete(task: Task) {
    if (!confirm(`Delete "${task.title}"?`)) return;
    await logTaskEvent({
      workspaceId: workspace.id,
      taskId: task.id,
      action: "delete",
      actor: actor ?? "admin",
      diff: { before: task },
    });
    await supabase.from("tasks").delete().eq("id", task.id);
  }

  function updateColumn(index: number, value: string) {
    setColumnsDraft((prev) => prev.map((c, i) => (i === index ? value : c)));
  }

  function addColumn() {
    setColumnsDraft((prev) => [...prev, "New column"]);
  }

  function removeColumn(index: number) {
    setColumnsDraft((prev) => prev.filter((_, i) => i !== index));
  }

  async function saveColumns() {
    setSavingColumns(true);
    const cleaned = columnsDraft.map((c) => c.trim()).filter(Boolean);
    const nextSettings = { ...workspace.settings, columns: cleaned };
    const { data, error } = await supabase
      .from("workspaces")
      .update({ settings: nextSettings })
      .eq("id", workspace.id)
      .select("*")
      .single();
    if (!error && data) {
      setWorkspace(data as Workspace);
      setColumnsDraft(cleaned);
    }
    setSavingColumns(false);
  }

  if (actor === null) {
    return <NameGate onReady={setActor} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 pb-16">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">Admin · {workspace.code}</h1>
            <p className="text-xs text-slate-400">Full visibility into this workspace</p>
          </div>
          <Link href={`/w/${workspace.code}`} className="text-sm text-slate-500 hover:underline">
            ← Back to board
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-8 px-6 py-6">
        {/* Columns editor */}
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold">Columns</h2>
          <div className="space-y-2">
            {columnsDraft.map((c, i) => (
              <div key={i} className="flex items-center gap-2">
                <input
                  value={c}
                  onChange={(e) => updateColumn(i, e.target.value)}
                  className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-slate-500 focus:outline-none"
                />
                <button
                  onClick={() => removeColumn(i)}
                  className="text-xs text-slate-400 hover:text-red-500"
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <button
              onClick={addColumn}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium hover:bg-slate-50"
            >
              + Add column
            </button>
            <button
              onClick={saveColumns}
              disabled={savingColumns}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700 disabled:opacity-50"
            >
              {savingColumns ? "Saving…" : "Save columns"}
            </button>
          </div>
        </section>

        {/* Task table */}
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold">All tasks ({tasks.length})</h2>
            <button
              onClick={() => setModalTask(null)}
              className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700"
            >
              + New task
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs uppercase text-slate-400">
                  <th className="py-2 pr-4">Title</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 pr-4">Assignee</th>
                  <th className="py-2 pr-4">Due</th>
                  <th className="py-2 pr-4">Created by</th>
                  <th className="py-2 pr-4"></th>
                </tr>
              </thead>
              <tbody>
                {tasks.map((t) => (
                  <tr key={t.id} className="border-b border-slate-100">
                    <td className="py-2 pr-4">
                      <button onClick={() => setModalTask(t)} className="hover:underline">
                        {t.title}
                      </button>
                    </td>
                    <td className="py-2 pr-4">{t.status}</td>
                    <td className="py-2 pr-4">{t.assignee ?? "—"}</td>
                    <td className="py-2 pr-4">
                      {t.due_at ? new Date(t.due_at).toLocaleString() : "—"}
                    </td>
                    <td className="py-2 pr-4">{t.created_by ?? "—"}</td>
                    <td className="py-2 pr-4 text-right">
                      <button
                        onClick={() => handleDelete(t)}
                        className="text-xs text-slate-400 hover:text-red-500"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
                {tasks.length === 0 && (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-slate-400">
                      No tasks yet
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* Change log */}
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold">Change log</h2>
            <div className="max-h-96 space-y-3 overflow-y-auto">
              {events.map((ev) => (
                <div key={ev.id} className="text-xs">
                  <span className="font-medium text-slate-700">{ev.actor ?? "someone"}</span>{" "}
                  <span className="text-slate-500">{ev.action}d a task</span>{" "}
                  <span className="text-slate-400">· {timeAgo(ev.created_at)}</span>
                </div>
              ))}
              {events.length === 0 && (
                <p className="text-xs text-slate-400">No activity yet</p>
              )}
            </div>
          </section>

          {/* User log */}
          <section className="rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-3 text-sm font-semibold">Users seen</h2>
            <div className="space-y-2">
              {userLog.map(([name, lastActive]) => (
                <div key={name} className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">{name}</span>
                  <span className="text-slate-400">{timeAgo(lastActive)}</span>
                </div>
              ))}
              {userLog.length === 0 && (
                <p className="text-xs text-slate-400">No one has made changes yet</p>
              )}
            </div>
          </section>
        </div>
      </main>

      {modalTask !== undefined && (
        <TaskModal
          workspaceId={workspace.id}
          columns={columnsDraft}
          actor={actor}
          task={modalTask}
          onClose={() => setModalTask(undefined)}
        />
      )}
    </div>
  );
}
