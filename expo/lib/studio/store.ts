// The Character Studio's records, shared by its list and edit screens.
import { useSyncExternalStore } from "react";

import { ApiError, listCharacters, type ListCharactersOutput } from "@/lib/api.gen";
import { BackendUnavailableError } from "@/lib/lovable-api";

export type StudioCharacter = ListCharactersOutput["characters"][number];
export type StudioAsset = StudioCharacter["assets"][number];

type State = { status: "idle" | "loading" | "ready" | "error"; characters: StudioCharacter[]; problem: string | null };

let state: State = { status: "idle", characters: [], problem: null };
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  listeners.forEach((l) => l());
};

/** A failure in the admin's own words; never a status code or a server message. */
export function problemText(error: unknown): string {
  if (error instanceof BackendUnavailableError) return "A szerver ebben a nézetben nem érhető el.";
  if (error instanceof ApiError) {
    if (error.status === 401) return "Lejárt a bejelentkezés. Jelentkezz be újra.";
    if (error.status === 403) return "Ehhez admin jogosultság kell.";
    if (error.status === 404) return "Ez a tétel már nem létezik.";
    if (error.status === 409) return "Ilyen már van. Válassz másikat.";
  }
  return "Nem sikerült. Ellenőrizd a kapcsolatot, és próbáld újra.";
}

export async function loadStudio(): Promise<void> {
  set({ ...state, status: state.status === "ready" ? "ready" : "loading", problem: null });
  try {
    const { characters } = await listCharacters();
    set({ status: "ready", characters, problem: null });
  } catch (error) {
    set({ status: "error", characters: state.characters, problem: problemText(error) });
  }
}

export function putCharacter(character: StudioCharacter): void {
  const exists = state.characters.some((c) => c.id === character.id);
  set({
    ...state,
    characters: exists ? state.characters.map((c) => (c.id === character.id ? character : c)) : [...state.characters, character],
  });
}

export function dropCharacter(id: string): void {
  set({
    ...state,
    characters: state.characters
      .filter((c) => c.id !== id)
      .map((c) => ({ ...c, relationships: c.relationships.filter((r) => r.toCharacterId !== id) })),
  });
}

export function setCharacters(characters: StudioCharacter[]): void {
  set({ ...state, characters });
}

export function resetStudio(): void {
  set({ status: "idle", characters: [], problem: null });
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export function useStudio(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => state,
  );
}
