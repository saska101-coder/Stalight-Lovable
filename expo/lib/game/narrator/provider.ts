// The narrator turns what the engine decided into the lines the player reads.
// It receives beats the engine has already approved, and only those: it cannot see the case file,
// so it has nothing to invent evidence, names or outcomes from.
import type { Beat } from "../engine/types";

export type Line = Beat & { id: string };

export type NarrationContext = {
  /** Where and when, for tone only. */
  place: string;
  location: string;
  clock: string;
  /** The speaking character's fixed style description, when a character speaks. */
  style?: string;
};

export interface NarratorProvider {
  readonly id: string;
  /**
   * Returns the text for each beat, in order. An implementation may rephrase `beat.text`
   * but must not add a fact, a name or a result that is not in it.
   */
  narrate(beats: Beat[], context: NarrationContext): Promise<string[]>;
}

/** Prints the engine's own wording. No network, no key, fully deterministic. */
export const scriptedNarrator: NarratorProvider = {
  id: "scripted",
  narrate: async (beats) => beats.map((b) => b.text),
};

// To connect an AI narrator later (Claude or another model), implement NarratorProvider in a new file,
// call the model from a server so the key never ships in the app, and pass it to GameProvider.
// The engine and the case file stay untouched.
