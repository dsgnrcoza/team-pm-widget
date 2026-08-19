"use client";

import { useState } from "react";
import { ATTACHMENTS_BUCKET, supabase } from "@/lib/supabaseClient";
import { logTaskEvent } from "@/lib/events";
import type { Task } from "@/lib/types";

function toLocalInputValue(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

export default function TaskModal({
  workspaceId,
  columns,
  actor,
  task,
  onClose,
}: {
  workspaceId: string;
  columns: string[];
  actor: string;
  task: Task | null;
  onClose: () => void;
}) {
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [status, setStatus] = useState(task?.status ?? columns[0]);
  const [dueAt, setDueAt] = useState(toLocalInputValue(task?.due_at ?? null));
  const [assignee, setAssignee] = useState(task?.assignee ?? "");
  const [files, setFiles] = useState<FileList | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isEditing = Boolean(task);

  async function uploadAttachments(taskId: string) {
    if (!files || files.length === 0) return;
    for (const file of Array.from(files)) {
      const path = `${workspaceId}/${taskId}/${Date.now()}-${file.name}`;
      const { error: uploadError } = await supabase.storage
        .from(ATTACHMENTS_BUCKET)
        .upload(path, file);
      if (uploadError) {
        console.error("Upload failed", uploadError);
        continue;
      }
      const { data: publicUrl } = supabase.storage
        .from(ATTACHMENTS_BUCKET)
        .getPublicUrl(path);
      await supabase.from("task_attachments").insert({
        task_id: taskId,
        file_url: publicUrl.publicUrl,
        file_name: file.name,
        uploaded_by: actor,
      });
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) {
      setError("Title is required.");
      return;
    }
    setSaving(true);
    setError(null);

    const payload = {
      title: title.trim(),
      description: description.trim() || null,
      status,
      due_at: dueAt ? new Date(dueAt).toISOString() : null,
      assignee: assignee.trim() || null,
    };

    try {
      if (isEditing && task) {
        const { error: updateError } = await supabase
          .from("tasks")
          .update(payload)
          .eq("id", task.id);
        if (updateError) throw updateError;

        await logTaskEvent({
          workspaceId,
          taskId: task.id,
          action: "update",
          actor,
          diff: { before: task, after: { ...task, ...payload } },
        });

        await uploadAttachments(task.id);
      } else {
        const { data: created, error: insertError } = await supabase
          .from("tasks")
          .insert({ ...payload, workspace_id: workspaceId, created_by: actor })
          .select("*")
          .single();
        if (insertError) throw insertError;

        await logTaskEvent({
          workspaceId,
          taskId: created.id,
          action: "insert",
          actor,
          diff: { after: created },
        });

        await uploadAttachments(created.id);
      }
      onClose();
    } catch (err) {
      console.error(err);
      setError("Something went wrong saving the task. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm">
      <form
        onSubmit={handleSubmit}
        className="max-h-[90vh] w-full max-w-lg space-y-4 overflow-y-auto rounded-xl bg-white p-6 shadow-lg"
      >
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {isEditing ? "Edit task" : "New task"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600"
          >
            ✕
          </button>
        </div>

        {error && (
          <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            {error}
          </p>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">
            Title
          </label>
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            >
              {columns.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-500">
              Assignee
            </label>
            <input
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              placeholder="free text"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">
            Due date/time
          </label>
          <input
            type="datetime-local"
            value={dueAt}
            onChange={(e) => setDueAt(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-500">
            Attach files
          </label>
          <input
            type="file"
            multiple
            onChange={(e) => setFiles(e.target.files)}
            className="w-full text-sm"
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 disabled:opacity-50"
          >
            {saving ? "Saving…" : isEditing ? "Save changes" : "Create task"}
          </button>
        </div>
      </form>
    </div>
  );
}
