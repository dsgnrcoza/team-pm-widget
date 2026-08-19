import { supabase } from "./supabaseClient";
import { DEFAULT_COLUMNS, type Workspace } from "./types";

export async function getOrCreateWorkspace(code: string): Promise<Workspace | null> {
  const normalized = code.trim().toLowerCase();
  if (!normalized) return null;

  const { data: existing, error: fetchError } = await supabase
    .from("workspaces")
    .select("*")
    .eq("code", normalized)
    .maybeSingle();

  if (fetchError) {
    console.error("Failed to fetch workspace", fetchError);
    return null;
  }

  if (existing) return existing as Workspace;

  const { data: created, error: createError } = await supabase
    .from("workspaces")
    .insert({
      code: normalized,
      name: normalized,
      settings: { columns: DEFAULT_COLUMNS },
    })
    .select("*")
    .single();

  if (createError) {
    console.error("Failed to create workspace", createError);
    return null;
  }

  return created as Workspace;
}

export function generateWorkspaceCode(): string {
  const words = [
    "amber", "birch", "coral", "delta", "ember", "fjord", "grove", "heron",
    "ivory", "jasper", "kiwi", "lumen", "maple", "nova", "opal", "pixel",
  ];
  const word = words[Math.floor(Math.random() * words.length)];
  const suffix = Math.floor(1000 + Math.random() * 9000);
  return `${word}-${suffix}`;
}
