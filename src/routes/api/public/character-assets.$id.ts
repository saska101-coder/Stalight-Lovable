import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Character } from "@/lib/api-schemas/character";
import { apiDelete, apiHandlers, apiPatch } from "@/lib/api-route";
import { loadCharacter, removeFiles, requireAdmin } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/character-assets/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateCharacterAsset",
        summary: "Switches one asset on or off for in-game use.",
        input: z.object({ id: z.uuid(), isActive: z.boolean() }),
        output: Character,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data, error } = await supabase
            .from("character_assets")
            .update({ is_active: input.isActive })
            .eq("id", input.id)
            .select("character_id")
            .single();
          if (error) throw error;
          return loadCharacter(supabase, data.character_id);
        },
      }),
      apiDelete({
        name: "deleteCharacterAsset",
        input: z.object({ id: z.uuid() }),
        output: Character,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data, error } = await supabase
            .from("character_assets")
            .delete()
            .eq("id", input.id)
            .select("character_id, storage_path")
            .single();
          if (error) throw error;
          await removeFiles(supabase, [data.storage_path]);
          return loadCharacter(supabase, data.character_id);
        },
      }),
    ),
  },
});
