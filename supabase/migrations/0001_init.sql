-- Team PM Widget: initial schema
-- No-auth, workspace-code-shared board. RLS is enabled with permissive
-- policies since access control is "the workspace code is unguessable",
-- not per-user auth.

create extension if not exists "pgcrypto";

-- workspaces --------------------------------------------------------------
create table if not exists workspaces (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null default '',
  settings jsonb not null default '{"columns": ["Today", "Upcoming", "Done"]}'::jsonb,
  created_at timestamptz not null default now()
);

-- tasks ---------------------------------------------------------------------
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  title text not null,
  description text,
  status text not null default 'Today',
  due_at timestamptz,
  assignee text,
  created_by text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_workspace_id_idx on tasks(workspace_id);

-- task_attachments ------------------------------------------------------------
create table if not exists task_attachments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references tasks(id) on delete cascade,
  file_url text not null,
  file_name text not null,
  uploaded_by text,
  created_at timestamptz not null default now()
);

create index if not exists task_attachments_task_id_idx on task_attachments(task_id);

-- task_events (change log) ---------------------------------------------------
create table if not exists task_events (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  task_id uuid,
  action text not null check (action in ('insert', 'update', 'delete')),
  actor text,
  diff jsonb,
  created_at timestamptz not null default now()
);

create index if not exists task_events_workspace_id_idx on task_events(workspace_id);
create index if not exists task_events_created_at_idx on task_events(created_at desc);

-- keep updated_at fresh -------------------------------------------------------
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists tasks_set_updated_at on tasks;
create trigger tasks_set_updated_at
  before update on tasks
  for each row
  execute function set_updated_at();

-- Row Level Security ----------------------------------------------------------
-- No auth in this app: any holder of the workspace code/link can read and
-- write within that workspace. Policies are intentionally permissive.
alter table workspaces enable row level security;
alter table tasks enable row level security;
alter table task_attachments enable row level security;
alter table task_events enable row level security;

drop policy if exists "workspaces_all" on workspaces;
create policy "workspaces_all" on workspaces for all using (true) with check (true);

drop policy if exists "tasks_all" on tasks;
create policy "tasks_all" on tasks for all using (true) with check (true);

drop policy if exists "task_attachments_all" on task_attachments;
create policy "task_attachments_all" on task_attachments for all using (true) with check (true);

drop policy if exists "task_events_all" on task_events;
create policy "task_events_all" on task_events for all using (true) with check (true);

-- Realtime ----------------------------------------------------------------
-- Enable postgres_changes streaming on tasks (and attachments, for live file chips).
alter publication supabase_realtime add table tasks;
alter publication supabase_realtime add table task_attachments;

-- Storage bucket for attachments ------------------------------------------
insert into storage.buckets (id, name, public)
values ('attachments', 'attachments', true)
on conflict (id) do nothing;

drop policy if exists "attachments_public_read" on storage.objects;
create policy "attachments_public_read" on storage.objects
  for select using (bucket_id = 'attachments');

drop policy if exists "attachments_public_write" on storage.objects;
create policy "attachments_public_write" on storage.objects
  for insert with check (bucket_id = 'attachments');

drop policy if exists "attachments_public_delete" on storage.objects;
create policy "attachments_public_delete" on storage.objects
  for delete using (bucket_id = 'attachments');
