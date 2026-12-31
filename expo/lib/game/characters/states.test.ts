import { describe, expect, test } from "bun:test";

import { tethys7 } from "../cases/tethys7/case";
import { createGame, step } from "../engine/engine";
import type { Expression } from "../engine/types";
import { toPlayerView } from "../engine/view";
import { characterStateOf, EXPRESSION_STATE, pickAsset, type CastAsset } from "./states";

const url = (name: string) => `https://media.test/${name}`;
const asset = (state: string, kind: string): CastAsset => ({ state, kind, url: url(`${state}-${kind}`) });

describe("shown state", () => {
  test("no expression ever shows a character as lying or confused", () => {
    for (const expression of Object.keys(EXPRESSION_STATE) as Expression[]) {
      expect(["lying", "confused"]).not.toContain(characterStateOf(expression));
    }
  });

  test("a state the case names outright wins over the expression", () => {
    expect(characterStateOf("tense", "lying")).toBe("lying");
    expect(characterStateOf("tense")).toBe("nervous");
  });

  test("a stress signal alone does not show the character as lying", () => {
    let { state } = createGame(tethys7, "Teszt");
    // Ask every character every topic they offer wherever they stand, and watch what the view shows.
    let signals = 0;
    for (const npc of tethys7.npcs) {
      const at = npc.schedule[0];
      state = { ...state, location: at.location, minute: Math.max(state.minute, at.from) };
      state = step(tethys7, state, { type: "talk", npc: npc.id }).state;
      if (!state.interrogation) continue;
      for (const topic of npc.topics) {
        const before = state.stress.length;
        state = step(tethys7, state, { type: "ask", topic: topic.id }).state;
        if (state.stress.length > before) signals += 1;
        const shown = toPlayerView(tethys7, state).interrogation?.state;
        if (shown) expect(shown).not.toBe("lying");
        if (!state.interrogation) break;
      }
      if (state.interrogation) state = step(tethys7, state, { type: "leave" }).state;
    }
    expect(signals).toBeGreaterThan(0);
  });
});

describe("asset selection", () => {
  test("the matching state's portrait is used", () => {
    const shown = pickAsset([asset("neutral", "portrait"), asset("angry", "portrait")], "angry");
    expect(shown).toEqual({ kind: "portrait", url: url("angry-portrait"), poster: null, state: "angry" });
  });

  test("a state's loop wins over its portrait, which becomes the poster", () => {
    const shown = pickAsset([asset("afraid", "portrait"), asset("afraid", "loop")], "afraid");
    expect(shown).toEqual({ kind: "loop", url: url("afraid-loop"), poster: url("afraid-portrait"), state: "afraid" });
  });

  test("a missing state falls back to the neutral portrait, not to the idle loop", () => {
    const shown = pickAsset([asset("neutral", "portrait"), asset("neutral", "loop")], "lying");
    expect(shown).toEqual({ kind: "portrait", url: url("neutral-portrait"), poster: null, state: "neutral" });
  });

  test("neutral uses the idle loop when there is one", () => {
    const shown = pickAsset([asset("neutral", "portrait"), asset("neutral", "loop")], "neutral");
    expect(shown?.kind).toBe("loop");
    expect(shown?.poster).toBe(url("neutral-portrait"));
  });

  test("with no usable asset the caller gets nothing and draws its placeholder", () => {
    expect(pickAsset([], "angry")).toBeNull();
    expect(pickAsset([asset("angry", "portrait")], "neutral")).toBeNull();
    expect(pickAsset([asset("angry", "portrait")], "afraid")).toBeNull();
  });
});
