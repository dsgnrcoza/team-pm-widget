# Setup

This app needs a free Supabase project for its database, realtime sync, and file storage.

## 1. Create a Supabase project

1. Go to [supabase.com](https://supabase.com) and create a free account/project.
2. Once it's provisioned, go to **Project Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **anon public key** → `NEXT_PUBLIC_SUPABASE_ANON_KEY`

## 2. Run the migrations

In the Supabase dashboard, go to **SQL Editor**, and run the contents of these files in order:

1. `supabase/migrations/0001_init.sql` — creates tables, RLS policies, enables Realtime on `tasks`/`task_attachments`, and creates the `attachments` Storage bucket.
2. `supabase/migrations/0002_seed_demo.sql` — seeds a `demo` workspace with example tasks (visit `/w/demo` after deploying).

(If you have the Supabase CLI linked to your project instead, you can run `supabase db push`.)

## 3. Configure environment variables

**Local development:**

```bash
cp .env.example .env.local
```

Fill in `.env.local` with the values from step 1, then run:

```bash
npm install
npm run dev
```

**Vercel:**

Add the same two variables in **Project Settings → Environment Variables**, or via the CLI:

```bash
vercel env add NEXT_PUBLIC_SUPABASE_URL
vercel env add NEXT_PUBLIC_SUPABASE_ANON_KEY
```

Then redeploy (`vercel --prod`) so the build picks them up.

## Notes on the "no login" model

There's no authentication. A workspace is just a row keyed by a short code (e.g. `sunny-fox-4821`). Anyone with the URL `/w/<code>` can read and write it — RLS policies are intentionally permissive since there's no user identity to check. Treat the workspace link like a shared doc link: don't put anything sensitive on it. The admin view at `/w/<code>/admin` uses the same code — it's not separately secured beyond the code itself being hard to guess.
