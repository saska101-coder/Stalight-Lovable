// Server-side helpers of the Character Studio. Everything runs as the caller, so row-level security
// decides what an account can see; requireAdmin only turns "nothing" into a clear 403.
import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod/v4";

import type { Database } from "@/integrations/supabase/types";
import type { Character } from "@/lib/api-schemas/character";
import { apiError } from "@/lib/api-route";

type Db = SupabaseClient<Database>;
type CharacterOut = z.input<typeof Character>;

export const MEDIA_BUCKET = "character-media";
const SIGNED_URL_SECONDS = 60 * 60;
const CHUNK = 40;

export async function requireAdmin(supabase: Db, userId: string): Promise<void> {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw error;
  if (!data) throw apiError(403, "Admin access required");
}

export async function isAdmin(supabase: Db, userId: string): Promise<boolean> {
  const { data, error } = await supabase.rpc("has_role", { _user_id: userId, _role: "admin" });
  if (error) throw error;
  return data === true;
}

/** Short-lived links to private files. A path that cannot be signed is left out. */
export async function signPaths(supabase: Db, paths: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  // The link is opened by the phone, so it carries the address the phone can reach.
  const serverUrl = process.env["SUPABASE_URL"] ?? "";
  const publicUrl = (import.meta.env["VITE_SUPABASE_URL"] as string | undefined) ?? serverUrl;
  for (let i = 0; i < paths.length; i += 100) {
    const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUrls(paths.slice(i, i + 100), SIGNED_URL_SECONDS);
    if (error) throw error;
    for (const item of data) {
      if (!item.path || !item.signedUrl || item.error) continue;
      out.set(item.path, serverUrl && item.signedUrl.startsWith(serverUrl) ? publicUrl + item.signedUrl.slice(serverUrl.length) : item.signedUrl);
    }
  }
  return out;
}

/** Characters in display order with their assets and outgoing relationships. */
export async function loadCharacters(supabase: Db, only?: { id: string }): Promise<CharacterOut[]> {
  let query = supabase
    .from("characters")
    .select("id, game_key, name, rank_job, gameplay_role, description, story_notes, is_active, sort_order")
    .order("sort_order")
    .order("created_at")
    .order("id");
  if (only) query = query.eq("id", only.id);
  const { data: rows, error } = await query;
  if (error) throw error;

  const ids = rows.map((r) => r.id);
  const assets: { id: string; character_id: string; state: CharacterOut["assets"][number]["state"]; kind: "portrait" | "loop"; storage_path: string; mime_type: string; size_bytes: number; is_active: boolean }[] = [];
  const relationships: { id: string; from_character_id: string; to_character_id: string; kind: string; notes: string }[] = [];
  // A character has at most 16 assets, so each chunk stays well under the 1,000-row response cap.
  for (let i = 0; i < ids.length; i += CHUNK) {
    const chunk = ids.slice(i, i + CHUNK);
    const [a, r] = await Promise.all([
      supabase
        .from("character_assets")
        .select("id, character_id, state, kind, storage_path, mime_type, size_bytes, is_active")
        .in("character_id", chunk),
      supabase
        .from("character_relationships")
        .select("id, from_character_id, to_character_id, kind, notes")
        .in("from_character_id", chunk)
        .order("created_at"),
    ]);
    if (a.error) throw a.error;
    if (r.error) throw r.error;
    assets.push(...a.data);
    relationships.push(...r.data);
  }
  const urls = await signPaths(
    supabase,
    assets.map((a) => a.storage_path),
  );

  return rows.map((row) => ({
    id: row.id,
    gameKey: row.game_key,
    name: row.name,
    rankJob: row.rank_job,
    gameplayRole: row.gameplay_role,
    description: row.description,
    storyNotes: row.story_notes,
    isActive: row.is_active,
    sortOrder: row.sort_order,
    assets: assets
      .filter((a) => a.character_id === row.id)
      .map((a) => ({
        id: a.id,
        state: a.state,
        kind: a.kind,
        mimeType: a.mime_type,
        sizeBytes: a.size_bytes,
        isActive: a.is_active,
        url: urls.get(a.storage_path) ?? null,
      })),
    relationships: relationships
      .filter((r) => r.from_character_id === row.id)
      .map((r) => ({ id: r.id, toCharacterId: r.to_character_id, kind: r.kind, notes: r.notes })),
  }));
}

export async function loadCharacter(supabase: Db, id: string): Promise<CharacterOut> {
  const [character] = await loadCharacters(supabase, { id });
  if (!character) throw apiError(404, "Character not found");
  return character;
}

/** Removes files from the private bucket. A leftover file is harmless, so a failure here is only logged. */
export async function removeFiles(supabase: Db, paths: string[]): Promise<void> {
  if (paths.length === 0) return;
  const { error } = await supabase.storage.from(MEDIA_BUCKET).remove(paths);
  if (error) console.error("[characters] could not remove media files", error.message);
}
