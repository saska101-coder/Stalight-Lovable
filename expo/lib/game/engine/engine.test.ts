import { describe, expect, test } from "bun:test";

import { tethys7 as file } from "../cases/tethys7/case";
import { createGame, step } from "./engine";
import { parse } from "./parser";
import type { GameState, Intent } from "./types";
import { clockOf, toPlayerView } from "./view";

const start = () => createGame(file, "Teszt").state;
const run = (state: GameState, ...intents: Intent[]) => intents.reduce((s, i) => step(file, s, i).state, state);
const go = (to: string): Intent => ({ type: "travel", to });
const act = (id: string): Intent => ({ type: "action", id });
const ask = (topic: string): Intent => ({ type: "ask", topic });
const show = (...ids: string[]): Intent => ({ type: "present", ids });

/** Day 1 morning: telemetry, container, Kess's notes, terminal buffer. */
const morning = () =>
  run(start(), go("airlock4"), act("telemetry"), act("container"), go("kess_quarters"), act("search"), go("terminal_m2"), act("buffer"));

describe("evidence gates", () => {
  test("the M-2 terminal is unknown until the telemetry (N1) is found", () => {
    const s = run(start(), go("terminal_m2"));
    expect(s.location).toBe("ship");
    expect(toPlayerView(file, s).destinations.some((d) => d.id === "terminal_m2")).toBe(false);
    const s2 = run(start(), go("airlock4"), act("telemetry"), go("terminal_m2"), act("buffer"));
    expect(s2.clues).toEqual(["N1", "N2"]);
  });

  test("finance records need Okafor's authorisation, which needs N1", () => {
    const s = run(start(), go("security"), { type: "talk", npc: "okafor" }, ask("kess"));
    expect(s.flags).not.toContain("finance_auth");
    const s2 = run(start(), go("airlock4"), act("telemetry"), go("security"), { type: "talk", npc: "okafor" }, show("N1"), go("finance"), act("transfers"));
    expect(s2.clues).toContain("N6");
  });

  test("the locker needs a warrant", () => {
    const s = run(morning(), go("workshop"), act("locker"));
    expect(s.clues).not.toContain("N7");
    const s2 = run(morning(), go("security"), { type: "talk", npc: "okafor" }, show("N2"), go("workshop"), act("locker"));
    expect(s2.clues).toContain("N7");
  });

  test("Juno only testifies with trust 2 or when shown N2", () => {
    let s = run(start(), go("drone_bay"), { type: "wait", minutes: 12 * 60 }, { type: "wait", minutes: 2 * 60 }, { type: "talk", npc: "juno" }, ask("latott"));
    expect(s.interrogation?.npc).toBe("juno");
    expect(s.clues).not.toContain("N5");
    s = run(s, ask("muszak"), { type: "empathy" }, ask("latott"));
    expect(s.npcs.juno.trust).toBe(2);
    expect(s.clues).toContain("N5");
  });

  test("the world moves on: the container leaves on day 2 at 06:00 and the buffer is wiped at 20:00", () => {
    let s = run(start(), go("airlock4"), act("telemetry"));
    s = run(s, { type: "wait", minutes: 12 * 60 }, { type: "wait", minutes: 12 * 60 }, go("airlock4"), act("container"));
    expect(s.clues).not.toContain("N8");
    expect(s.lostClues).toContain("N8");
    s = run(s, { type: "wait", minutes: 12 * 60 }, go("ship"), act("sleep"), go("terminal_m2"), act("buffer"));
    expect(s.clues).not.toContain("N2");
  });
});

describe("patience", () => {
  const withMara = () => run(start(), go("workshop"), { type: "talk", npc: "mara" });

  test("every character starts with 6", () => {
    for (const n of file.npcs) expect(n.patience).toBe(6);
  });

  test("an ordinary question costs 1, a repeated one 2, pressure 2", () => {
    let s = run(withMara(), ask("hiba"));
    expect(s.npcs.mara.patience).toBe(5);
    s = run(s, ask("hiba"));
    expect(s.npcs.mara.patience).toBe(3);
    s = run(s, { type: "pressure" });
    expect(s.npcs.mara.patience).toBe(1);
    expect(s.npcs.mara.trust).toBe(0);
  });

  test("presenting new evidence costs nothing; showing it again does", () => {
    let s = run(morning(), go("workshop"), { type: "talk", npc: "mara" }, show("N2"), show("N3"));
    expect(s.npcs.mara.patience).toBe(6);
    s = run(s, show("N2"));
    expect(s.npcs.mara.patience).toBe(5);
  });

  test("at zero the character stops cooperating", () => {
    let s = run(withMara(), { type: "pressure" }, { type: "pressure" }, { type: "pressure" });
    expect(s.npcs.mara.patience).toBe(0);
    s = run(s, ask("kess"));
    expect(s.npcs.mara.asked.kess).toBeUndefined();
    s = run(s, { type: "leave" }, { type: "talk", npc: "mara" });
    expect(s.interrogation).toBeNull();
  });
});

