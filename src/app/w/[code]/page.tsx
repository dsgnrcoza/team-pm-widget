"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getOrCreateWorkspace } from "@/lib/workspace";
import type { Workspace } from "@/lib/types";
import Board from "@/components/Board";

export default function WorkspacePage() {
  const params = useParams<{ code: string }>();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    getOrCreateWorkspace(params.code).then((ws) => {
      if (!active) return;
      if (ws) setWorkspace(ws);
      else setError(true);
    });
    return () => {
      active = false;
    };
  }, [params.code]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center px-6 text-center">
        <p className="text-slate-500">
          Couldn't load this workspace. Check your Supabase configuration.
        </p>
      </main>
    );
  }

  if (!workspace) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-400">Loading board…</p>
      </main>
    );
  }

  return <Board workspace={workspace} />;
}
