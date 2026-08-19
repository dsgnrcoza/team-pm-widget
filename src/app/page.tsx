"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { generateWorkspaceCode } from "@/lib/workspace";

export default function Home() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState("");

  function createWorkspace() {
    const code = generateWorkspaceCode();
    router.push(`/w/${code}`);
  }

  function joinWorkspace(e: React.FormEvent) {
    e.preventDefault();
    const code = joinCode.trim().toLowerCase().replace(/\s+/g, "-");
    if (!code) return;
    router.push(`/w/${code}`);
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-8 px-6 text-center">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Team Board</h1>
        <p className="mt-2 text-slate-500">
          A shared task board, no login required. Anyone with the link is in.
        </p>
      </div>

      <div className="w-full space-y-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <button
          onClick={createWorkspace}
          className="w-full rounded-lg bg-slate-900 px-4 py-3 font-medium text-white transition hover:bg-slate-700"
        >
          Create a new board
        </button>

        <div className="flex items-center gap-3 text-xs text-slate-400">
          <div className="h-px flex-1 bg-slate-200" />
          or join an existing one
          <div className="h-px flex-1 bg-slate-200" />
        </div>

        <form onSubmit={joinWorkspace} className="flex gap-2">
          <input
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            placeholder="workspace-code"
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
          />
          <button
            type="submit"
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium transition hover:bg-slate-50"
          >
            Join
          </button>
        </form>
      </div>

      <p className="text-xs text-slate-400">
        Try the live demo at{" "}
        <a href="/w/demo" className="underline">
          /w/demo
        </a>
      </p>
    </main>
  );
}
