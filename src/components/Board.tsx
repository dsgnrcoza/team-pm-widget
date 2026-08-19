"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { supabase } from "@/lib/supabaseClient";
import NameGate from "./NameGate";
import TaskCard from "./TaskCard";
import TaskModal from "./TaskModal";
import type { Task, Workspace } from "@/lib/types";
import { DEFAULT_COLUMNS } from "@/lib/types";

export default function Board({ workspace }: { workspace: Workspace }) {
  const [actor, setActor] = useState<string | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [modalTask, setModalTask] = useState<Task | null | undefined>(undefined);
  const columns = workspace.settings?.columns?.length
    ? workspace.settings.columns
    : DEFAULT_COLUMNS;

  useEffect(() => {
    let active = true;

    supabase
      .from("tasks")
      .select("*")
      .eq("workspace_id", workspace.id)
      .order("created_at", { ascending: true })
      .then(({ data, error }) => {
        if (error) console.error(error);
        if (active && data) setTasks(data as Task[]);
      });

    const channel = supabase
      .channel(`tasks-${workspace.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "tasks", filter: `workspace_id=eq.${workspace.id}` },
        (payload) => {
          setTasks((prev) => {
            if (payload.eventType === "INSERT") {
              const next = payload.new as Task;
              if (prev.some((t) => t.id === next.id)) return prev;
              return [...prev, next];
            }
            if (payload.eventType === "UPDATE") {
              const next = payload.new as Task;
              return prev.map((t) => (t.id === next.id ? next : t));
            }
            if (payload.eventType === "DELETE") {
              const old = payload.old as Task;
              return prev.filter((t) => t.id !== old.id);
            }
            return prev;
          });
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [workspace.id]);

  if (actor === null) {
    return <NameGate onReady={setActor} />;
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white px-6 py-4">
        <div className="mx-auto flex max-w-6xl items-center justify-between">
          <div>
            <h1 className="text-lg font-semibold">{workspace.name || workspace.code}</h1>
            <p className="text-xs text-slate-400">
              Workspace <span className="font-mono">{workspace.code}</span> · you're{" "}
              <span className="font-medium text-slate-600">{actor}</span>
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              href={`/w/${workspace.code}/admin`}
              className="text-sm text-slate-500 hover:underline"
            >
              Admin
            </Link>
            <button
              onClick={() => setModalTask(null)}
              className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
            >
              + New task
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-6 py-6">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {columns.map((col) => {
            const colTasks = tasks.filter((t) => t.status === col);
            return (
              <div key={col} className="rounded-xl bg-slate-100/60 p-3">
                <div className="mb-3 flex items-center justify-between px-1">
                  <h2 className="text-sm font-semibold text-slate-600">{col}</h2>
                  <span className="text-xs text-slate-400">{colTasks.length}</span>
                </div>
                <div className="space-y-2">
                  {colTasks.map((t) => (
                    <TaskCard
                      key={t.id}
                      task={t}
                      workspaceId={workspace.id}
                      actor={actor}
                      onEdit={() => setModalTask(t)}
                    />
                  ))}
                  {colTasks.length === 0 && (
                    <p className="px-1 py-4 text-center text-xs text-slate-400">
                      Nothing here yet
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {modalTask !== undefined && (
        <TaskModal
          workspaceId={workspace.id}
          columns={columns}
          actor={actor}
          task={modalTask}
          onClose={() => setModalTask(undefined)}
        />
      )}
    </div>
  );
}
