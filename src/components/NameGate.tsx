"use client";

import { useEffect, useState } from "react";
import { getStoredDisplayName, setStoredDisplayName } from "@/lib/displayName";

export default function NameGate({
  onReady,
}: {
  onReady: (name: string) => void;
}) {
  const [name, setName] = useState("");
  const [needsName, setNeedsName] = useState(false);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const stored = getStoredDisplayName();
    if (stored) {
      onReady(stored);
    } else {
      setNeedsName(true);
    }
    setChecked(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setStoredDisplayName(trimmed);
    onReady(trimmed);
    setNeedsName(false);
  }

  if (!checked || !needsName) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm">
      <form
        onSubmit={submit}
        className="w-full max-w-sm space-y-4 rounded-xl bg-white p-6 shadow-lg"
      >
        <div>
          <h2 className="text-lg font-semibold">What's your name?</h2>
          <p className="mt-1 text-sm text-slate-500">
            Shown on tasks you create or edit. Saved on this device only.
          </p>
        </div>
        <input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Jordan"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          className="w-full rounded-lg bg-slate-900 px-4 py-2 font-medium text-white transition hover:bg-slate-700"
        >
          Continue
        </button>
      </form>
    </div>
  );
}
