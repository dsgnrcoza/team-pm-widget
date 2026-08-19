import { supabase } from "./supabaseClient";
import type { TaskEvent } from "./types";

export async function logTaskEvent(params: {
  workspaceId: string;
  taskId: string | null;
  action: TaskEvent["action"];
  actor: string;
  diff: Record<string, unknown>;
}): Promise<void> {
  const { error } = await supabase.from("task_events").insert({
    workspace_id: params.workspaceId,
    task_id: params.taskId,
    action: params.action,
    actor: params.actor,
    diff: params.diff,
  });
  if (error) {
    console.error("Failed to log task event", error);
  }
}
