// Which state a character is shown in, and which uploaded asset draws it. Pure: no React, no network.
import type { CharacterState, Expression } from "../engine/types";

export const CHARACTER_STATES: readonly CharacterState[] = [
  "neutral",
  "nervous",
  "angry",
  "afraid",
  "lying",
  "confused",
  "cooperative",
  "exhausted",
];

export const STATE_LABEL: Record<CharacterState, string> = {
  neutral: "Semleges",
  nervous: "Ideges",
  angry: "Dühös",
  afraid: "Fél",
  lying: "Hazudik",
  confused: "Zavart",
  cooperative: "Együttműködő",
  exhausted: "Kimerült",
};

/**
 * The one table from the engine's expressions to shown states. Nothing maps to "lying" or "confused":
 * those appear only when a case line names them with `characterState`, i.e. when the story has established them.
 * The temple module's stress signal is not an input here at all.
 */
export const EXPRESSION_STATE: Record<Expression, CharacterState> = {
  neutral: "neutral",
  guarded: "neutral",
  tense: "nervous",
  shaken: "afraid",
  irritated: "angry",
  relieved: "cooperative",
  closed: "exhausted",
};

export function characterStateOf(expression: Expression, named?: CharacterState): CharacterState {
  return named ?? EXPRESSION_STATE[expression] ?? "neutral";
}

export type CastAsset = { state: string; kind: string; url: string };

export type ShownAsset = {
  kind: "portrait" | "loop";
  url: string;
  /** A still to show under a loop while it loads, or instead of it when video cannot play. */
  poster: string | null;
  /** The state actually drawn: the asked one, or "neutral" when the asked one has no asset. */
  state: CharacterState;
};

/**
 * Picks from a character's active assets. The asked state's loop wins over its portrait; a state with neither
 * falls back to the neutral portrait (then the neutral idle loop); with nothing at all the caller draws its placeholder.
 */
export function pickAsset(assets: readonly CastAsset[], state: CharacterState): ShownAsset | null {
  const find = (s: CharacterState, kind: "portrait" | "loop") => assets.find((a) => a.state === s && a.kind === kind)?.url ?? null;
  const neutralPortrait = find("neutral", "portrait");
  const loop = find(state, "loop");
  const portrait = find(state, "portrait");
  if (loop) return { kind: "loop", url: loop, poster: portrait ?? neutralPortrait, state };
  if (portrait) return { kind: "portrait", url: portrait, poster: null, state };
  if (state === "neutral") return null;
  if (neutralPortrait) return { kind: "portrait", url: neutralPortrait, poster: null, state: "neutral" };
  const idle = find("neutral", "loop");
  return idle ? { kind: "loop", url: idle, poster: null, state: "neutral" } : null;
}
