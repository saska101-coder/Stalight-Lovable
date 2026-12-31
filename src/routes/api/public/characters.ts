import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { Character, CharacterFields } from "@/lib/api-schemas/character";
import { apiGet, apiHandlers, apiPost } from "@/lib/api-route";
import { loadCharacter, loadCharacters, requireAdmin } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/characters")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "listCharacters",
        summary: "Every character record, for the admin's Character Studio.",
        output: z.object({ characters: z.array(Character) }),
        handler: async ({ supabase, userId }) => {
          await requireAdmin(supabase, userId);
          return { characters: await loadCharacters(supabase) };
        },
      }),
      apiPost({
        name: "createCharacter",
        input: z.object({ name: CharacterFields.name }),
        output: Character,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const { data: last, error: lastError } = await supabase
            .from("characters")
            .select("sort_order")
            .order("sort_order", { ascending: false })
            .limit(1)
            .maybeSingle();
          if (lastError) throw lastError;
          const { data, error } = await supabase
            .from("characters")
            .insert({ name: input.name, sort_order: (last?.sort_order ?? 0) + 1 })
            .select("id")
            .single();
          if (error) throw error;
          return loadCharacter(supabase, data.id);
        },
      }),
    ),
  },
});
