-- Seeds a "demo" workspace (accessible at /w/demo) with example tasks so the
-- deployed app isn't empty on first load. Safe to re-run.

insert into workspaces (code, name, settings)
values ('demo', 'Demo Workspace', '{"columns": ["Today", "Upcoming", "Done"]}'::jsonb)
on conflict (code) do nothing;

do $$
declare
  ws_id uuid;
  existing_count int;
begin
  select id into ws_id from workspaces where code = 'demo';

  select count(*) into existing_count from tasks where workspace_id = ws_id;
  if existing_count > 0 then
    return;
  end if;

  insert into tasks (workspace_id, title, description, status, due_at, assignee, created_by)
  values
    (ws_id, 'Kick off Q3 planning doc', 'Draft the outline and share for comments.', 'Today', now() + interval '4 hours', 'Priya', 'Demo Seed'),
    (ws_id, 'Fix flaky checkout test', 'Intermittent failure on CI, seems timing related.', 'Today', now() + interval '1 day', 'Marcus', 'Demo Seed'),
    (ws_id, 'Review design mockups', 'New onboarding flow, check against brand guide.', 'Upcoming', now() + interval '3 days', 'Jules', 'Demo Seed'),
    (ws_id, 'Renew SSL certificates', 'Expiring end of month, low priority but needed.', 'Upcoming', now() + interval '10 days', 'Ops', 'Demo Seed'),
    (ws_id, 'Migrate staging DB', 'Completed dry run, ready for real migration.', 'Done', now() - interval '2 days', 'Marcus', 'Demo Seed'),
    (ws_id, 'Ship landing page copy', 'Approved by marketing, live now.', 'Done', now() - interval '5 days', 'Jules', 'Demo Seed');
end $$;
