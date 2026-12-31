import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { AssetKind, assetProblem, CharacterState, EXTENSIONS } from "@/lib/api-schemas/character";
import { apiError, apiHandlers, apiPost } from "@/lib/api-route";
import { MEDIA_BUCKET, requireAdmin } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/character-asset-uploads")({
  server: {
    handlers: apiHandlers(
      apiPost({
        name: "createCharacterAssetUpload",
        summary: "Checks a file's type and size, then hands out a one-time upload slot in the private bucket.",
        input: z.object({
          characterId: z.uuid(),
          state: CharacterState,
          kind: AssetKind,
          mimeType: z.string().max(100),
          sizeBytes: z.number().int(),
        }),
        output: z.object({ path: z.string(), token: z.string() }),
        handler: async ({ input, supabase, userId }) => {
          await requireAdmin(supabase, userId);
          const problem = assetProblem(input.kind, input.mimeType, input.sizeBytes);
          if (problem === "type") throw apiError(400, "File type not allowed");
          if (problem) throw apiError(400, problem === "size" ? "File too large" : "File is empty");
          const { error: missing } = await supabase.from("characters").select("id").eq("id", input.characterId).single();
          if (missing) throw missing;
          const path = `${input.characterId}/${input.state}-${input.kind}-${crypto.randomUUID()}.${EXTENSIONS[input.mimeType]}`;
          const { data, error } = await supabase.storage.from(MEDIA_BUCKET).createSignedUploadUrl(path);
          if (error) throw error;
          return { path: data.path, token: data.token };
        },
      }),
    ),
  },
});
