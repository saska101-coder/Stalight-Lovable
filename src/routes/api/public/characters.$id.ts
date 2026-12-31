import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Character, CharacterFields } from "@/lib/api-schemas/character";
import { apiDelete, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { loadCharacter, removeFiles, requireAdmin } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/characters/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateCharacter",
        input: z.object({
          id: z.uuid(),
          name: CharacterFields.name.optional(),
          rankJob: CharacterFields.rankJob.optional(),
          gameplayRole: CharacterFields.gameplayRole.optional(),
          description: CharacterFields.description.optional(),
          storyNotes: CharacterFields.storyNotes.optional(),
          isActive: CharacterFields.isActive.optional(),
          gameKey: CharacterFields.gameKey.optional(),
        }),
        output: Character,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const patch = withoutUndefined({
            name: input.name,
            rank_job: input.rankJob,
            gameplay_role: input.gameplayRole,
            description: input.description,
            story_notes: input.storyNotes,
            is_active: input.isActive,
            game_key: input.gameKey,
          });
          if (Object.keys(patch).length > 0) {
            const { error } = await supabase.from("characters").update(patch).eq("id", input.id).select("id").single();
            if (error) throw error;
          }
          return loadCharacter(supabase, input.id);
        },
      }),
      apiDelete({
        name: "deleteCharacter",
        input: z.object({ id: z.uuid() }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data: assets, error: assetsError } = await supabase
            .from("character_assets")
            .select("storage_path")
            .eq("character_id", input.id);
          if (assetsError) throw assetsError;
          const { error } = await supabase.from("characters").delete().eq("id", input.id).select("id").single();
          if (error) throw error;
          await removeFiles(
            supabase,
            assets.map((a) => a.storage_path),
          );
          return { ok: true };
        },
      }),
    ),
  },
});
