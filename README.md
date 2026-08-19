# Team Board

A lightweight, no-login, live-synced team task board. Anyone with a workspace link
(`/w/<code>`) sees the same board and edits sync to everyone else instantly.

## Stack

- **Next.js 14** (App Router) — frontend + routing
- **Supabase** — Postgres, Realtime (`postgres_changes`), and Storage
- **Tailwind CSS** — styling
- **Vercel** — hosting

## Features

- No login: visiting `/w/<code>` drops you into a shared board (create a name once, saved to `localStorage`)
- Kanban-style board with customizable columns (default: Today / Upcoming / Done)
- Live sync across every connected client via Supabase Realtime
- File attachments per task, stored in Supabase Storage
- Admin view at `/w/<code>/admin`: full task table, change log, user activity log, and a columns editor

## Getting started

See [SETUP.md](./SETUP.md) for Supabase provisioning and environment variables.

```bash
npm install
npm run dev
```

## Project structure

```
src/
  app/
    page.tsx              landing page — create/join a workspace
    w/[code]/page.tsx      the board
    w/[code]/admin/page.tsx admin dashboard
  components/              Board, Admin, TaskCard, TaskModal, NameGate
  lib/                      Supabase client, types, workspace + event helpers
supabase/
  migrations/               SQL schema, RLS policies, realtime + storage setup, demo seed
```

The data layer (`src/lib/*` + the Supabase schema) is intentionally UI-agnostic so a future
desktop widget (Electron/Tauri) can reuse it directly against the same Supabase project.
