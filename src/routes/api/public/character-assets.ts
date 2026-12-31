import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AssetKind, assetProblem, Character, CharacterState } from "@/lib/api-schemas/character";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { loadCharacter, MEDIA_BUCKET, removeFiles, requireAdmin } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/character-assets")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "saveCharacterAsset",
        summary: "Records an uploaded file as the portrait or loop of one state, replacing the previous one.",
        input: z.object({ characterId: z.uuid(), state: CharacterState, kind: AssetKind, path: z.string().max(300) }),
        output: Character,
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const prefix = `${input.characterId}/`;
          const fileName = input.path.slice(prefix.length);
          if (!input.path.startsWith(`${prefix}${input.state}-${input.kind}-`) || fileName.includes("/")) {
            throw apiError(400, "Upload does not belong to this slot");
          }
          // What was really stored decides, not what the phone said it would send.
          const { data: found, error: listError } = await supabase.storage
            .from(MEDIA_BUCKET)
            .list(input.characterId, { search: fileName, limit: 10 });
          if (listError) throw listError;
          const file = found.find((f) => f.name === fileName);
          if (!file) throw apiError(400, "Upload not found");
          const mimeType = String(file.metadata?.["mimetype"] ?? "");
          const sizeBytes = Number(file.metadata?.["size"] ?? 0);
          const problem = assetProblem(input.kind, mimeType, sizeBytes);
          if (problem) {
            await removeFiles(supabase, [input.path]);
            throw apiError(400, problem === "type" ? "File type not allowed" : problem === "size" ? "File too large" : "File is empty");
          }

          const { data: previous, error: previousError } = await supabase
            .from("character_assets")
            .select("storage_path")
            .eq("character_id", input.characterId)
            .eq("state", input.state)
            .eq("kind", input.kind)
            .maybeSingle();
          if (previousError) throw previousError;
          const { error } = await supabase.from("character_assets").upsert(
            {
              character_id: input.characterId,
              state: input.state,
              kind: input.kind,
              storage_path: input.path,
              mime_type: mimeType,
              size_bytes: sizeBytes,
              is_active: true,
            },
            { onConflict: "character_id,state,kind" },
          );
          if (error) {
            await removeFiles(supabase, [input.path]);
            throw error;
          }
          if (previous && previous.storage_path !== input.path) await removeFiles(supabase, [previous.storage_path]);
          return loadCharacter(supabase, input.characterId);
        },
      }),
    ),
  },
});
