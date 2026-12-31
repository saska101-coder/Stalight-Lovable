import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Character, RelationshipFields } from "@/lib/api-schemas/character";
import { apiDelete, apiHandlers, apiPatch, withoutUndefined } from "@/lib/api-route";
import { loadCharacter, requireAdmin } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/character-relationships/$id")({
  server: {
    handlers: apiHandlers(
      apiPatch({
        name: "updateCharacterRelationship",
        input: z.object({ id: z.uuid(), kind: RelationshipFields.kind.optional(), notes: RelationshipFields.notes.optional() }),
        output: Character,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const patch = withoutUndefined({ kind: input.kind, notes: input.notes });
          const query = supabase.from("character_relationships");
          const { data, error } = await (Object.keys(patch).length > 0
            ? query.update(patch).eq("id", input.id).select("from_character_id").single()
            : query.select("from_character_id").eq("id", input.id).single());
          if (error) throw error;
          return loadCharacter(supabase, data.from_character_id);
        },
      }),
      apiDelete({
        name: "deleteCharacterRelationship",
        input: z.object({ id: z.uuid() }),
        output: Character,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data, error } = await supabase
            .from("character_relationships")
            .delete()
            .eq("id", input.id)
            .select("from_character_id")
            .single();
          if (error) throw error;
          return loadCharacter(supabase, data.from_character_id);
        },
      }),
    ),
  },
});
