import { createFileRoute } from "@tanstack/react-router";
import { z } from "zod/v4";

import { apiGet, apiHandlers } from "@/lib/api-route";
import { isAdmin } from "@/lib/characters.server";

export const Route = createFileRoute("/api/public/me")({
  server: {
    handlers: apiHandlers(
      apiGet({
        name: "getMe",
        summary: "Who is signed in, and whether they may open the Character Studio.",
        output: z.object({ email: z.string(), isAdmin: z.boolean() }),
        handler: async ({ supabase, userId, getUser }) => {
          const user = await getUser();
          return { email: user.email, isAdmin: await isAdmin(supabase, userId) };
        },
      }),
    ),
  },
});