describe("abilities", () => {
  test("a stress signal reports a fact and never a reason or a verdict", () => {
    for (const npc of file.npcs)
      for (const t of npc.topics)
        if (t.stress) expect(t.stress.toLowerCase()).not.toMatch(/hazud|bűnös|mert |titkol|fél,/);
    const s = run(start(), go("workshop"), { type: "talk", npc: "mara" }, ask("este"));
    expect(s.stress[0].text).toBe("Pulzus megugrott a 21:50-es időpontnál.");
    // Innocent people are stressed too.
    expect(file.npcs.find((n) => n.id === "reyhe")?.topics.some((t) => t.stress)).toBe(true);
  });

  test("One More Question: once, free, stronger with evidence on a stressed topic, then the interrogation ends", () => {
    let s = run(morning(), go("workshop"), { type: "talk", npc: "mara" }, ask("este"));
    const before = s.npcs.mara.patience;
    s = run(s, { type: "oneMore", topic: "este", evidence: "N2" });
    expect(s.npcs.mara.patience).toBe(before);
    expect(s.flags).toContain("mara_login");
    expect(s.interrogation).toBeNull();
    // Later that day each question costs one more.
    s = run(s, { type: "talk", npc: "mara" }, ask("hiba"));
    expect(s.npcs.mara.patience).toBe(before - 2);
  });

  test("One More Question without the stress mark gives no stronger reaction", () => {
    const s = run(morning(), go("workshop"), { type: "talk", npc: "mara" }, { type: "oneMore", topic: "este", evidence: "N2" });
    expect(s.flags).not.toContain("mara_login");
  });

  test("Crosscheck: a match makes a deduction; every attempt costs one use and 20 minutes", () => {
    const s0 = morning();
    const r = step(file, s0, { type: "crosscheck", ids: ["N2", "N1"] });
    expect(r.state.deductions).toEqual(["K1"]);
    expect(r.state.crosscheck.attempts).toBe(2);
    expect(r.state.minute - s0.minute).toBe(20);
    const miss = step(file, r.state, { type: "crosscheck", ids: ["N3", "N2"] });
    expect(miss.state.deductions).toEqual(["K1"]);
    expect(miss.state.crosscheck.attempts).toBe(1);
    expect(miss.state.minute - r.state.minute).toBe(20);
    expect(miss.beats.at(-1)?.text).toBe(file.crosscheckTexts.none);
  });

  test("Crosscheck: one superfluous clue is 'close' and does not say which", () => {
    const r = step(file, morning(), { type: "crosscheck", ids: ["N1", "N2", "N3"] });
    expect(r.state.deductions).toEqual([]);
    expect(r.beats.at(-1)?.text).toBe(file.crosscheckTexts.near);
    expect(r.beats.at(-1)?.text).not.toMatch(/N\d/);
  });

  test("Crosscheck: the same selection again is free; with no uses left nothing happens", () => {
    let s = run(morning(), { type: "crosscheck", ids: ["N1", "N3"] });
    const again = step(file, s, { type: "crosscheck", ids: ["N3", "N1"] });
    expect(again.state.crosscheck.attempts).toBe(s.crosscheck.attempts);
    expect(again.state.minute).toBe(s.minute);
    s = run(s, { type: "crosscheck", ids: ["N2", "N3"] }, { type: "crosscheck", ids: ["N2", "N8"] });
    expect(s.crosscheck.attempts).toBe(0);
    const out = step(file, s, { type: "crosscheck", ids: ["N1", "N2"] });
    expect(out.state.deductions).toEqual([]);
  });
});

