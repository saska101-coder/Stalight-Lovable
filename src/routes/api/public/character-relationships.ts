import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Character, RelationshipFields } from "@/lib/api-schemas/character";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { loadCharacter, requireAdmin } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/character-relationships")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createCharacterRelationship",
        input: z.object({
          fromCharacterId: z.uuid(),
          toCharacterId: z.uuid(),
          kind: RelationshipFields.kind,
          notes: RelationshipFields.notes.optional(),
        }),
        output: Character,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          if (input.fromCharacterId === input.toCharacterId) throw apiError(400, "A character cannot relate to itself");
          const { error } = await supabase.from("character_relationships").insert({
            from_character_id: input.fromCharacterId,
            to_character_id: input.toCharacterId,
            kind: input.kind,
            notes: input.notes ?? "",
          });
          if (error) throw error;
          return loadCharacter(supabase, input.fromCharacterId);
        },
      }),
    ),
  },
});
