"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getOrCreateWorkspace } from "@/lib/workspace";
import type { Workspace } from "@/lib/types";
import Admin from "@/components/Admin";

export default function AdminPage() {
  const params = useParams<{ code: string }>();
  const [workspace, setWorkspace] = useState<Workspace | null>(null);

  useEffect(() => {
    let active = true;
    getOrCreateWorkspace(params.code).then((ws) => {
      if (active && ws) setWorkspace(ws);
    });
    return () => {
      active = false;
    };
  }, [params.code]);

  if (!workspace) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-sm text-slate-400">Loading…</p>
      </main>
    );
  }

  return <Admin workspace={workspace} />;
}
