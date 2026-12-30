// The one doorway between screens and the engine. Screens send intents or free text and get back
// the new saved state, the player view and the beats. They never import a case file.
import { tethys7 } from "./cases/tethys7/case";
import { createGame, step } from "./engine/engine";
import { parse } from "./engine/parser";
import type { Beat, CaseFile, GameState, Intent } from "./engine/types";
import { toPlayerView, type PlayerView } from "./engine/view";

const cases: Record<string, CaseFile> = { [tethys7.id]: tethys7 };
export const FIRST_CASE_ID = tethys7.id;

export type Turn = { state: GameState; view: PlayerView; beats: Beat[] };

function fileOf(caseId: string): CaseFile {
  const file = cases[caseId];
  if (!file) throw new Error(`Unknown case: ${caseId}`);
  return file;
}

export function startCase(caseId: string, playerName: string): Turn {
  const file = fileOf(caseId);
  const { state, beats } = createGame(file, playerName);
  return { state, view: toPlayerView(file, state), beats };
}

export function viewOf(state: GameState): PlayerView {
  return toPlayerView(fileOf(state.caseId), state);
}

export function act(state: GameState, intent: Intent): Turn {
  const file = fileOf(state.caseId);
  const result = step(file, state, intent);
  return { state: result.state, view: toPlayerView(file, result.state), beats: result.beats };
}

export function actOnText(state: GameState, text: string): Turn {
  return act(state, parse(fileOf(state.caseId), state, text));
}

/** The fixed style line of a character, for a narrator's tone. Carries no case fact. */
export function styleOf(state: GameState, npcId: string | undefined): string | undefined {
  return fileOf(state.caseId).npcs.find((n) => n.id === npcId)?.style;
}