describe("accusation", () => {
  const right = { who: "mara", how: "retesz_kiiktatas_m2", why: "zsarolas_csempeszet" };
  const accuse = (claims: typeof right, evidence: { who: string[]; how: string[]; why: string[] }): Intent => ({ type: "accuse", claims, evidence });

  test("who, how and why with supporting evidence: everything fits", () => {
    const r = step(file, morning(), accuse(right, { who: ["N2"], how: ["N1", "N2"], why: ["N3"] }));
    expect(r.state.ending).toBe("solved");
    expect(r.beats.some((b) => b.text === "Minden stimmel.")).toBe(true);
  });

  test("a deduction counts as the clues it was made from", () => {
    const s = run(morning(), { type: "crosscheck", ids: ["N1", "N2"] });
    expect(step(file, s, accuse(right, { who: ["K1"], how: ["K1"], why: ["N3"] })).state.ending).toBe("solved");
  });

  test("the right name without the right evidence is rejected, and the answer never says which part failed", () => {
    const wrongs = [
      accuse(right, { who: ["N3"], how: ["N1", "N2"], why: ["N3"] }),
      accuse(right, { who: ["N2"], how: ["N2"], why: ["N3"] }),
      accuse(right, { who: ["N2"], how: ["N1", "N2"], why: ["N8"] }),
      accuse({ ...right, who: "reyhe" }, { who: ["N2"], how: ["N1", "N2"], why: ["N3"] }),
      accuse({ ...right, why: "birsag" }, { who: ["N2"], how: ["N1", "N2"], why: ["N3"] }),
    ];
    const texts = wrongs.map((w) => {
      const r = step(file, morning(), w);
      expect(r.state.ending).toBeNull();
      expect(r.state.accusationsLeft).toBe(1);
      return r.beats.filter((b) => b.kind === "system").map((b) => b.text).join("|");
    });
    expect(new Set(texts)).toEqual(new Set(["Valami nem áll össze."]));
  });

  test("at most two attempts: the second wrong one ends the case, the first closes the accused", () => {
    const wrong = accuse({ ...right, who: "reyhe" }, { who: ["N1"], how: ["N1"], why: ["N3"] });
    const first = step(file, morning(), wrong).state;
    expect(first.npcs.reyhe.closed).toBe(true);
    const second = step(file, first, wrong).state;
    expect(second.ending).toBe("failed");
    expect(step(file, second, accuse(right, { who: ["N2"], how: ["N1", "N2"], why: ["N3"] })).state.ending).toBe("failed");
  });

  test("a claim with no evidence attached is not an accusation and costs no attempt", () => {
    const r = step(file, morning(), accuse(right, { who: ["N2"], how: [], why: ["N3"] }));
    expect(r.state.accusationsLeft).toBe(2);
  });
});

describe("time", () => {
  test("Okafor closes the case at 18:00 on the third day", () => {
    let s = start();
    for (let i = 0; i < 12 && !s.ending; i++) s = run(s, { type: "wait", minutes: 12 * 60 });
    expect(s.ending).toBe("timeout");
    expect(s.minute).toBe(file.deadlineMinute);
    expect(clockOf(s.minute)).toBe("18:00");
  });

  test("sleep clears fatigue and refills Crosscheck", () => {
    let s = run(morning(), { type: "crosscheck", ids: ["N1", "N3"] }, go("ship"));
    expect(s.fatigue).toBeGreaterThan(0);
    s = run(s, act("sleep"));
    expect(s.fatigue).toBe(0);
    expect(s.crosscheck.attempts).toBe(3);
  });
});

describe("what the player's device sees", () => {
  test("the view of a new game names no clue, no gate and no answer", () => {
    const json = JSON.stringify(toPlayerView(file, start()));
    for (const clue of file.clues) expect(json).not.toContain(clue.description);
    for (const c of file.crosscheck) expect(json).not.toContain(c.deduction.text);
    expect(json).not.toContain("retesz_kiiktatas_m2");
    expect(json).not.toContain("zsarolas_csempeszet");
    expect(json).not.toContain("M-2");
  });
});

describe("parser", () => {
  test("understands plain Hungarian and asks for clarification otherwise", () => {
    const s = start();
    expect(parse(file, s, "Elmegyek a 4-es zsiliphez")).toEqual({ type: "travel", to: "airlock4" });
    expect(parse(file, s, "Lefekszem aludni")).toEqual({ type: "action", id: "sleep" });
    expect(parse(file, s, "Várok 2 órát")).toEqual({ type: "wait", minutes: 120 });
    expect(parse(file, s, "táncolok egyet")).toEqual({ type: "unknown", text: "táncolok egyet" });
    const lock = run(s, go("airlock4"));
    expect(parse(file, lock, "Megvizsgálom a zsilip rendszereit")).toEqual({ type: "action", id: "telemetry" });
    expect(parse(file, lock, "átnézem a C-118 konténert")).toEqual({ type: "action", id: "container" });
    const mara = run(morning(), go("workshop"), { type: "talk", npc: "mara" });
    expect(parse(file, mara, "Hol volt 21:50-kor?")).toEqual({ type: "ask", topic: "este" });
    expect(parse(file, mara, "Megmutatom neki a terminálpuffert")).toEqual({ type: "present", ids: ["N2"] });
    expect(parse(file, mara, "Megfenyegetem, hogy letartóztatom")).toEqual({ type: "pressure" });
    expect(parse(file, mara, "Csak még egy kérdés: ismerte Kesst?")).toEqual({ type: "oneMore", topic: "kess", evidence: undefined });
    expect(step(file, s, parse(file, s, "táncolok egyet")).beats[0].kind).toBe("clarify");
  });
});
