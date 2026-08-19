export type WorkspaceSettings = {
  columns: string[];
};

export type Workspace = {
  id: string;
  code: string;
  name: string;
  settings: WorkspaceSettings;
  created_at: string;
};

export type Task = {
  id: string;
  workspace_id: string;
  title: string;
  description: string | null;
  status: string;
  due_at: string | null;
  assignee: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
};

export type TaskAttachment = {
  id: string;
  task_id: string;
  file_url: string;
  file_name: string;
  uploaded_by: string | null;
  created_at: string;
};

export type TaskEvent = {
  id: string;
  workspace_id: string;
  task_id: string | null;
  action: "insert" | "update" | "delete";
  actor: string | null;
  diff: Record<string, unknown> | null;
  created_at: string;
};

export const DEFAULT_COLUMNS = ["Today", "Upcoming", "Done"];
