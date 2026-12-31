import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AssetKind, CharacterState } from "@/lib/api-schemas/character";
import { apiGet, apiHandlers } from "@/lib/api-route";
import { signPaths } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/game-cast")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getGameCast",
        summary:
          "The active visual assets of active characters, keyed by their in-game id. Media is private: row-level security returns an empty cast to anyone who is not an admin.",
        output: z.object({
          cast: z.array(
            z.object({
              gameKey: z.string(),
              assets: z.array(z.object({ state: CharacterState, kind: AssetKind, url: z.string() })),
            }),
          ),
        }),
        handler: async ({ supabase }) => {
          const { data: characters, error } = await supabase
            .from("characters")
            .select("id, game_key")
            .eq("is_active", true)
            .not("game_key", "is", null)
            .order("id")
            .limit(200);
          if (error) throw error;
          const cast: { gameKey: string; assets: { state: z.infer<typeof CharacterState>; kind: z.infer<typeof AssetKind>; url: string }[] }[] = [];
          for (let i = 0; i < characters.length; i += 40) {
            const chunk = characters.slice(i, i + 40);
            const { data: assets, error: assetsError } = await supabase
              .from("character_assets")
              .select("character_id, state, kind, storage_path")
              .eq("is_active", true)
              .in(
                "character_id",
                chunk.map((c) => c.id),
              );
            if (assetsError) throw assetsError;
            const urls = await signPaths(
              supabase,
              assets.map((a) => a.storage_path),
            );
            for (const character of chunk) {
              if (!character.game_key) continue;
              cast.push({
                gameKey: character.game_key,
                assets: assets
                  .filter((a) => a.character_id === character.id)
                  .flatMap((a) => {
                    const url = urls.get(a.storage_path);
                    return url ? [{ state: a.state, kind: a.kind, url }] : [];
                  }),
              });
            }
          }
          return { cast };
        },
      }),
    ),
  },
});
