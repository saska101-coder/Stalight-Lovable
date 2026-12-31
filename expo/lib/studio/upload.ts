// Picks a portrait or a loop from the device and stores it in the private media bucket.
// The same type and size rules are checked again on the server and by the bucket itself.
import { requireOptionalNativeModule } from "expo";
import { Platform } from "react-native";

import { supabase } from "@/integrations/supabase/client";
import { createCharacterAssetUpload, saveCharacterAsset } from "@/lib/api.gen";

import type { StudioCharacter } from "./store";

const MB = 1024 * 1024;
export const ASSET_RULES = {
  portrait: { mimeTypes: ["image/png", "image/jpeg", "image/webp"], maxBytes: 8 * MB, formats: "PNG, JPEG vagy WebP", limit: "8 MB" },
  loop: { mimeTypes: ["video/mp4", "video/quicktime"], maxBytes: 30 * MB, formats: "MP4 vagy MOV", limit: "30 MB" },
} as const;
export type AssetKind = keyof typeof ASSET_RULES;
export type AssetState = Parameters<typeof saveCharacterAsset>[0]["state"];

/** A refusal the admin can act on; its message is shown as it is. */
export class UploadProblem extends Error {}

const picker =
  Platform.OS === "web" || requireOptionalNativeModule("ExponentImagePicker")
    ? (require("expo-image-picker") as typeof import("expo-image-picker"))
    : null;

export const canPickFiles = !!picker;

/** Why a file cannot be used, or null. */
export function fileProblem(kind: AssetKind, mimeType: string, sizeBytes: number): string | null {
  const rule = ASSET_RULES[kind];
  if (!(rule.mimeTypes as readonly string[]).includes(mimeType)) {
    return kind === "portrait"
      ? `Ez a fájltípus nem használható. Portréhoz ${rule.formats} kép kell.`
      : `Ez a fájltípus nem használható. Animációhoz ${rule.formats} videó kell.`;
  }
  if (sizeBytes <= 0) return "A fájl üres vagy nem olvasható.";
  if (sizeBytes > rule.maxBytes) {
    return `A fájl túl nagy (${(sizeBytes / MB).toFixed(1).replace(".", ",")} MB). ${kind === "portrait" ? "Portré" : "Animáció"} legfeljebb ${rule.limit} lehet.`;
  }
  return null;
}

/**
 * Returns the updated character, or null when the admin closed the picker without choosing.
 * Throws UploadProblem for a refused file; anything else is a failed upload.
 */
export async function pickAndUpload(characterId: string, state: AssetState, kind: AssetKind): Promise<StudioCharacter | null> {
  if (!picker) throw new UploadProblem("A fájlválasztó ebben az alkalmazásverzióban még nincs benne. Frissítsd az alkalmazást.");
  const result = await picker.launchImageLibraryAsync({ mediaTypes: kind === "portrait" ? ["images"] : ["videos"], quality: 1 });
  const asset = result.canceled ? undefined : result.assets[0];
  if (!asset) return null;

  const file = (asset as { file?: Blob }).file;
  const mimeType = (file?.type || asset.mimeType || "").toLowerCase();
  const sizeBytes = file?.size ?? asset.fileSize ?? 0;
  const problem = fileProblem(kind, mimeType, sizeBytes);
  if (problem) throw new UploadProblem(problem);

  const slot = await createCharacterAssetUpload({ characterId, state, kind, mimeType, sizeBytes });
  let body: Blob | FormData;
  if (file) {
    body = file;
  } else {
    // A phone uploads straight from the file's location, without reading it into memory.
    body = new FormData();
    body.append("", { uri: asset.uri, name: slot.path.split("/").pop() ?? "upload", type: mimeType } as unknown as Blob);
  }
  const { error } = await supabase.storage.from("character-media").uploadToSignedUrl(slot.path, slot.token, body, { contentType: mimeType });
  if (error) throw new Error("upload failed");
  return saveCharacterAsset({ characterId, state, kind, path: slot.path });
}
