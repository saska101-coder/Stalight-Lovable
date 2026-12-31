// lovable-skill: expo-backend-api@14. Generated from src/routes/api/public/ by `bun run gen:api`; do not edit.
import { api, setTokenProvider } from "./lovable-api";
import { getAccessToken } from "./api-auth";

export { ApiError } from "./lovable-api";

setTokenProvider(getAccessToken);

// An enum value in a response that this build was not generated with reaches screens as this literal.
export const UNKNOWN_ENUM_VALUE = "__unknown__";

interface EnumShape {
  enum?: unknown[];
  props?: Record<string, EnumShape>;
  items?: EnumShape;
  anyOf?: Record<string, EnumShape>;
}

function _knownEnums(value: unknown, shape: EnumShape): unknown {
  if (shape.enum) return shape.enum.includes(value) ? value : UNKNOWN_ENUM_VALUE;
  if (shape.anyOf) {
    const branch = shape.anyOf[value === null ? "null" : Array.isArray(value) ? "array" : typeof value];
    return branch ? _knownEnums(value, branch) : value;
  }
  if (Array.isArray(value)) {
    const items = shape.items;
    return items ? value.map((item) => _knownEnums(item, items)) : value;
  }
  if (value !== null && typeof value === "object" && shape.props) {
    const record = value as Record<string, unknown>;
    for (const [key, prop] of Object.entries(shape.props)) {
      if (Object.prototype.hasOwnProperty.call(record, key)) record[key] = _knownEnums(record[key], prop);
    }
  }
  return value;
}

