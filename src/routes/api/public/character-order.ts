import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiHandlers, apiPost } from "@/lib/api-route";
import { requireAdmin } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/character-order")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "reorderCharacters",
        summary: "Stores the display order: the first id comes first.",
        input: z.object({ ids: z.array(z.uuid()).min(1).max(500) }),
        output: z.object({ ok: z.boolean() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const results = await Promise.all(
            input.ids.map((id, index) => supabase.from("characters").update({ sort_order: index + 1 }).eq("id", id)),
          );
          const failed = results.find((r) => r.error);
          if (failed?.error) throw failed.error;
          return { ok: true };
        },
      }),
    ),
  },
});
