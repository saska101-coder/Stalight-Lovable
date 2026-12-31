// The Character Studio's contract with the phone app. Imports no server module.
import { z } from "zod/v4";

/** The deterministic states an in-game character can be shown in. Neutral is the fallback for all of them. */
export const CHARACTER_STATES = [
  "neutral",
  "nervous",
  "angry",
  "afraid",
  "lying",
  "confused",
  "cooperative",
  "exhausted",
] as const;
export const CharacterState = z.enum(CHARACTER_STATES);
export type CharacterStateValue = (typeof CHARACTER_STATES)[number];

export const AssetKind = z.enum(["portrait", "loop"]);
export type AssetKindValue = z.infer<typeof AssetKind>;

const MB = 1024 * 1024;
/** What each kind of asset may be. The private bucket enforces the same types and the larger size. */
export const ASSET_RULES: Record<AssetKindValue, { mimeTypes: readonly string[]; maxBytes: number }> = {
  portrait: { mimeTypes: ["image/png", "image/jpeg", "image/webp"], maxBytes: 8 * MB },
  loop: { mimeTypes: ["video/mp4", "video/quicktime"], maxBytes: 30 * MB },
};
export const EXTENSIONS: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/quicktime": "mov",
};

/** Why a file is refused, or null when it is acceptable. */
export function assetProblem(kind: AssetKindValue, mimeType: string, sizeBytes: number): "type" | "size" | "empty" | null {
  const rule = ASSET_RULES[kind];
  if (!rule.mimeTypes.includes(mimeType)) return "type";
  if (sizeBytes <= 0) return "empty";
  if (sizeBytes > rule.maxBytes) return "size";
  return null;
}

export const CharacterAsset = z.object({
  id: z.uuid(),
  state: CharacterState,
  kind: AssetKind,
  mimeType: z.string(),
  sizeBytes: z.number(),
  isActive: z.boolean(),
  /** A short-lived private link; null when the file could not be signed. */
  url: z.string().nullable(),
});

export const CharacterRelationship = z.object({
  id: z.uuid(),
  toCharacterId: z.uuid(),
  kind: z.string(),
  notes: z.string(),
});

export const Character = z.object({
  id: z.uuid(),
  gameKey: z.string().nullable(),
  name: z.string(),
  rankJob: z.string(),
  gameplayRole: z.string(),
  description: z.string(),
  storyNotes: z.string(),
  isActive: z.boolean(),
  sortOrder: z.number(),
  assets: z.array(CharacterAsset),
  relationships: z.array(CharacterRelationship),
});

const short = z.string().trim().max(200);
const long = z.string().trim().max(20000);
export const CharacterFields = {
  name: z.string().trim().min(1).max(120),
  rankJob: short,
  gameplayRole: short,
  description: long,
  storyNotes: long,
  isActive: z.boolean(),
  /** The id of the matching character in a case file, e.g. "mara". */
  gameKey: z
    .string()
    .trim()
    .regex(/^[a-z0-9_-]{1,40}$/)
    .nullable(),
};

export const RelationshipFields = {
  kind: z.string().trim().min(1).max(80),
  notes: z.string().trim().max(2000),
};