export interface CreateCharacterInput {
  name: string;
}
export interface CreateCharacterOutput {
  id: string;
  gameKey: string | null;
  name: string;
  rankJob: string;
  gameplayRole: string;
  description: string;
  storyNotes: string;
  isActive: boolean;
  sortOrder: number;
  assets: {
    id: string;
    state:
      "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
    kind: "portrait" | "loop" | "__unknown__";
    mimeType: string;
    sizeBytes: number;
    isActive: boolean;
    url: string | null;
  }[];
  relationships: {
    id: string;
    toCharacterId: string;
    kind: string;
    notes: string;
  }[];
}
export function createCharacter(input: CreateCharacterInput): Promise<CreateCharacterOutput> {
  return api.post<CreateCharacterOutput>(`/api/public/characters`, input).then((data) => _knownEnums(data, {"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}) as CreateCharacterOutput);
}

export interface CreateCharacterAssetUploadInput {
  characterId: string;
  state: "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted";
  kind: "portrait" | "loop";
  mimeType: string;
  sizeBytes: number;
}
export interface CreateCharacterAssetUploadOutput {
  path: string;
  token: string;
}
/** Checks a file's type and size, then hands out a one-time upload slot in the private bucket. */
export function createCharacterAssetUpload(input: CreateCharacterAssetUploadInput): Promise<CreateCharacterAssetUploadOutput> {
  return api.post<CreateCharacterAssetUploadOutput>(`/api/public/character-asset-uploads`, input);
}

export interface CreateCharacterRelationshipInput {
  fromCharacterId: string;
  toCharacterId: string;
  kind: string;
  notes?: string;
}
export interface CreateCharacterRelationshipOutput {
  id: string;
  gameKey: string | null;
  name: string;
  rankJob: string;
  gameplayRole: string;
  description: string;
  storyNotes: string;
  isActive: boolean;
  sortOrder: number;
  assets: {
    id: string;
    state:
      "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
    kind: "portrait" | "loop" | "__unknown__";
    mimeType: string;
    sizeBytes: number;
    isActive: boolean;
    url: string | null;
  }[];
  relationships: {
    id: string;
    toCharacterId: string;
    kind: string;
    notes: string;
  }[];
}
export function createCharacterRelationship(input: CreateCharacterRelationshipInput): Promise<CreateCharacterRelationshipOutput> {
  return api.post<CreateCharacterRelationshipOutput>(`/api/public/character-relationships`, input).then((data) => _knownEnums(data, {"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}) as CreateCharacterRelationshipOutput);
}

export interface DeleteCharacterInput {
  id: string;
}
export interface DeleteCharacterOutput {
  ok: boolean;
}
export function deleteCharacter(input: DeleteCharacterInput): Promise<DeleteCharacterOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteCharacterOutput>(`/api/public/characters/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest)));
}

export interface DeleteCharacterAssetInput {
  id: string;
}
export interface DeleteCharacterAssetOutput {
  id: string;
  gameKey: string | null;
  name: string;
  rankJob: string;
  gameplayRole: string;
  description: string;
  storyNotes: string;
  isActive: boolean;
  sortOrder: number;
  assets: {
    id: string;
    state:
      "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
    kind: "portrait" | "loop" | "__unknown__";
    mimeType: string;
    sizeBytes: number;
    isActive: boolean;
    url: string | null;
  }[];
  relationships: {
    id: string;
    toCharacterId: string;
    kind: string;
    notes: string;
  }[];
}
export function deleteCharacterAsset(input: DeleteCharacterAssetInput): Promise<DeleteCharacterAssetOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteCharacterAssetOutput>(`/api/public/character-assets/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}) as DeleteCharacterAssetOutput);
}

export interface DeleteCharacterRelationshipInput {
  id: string;
}
export interface DeleteCharacterRelationshipOutput {
  id: string;
  gameKey: string | null;
  name: string;
  rankJob: string;
  gameplayRole: string;
  description: string;
  storyNotes: string;
  isActive: boolean;
  sortOrder: number;
  assets: {
    id: string;
    state:
      "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
    kind: "portrait" | "loop" | "__unknown__";
    mimeType: string;
    sizeBytes: number;
    isActive: boolean;
    url: string | null;
  }[];
  relationships: {
    id: string;
    toCharacterId: string;
    kind: string;
    notes: string;
  }[];
}
export function deleteCharacterRelationship(input: DeleteCharacterRelationshipInput): Promise<DeleteCharacterRelationshipOutput> {
  const { id, ...rest } = input;
  return api.delete<DeleteCharacterRelationshipOutput>(`/api/public/character-relationships/${encodeURIComponent(String(id))}` + "?input=" + encodeURIComponent(JSON.stringify(rest))).then((data) => _knownEnums(data, {"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}) as DeleteCharacterRelationshipOutput);
}

export interface GetGameCastOutput {
  cast: {
    gameKey: string;
    assets: {
      state:
        "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
      kind: "portrait" | "loop" | "__unknown__";
      url: string;
    }[];
  }[];
}
/** The active visual assets of active characters, keyed by their in-game id. Media is private: row-level security returns an empty cast to anyone who is not an admin. */
export function getGameCast(): Promise<GetGameCastOutput> {
  return api.get<GetGameCastOutput>(`/api/public/game-cast`).then((data) => _knownEnums(data, {"props":{"cast":{"items":{"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}}}}) as GetGameCastOutput);
}

export interface GetMeOutput {
  email: string;
  isAdmin: boolean;
}
/** Who is signed in, and whether they may open the Character Studio. */
export function getMe(): Promise<GetMeOutput> {
  return api.get<GetMeOutput>(`/api/public/me`);
}

export interface ListCharactersOutput {
  characters: {
    id: string;
    gameKey: string | null;
    name: string;
    rankJob: string;
    gameplayRole: string;
    description: string;
    storyNotes: string;
    isActive: boolean;
    sortOrder: number;
    assets: {
      id: string;
      state:
        "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
      kind: "portrait" | "loop" | "__unknown__";
      mimeType: string;
      sizeBytes: number;
      isActive: boolean;
      url: string | null;
    }[];
    relationships: {
      id: string;
      toCharacterId: string;
      kind: string;
      notes: string;
    }[];
  }[];
}
/** Every character record, for the admin's Character Studio. */
export function listCharacters(): Promise<ListCharactersOutput> {
  return api.get<ListCharactersOutput>(`/api/public/characters`).then((data) => _knownEnums(data, {"props":{"characters":{"items":{"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}}}}) as ListCharactersOutput);
}

export interface ReorderCharactersInput {
  /**
   * @minItems 1
   * @maxItems 500
   */
  ids: string[];
}
export interface ReorderCharactersOutput {
  ok: boolean;
}
/** Stores the display order: the first id comes first. */
export function reorderCharacters(input: ReorderCharactersInput): Promise<ReorderCharactersOutput> {
  return api.post<ReorderCharactersOutput>(`/api/public/character-order`, input);
}

export interface SaveCharacterAssetInput {
  characterId: string;
  state: "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted";
  kind: "portrait" | "loop";
  path: string;
}
export interface SaveCharacterAssetOutput {
  id: string;
  gameKey: string | null;
  name: string;
  rankJob: string;
  gameplayRole: string;
  description: string;
  storyNotes: string;
  isActive: boolean;
  sortOrder: number;
  assets: {
    id: string;
    state:
      "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
    kind: "portrait" | "loop" | "__unknown__";
    mimeType: string;
    sizeBytes: number;
    isActive: boolean;
    url: string | null;
  }[];
  relationships: {
    id: string;
    toCharacterId: string;
    kind: string;
    notes: string;
  }[];
}
/** Records an uploaded file as the portrait or loop of one state, replacing the previous one. */
export function saveCharacterAsset(input: SaveCharacterAssetInput): Promise<SaveCharacterAssetOutput> {
  return api.post<SaveCharacterAssetOutput>(`/api/public/character-assets`, input).then((data) => _knownEnums(data, {"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}) as SaveCharacterAssetOutput);
}

export interface UpdateCharacterInput {
  id: string;
  name?: string;
  rankJob?: string;
  gameplayRole?: string;
  description?: string;
  storyNotes?: string;
  isActive?: boolean;
  gameKey?: string | null;
}
export interface UpdateCharacterOutput {
  id: string;
  gameKey: string | null;
  name: string;
  rankJob: string;
  gameplayRole: string;
  description: string;
  storyNotes: string;
  isActive: boolean;
  sortOrder: number;
  assets: {
    id: string;
    state:
      "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
    kind: "portrait" | "loop" | "__unknown__";
    mimeType: string;
    sizeBytes: number;
    isActive: boolean;
    url: string | null;
  }[];
  relationships: {
    id: string;
    toCharacterId: string;
    kind: string;
    notes: string;
  }[];
}
export function updateCharacter(input: UpdateCharacterInput): Promise<UpdateCharacterOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateCharacterOutput>(`/api/public/characters/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}) as UpdateCharacterOutput);
}

export interface UpdateCharacterAssetInput {
  id: string;
  isActive: boolean;
}
export interface UpdateCharacterAssetOutput {
  id: string;
  gameKey: string | null;
  name: string;
  rankJob: string;
  gameplayRole: string;
  description: string;
  storyNotes: string;
  isActive: boolean;
  sortOrder: number;
  assets: {
    id: string;
    state:
      "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
    kind: "portrait" | "loop" | "__unknown__";
    mimeType: string;
    sizeBytes: number;
    isActive: boolean;
    url: string | null;
  }[];
  relationships: {
    id: string;
    toCharacterId: string;
    kind: string;
    notes: string;
  }[];
}
/** Switches one asset on or off for in-game use. */
export function updateCharacterAsset(input: UpdateCharacterAssetInput): Promise<UpdateCharacterAssetOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateCharacterAssetOutput>(`/api/public/character-assets/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}) as UpdateCharacterAssetOutput);
}

export interface UpdateCharacterRelationshipInput {
  id: string;
  kind?: string;
  notes?: string;
}
export interface UpdateCharacterRelationshipOutput {
  id: string;
  gameKey: string | null;
  name: string;
  rankJob: string;
  gameplayRole: string;
  description: string;
  storyNotes: string;
  isActive: boolean;
  sortOrder: number;
  assets: {
    id: string;
    state:
      "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted" | "__unknown__";
    kind: "portrait" | "loop" | "__unknown__";
    mimeType: string;
    sizeBytes: number;
    isActive: boolean;
    url: string | null;
  }[];
  relationships: {
    id: string;
    toCharacterId: string;
    kind: string;
    notes: string;
  }[];
}
export function updateCharacterRelationship(input: UpdateCharacterRelationshipInput): Promise<UpdateCharacterRelationshipOutput> {
  const { id, ...rest } = input;
  return api.patch<UpdateCharacterRelationshipOutput>(`/api/public/character-relationships/${encodeURIComponent(String(id))}`, rest).then((data) => _knownEnums(data, {"props":{"assets":{"items":{"props":{"state":{"enum":["neutral","nervous","angry","afraid","lying","confused","cooperative","exhausted"]},"kind":{"enum":["portrait","loop"]}}}}}}) as UpdateCharacterRelationshipOutput);
}
