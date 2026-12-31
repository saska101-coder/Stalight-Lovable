// The deterministic engine: it alone decides what is true, what is found and what a question costs.
// Pure functions over plain data. No React, no storage, no network, no randomness.
import type {
  Beat,
  CaseFile,
  CharacterState,
  ClaimRule,
  Cond,
  Effects,
  Expression,
  GameState,
  Intent,
  Location,
  Npc,
  Response,
  StepResult,
  Topic,
} from "./types";

export const DAY = 1440;
export const CROSSCHECK_MAX = 3;
export const CROSSCHECK_MINUTES = 20;
export const CROSSCHECK_REFILL_MINUTES = 16 * 60;
export const INTERROGATION_MINUTES = 20;
export const SLEEP_MINUTES = 450;
/** Fatigue per hour awake: on shift (08–18) and in overtime. Starting values from the design doc, tuned down. */
export const FATIGUE_SHIFT = 4;
export const FATIGUE_OVERTIME = 7;
export const FATIGUE_TIRED = 80;

export function createGame(file: CaseFile, playerName: string): StepResult {
  const state: GameState = {
    version: 1,
    caseId: file.id,
    playerName: playerName.trim() || "Hadnagy",
    minute: file.startMinute,
    fatigue: 0,
    location: file.startLocation,
    clues: [],
    deductions: [],
    flags: [],
    notes: [],
    lostClues: [],
    firedEvents: [],
    npcs: Object.fromEntries(
      file.npcs.map((n) => [
        n.id,
        { patience: n.patience, trust: n.trust, asked: {}, shown: [], closed: false, stressed: [], oneMoreDay: null },
      ]),
    ),
    interrogation: null,
    stress: [],
    crosscheck: { attempts: CROSSCHECK_MAX, lastRefill: file.startMinute, history: {} },
    accusationsLeft: file.accusation.maxAttempts,
    ending: null,
  };
  const beats: Beat[] = file.intro.map((text) => ({ kind: "narration", text }));
  beats.push({ kind: "thought", text: "Egy aláírás. Előtte azért megnézem azt a zsilipet." });
  return { state, beats };
}

export const dayOf = (minute: number) => Math.floor(minute / DAY) + 1;
export const minuteOfDay = (minute: number) => ((minute % DAY) + DAY) % DAY;

function inWindow(mod: number, from: number, to: number): boolean {
  return from <= to ? mod >= from && mod < to : mod >= from || mod < to;
}

export function evalCond(state: GameState, cond: Cond | undefined): boolean {
  if (!cond) return true;
  if ("has" in cond) return state.clues.includes(cond.has) || state.deductions.includes(cond.has) || state.flags.includes(cond.has);
  if ("any" in cond) return cond.any.some((c) => evalCond(state, c));
  if ("all" in cond) return cond.all.every((c) => evalCond(state, c));
  if ("not" in cond) return !evalCond(state, cond.not);
  if ("trust" in cond) return (state.npcs[cond.trust.npc]?.trust ?? 0) >= cond.trust.atLeast;
  return state.minute < cond.beforeMinute;
}

export function npcsHere(file: CaseFile, state: GameState): Npc[] {
  const mod = minuteOfDay(state.minute);
  return file.npcs.filter((n) => n.schedule.some((s) => s.location === state.location && inWindow(mod, s.from, s.to)));
}

export function isOpen(loc: Location, minute: number): boolean {
  return !loc.open || inWindow(minuteOfDay(minute), loc.open.from, loc.open.to);
}

export function availableTopics(file: CaseFile, state: GameState, npcId: string): Topic[] {
  const npc = file.npcs.find((n) => n.id === npcId);
  return npc ? npc.topics.filter((t) => evalCond(state, t.available)) : [];
}

/** A deduction stands for the clues it was made from, wherever evidence is presented or attached. */
export function expandEvidence(file: CaseFile, ids: string[]): string[] {
  const out = new Set<string>();
  for (const id of ids) {
    const combo = file.crosscheck.find((c) => c.deduction.id === id);
    if (combo) combo.clues.forEach((c) => out.add(c));
    else out.add(id);
  }
  return [...out];
}

const owns = (state: GameState, id: string) => state.clues.includes(id) || state.deductions.includes(id);

function clone(state: GameState): GameState {
  return JSON.parse(JSON.stringify(state)) as GameState;
}

function applyEffects(file: CaseFile, state: GameState, fx: Effects, beats: Beat[], npcId?: string) {
  for (const f of fx.setFlags ?? []) if (!state.flags.includes(f)) state.flags.push(f);
  for (const n of fx.notes ?? []) if (!state.notes.includes(n) && file.notes[n]) state.notes.push(n);
  if (fx.trust && npcId) {
    const s = state.npcs[npcId];
    s.trust = Math.max(0, Math.min(3, s.trust + fx.trust));
  }
  for (const id of fx.grantClues ?? []) {
    if (state.clues.includes(id) || state.lostClues.includes(id)) continue;
    const clue = file.clues.find((c) => c.id === id);
    if (!clue) continue;
    state.clues.push(id);
    beats.push({ kind: "evidence", text: `Új nyom a füzetben: ${clue.title}`, refId: id });
  }
}

function fatigueRate(minute: number): number {
  const mod = minuteOfDay(minute);
  return mod >= 8 * 60 && mod < 18 * 60 ? FATIGUE_SHIFT : FATIGUE_OVERTIME;
}

function advance(file: CaseFile, state: GameState, minutes: number, beats: Beat[], asleep = false) {
  for (let i = 0; i < minutes; i++) {
    if (state.ending) return;
    state.minute += 1;
    if (!asleep) state.fatigue = Math.min(100, state.fatigue + fatigueRate(state.minute) / 60);
    for (const ev of file.worldEvents) {
      if (state.minute < ev.atMinute || state.firedEvents.includes(ev.id)) continue;
      state.firedEvents.push(ev.id);
      for (const f of ev.setFlags ?? []) if (!state.flags.includes(f)) state.flags.push(f);
      for (const c of ev.losesClues ?? []) if (!state.clues.includes(c) && !state.lostClues.includes(c)) state.lostClues.push(c);
      if (!ev.silent && ev.text) beats.push({ kind: "system", text: ev.text });
    }
    if (state.minute - state.crosscheck.lastRefill >= CROSSCHECK_REFILL_MINUTES) {
      state.crosscheck.attempts = Math.max(state.crosscheck.attempts, CROSSCHECK_MAX);
      state.crosscheck.lastRefill = state.minute;
    }
    if (state.minute >= file.deadlineMinute) {
      state.ending = "timeout";
      state.interrogation = null;
      return;
    }
    if (!asleep && state.fatigue >= 100) {
      state.interrogation = null;
      beats.push({
        kind: "narration",
        text: "A szemed lecsukódik. Nem döntés volt. Ott alszol el, ahol vagy, a kalapod az arcodra csúszik.",
      });
      sleep(file, state, beats);
      beats.push({ kind: "narration", text: "Merev nyakkal ébredsz. Órák teltek el." });
      return;
    }
  }
}

function sleep(file: CaseFile, state: GameState, beats: Beat[]) {
  advance(file, state, SLEEP_MINUTES, beats, true);
  state.fatigue = 0;
  state.crosscheck.attempts = Math.max(state.crosscheck.attempts, CROSSCHECK_MAX);
  state.crosscheck.lastRefill = state.minute;
}

function extraCost(state: GameState, npcId: string): number {
  let extra = 0;
  if (state.fatigue > FATIGUE_TIRED) extra += 1;
  if (state.npcs[npcId].oneMoreDay === dayOf(state.minute)) extra += 1;
  return extra;
}

function spendPatience(state: GameState, npc: Npc, cost: number, beats: Beat[]) {
  const s = state.npcs[npc.id];
  s.patience = Math.max(0, s.patience - cost);
  if (s.patience === 0 && state.interrogation) {
    beats.push({ kind: "speech", speaker: npc.id, speakerName: npc.name, text: npc.outOfPatienceLine, expression: "closed" });
    state.interrogation.expression = "closed";
    state.interrogation.characterState = undefined;
    if (state.interrogation.oneMoreUsed) state.interrogation = null;
    else state.interrogation.closing = true;
  }
}

function speak(state: GameState, npc: Npc, text: string, beats: Beat[], expression?: Expression, characterState?: CharacterState) {
  setShown(state, expression, characterState);
  beats.push({ kind: "speech", speaker: npc.id, speakerName: npc.name, text, expression: expression ?? state.interrogation?.expression });
}

/** A line that sets an expression or names a state replaces how the character is shown; any other line leaves it. */
function setShown(state: GameState, expression?: Expression, characterState?: CharacterState) {
  if (!state.interrogation || (!expression && !characterState)) return;
  if (expression) state.interrogation.expression = expression;
  state.interrogation.characterState = characterState;
}

function pickResponse(state: GameState, responses: Response[]): { index: number; response: Response } {
  const index = responses.findIndex((r) => evalCond(state, r.when));
  const at = index < 0 ? responses.length - 1 : index;
  return { index: at, response: responses[at] };
}

function answerTopic(file: CaseFile, state: GameState, npc: Npc, topic: Topic, beats: Beat[]): { repeated: boolean } {
  const s = state.npcs[npc.id];
  const { index, response } = pickResponse(state, topic.responses);
  if (s.asked[topic.id] === index) {
    speak(state, npc, npc.repeatLine, beats, "irritated");
    return { repeated: true };
  }
  s.asked[topic.id] = index;
  speak(state, npc, response.text, beats, response.expression, response.characterState);
  if (topic.stress && !s.stressed.includes(topic.id)) {
    s.stressed.push(topic.id);
    state.stress.push({ npc: npc.id, topic: topic.id, text: topic.stress, minute: state.minute });
    beats.push({ kind: "stress", text: topic.stress, speaker: npc.id, speakerName: npc.name });
  }
  applyEffects(file, state, response, beats, npc.id);
  return { repeated: false };
}

/** Shows clues to the NPC under interrogation. Returns how many had been shown before. */
function showEvidence(file: CaseFile, state: GameState, npc: Npc, ids: string[], beats: Beat[]): number {
  const s = state.npcs[npc.id];
  let stale = 0;
  for (const id of expandEvidence(file, ids)) {
    if (s.shown.includes(id)) {
      stale += 1;
      speak(state, npc, npc.alreadyShownLine, beats);
      continue;
    }
    s.shown.push(id);
    const flag = `shown.${npc.id}.${id}`;
    if (!state.flags.includes(flag)) state.flags.push(flag);
    const reactions = npc.present[id];
    if (!reactions) {
      speak(state, npc, npc.presentDefault, beats);
      continue;
    }
    const { response } = pickResponse(state, reactions);
    speak(state, npc, response.text, beats, response.expression, response.characterState);
    applyEffects(file, state, response, beats, npc.id);
  }
  return stale;
}

function endInterrogation(state: GameState, npc: Npc, beats: Beat[], say = true) {
  if (say && state.npcs[npc.id].patience > 0) speak(state, npc, npc.farewell, beats);
  state.interrogation = null;
}

function describeHere(file: CaseFile, state: GameState, beats: Beat[]) {
  const loc = file.locations.find((l) => l.id === state.location);
  if (!loc) return;
  beats.push({ kind: "narration", text: loc.description });
  const here = npcsHere(file, state);
  if (here.length) beats.push({ kind: "system", text: `Itt van: ${here.map((n) => `${n.name} (${n.role})`).join(", ")}.` });
}

function meets(rule: ClaimRule, answer: string, evidence: string[]): boolean {
  if (answer !== rule.answer) return false;
  if (rule.evidenceAll && !rule.evidenceAll.every((e) => evidence.includes(e))) return false;
  if (rule.evidenceAny && !rule.evidenceAny.some((e) => evidence.includes(e))) return false;
  return true;
}

const clarify = (text: string): Beat => ({ kind: "clarify", text });

export function step(file: CaseFile, prev: GameState, intent: Intent): StepResult {
  if (prev.ending) return { state: prev, beats: [] };
  const state = clone(prev);
  const beats: Beat[] = [];
  const talking = state.interrogation ? file.npcs.find((n) => n.id === state.interrogation?.npc) : undefined;

  switch (intent.type) {
    case "unknown":
      beats.push(clarify("Ez nem világos. Mit teszel pontosan? Az alábbi lehetőségek most kéznél vannak."));
      break;

    case "look":
      describeHere(file, state, beats);
      break;

    case "travel": {
      const loc = file.locations.find((l) => l.id === intent.to);
      if (!loc || !evalCond(state, loc.available)) {
        beats.push(clarify("Ilyen helyről még nem tudsz az állomáson."));
        break;
      }
      if (loc.id === state.location) {
        beats.push(clarify("Már itt vagy."));
        break;
      }
      if (!isOpen(loc, state.minute + loc.travelMinutes)) {
        beats.push({ kind: "narration", text: loc.closedText ?? "Zárva." });
        break;
      }
      if (talking) endInterrogation(state, talking, beats);
      advance(file, state, loc.travelMinutes, beats);
      if (state.ending) break;
      state.location = loc.id;
      beats.push({ kind: "system", text: loc.name });
      describeHere(file, state, beats);
      break;
    }

    case "wait": {
      const minutes = Math.max(5, Math.min(12 * 60, Math.round(intent.minutes)));
      if (talking) endInterrogation(state, talking, beats);
      beats.push({ kind: "narration", text: "Vársz. Az állomás órája nem siet, és nem is áll meg." });
      advance(file, state, minutes, beats);
      if (!state.ending) describeHere(file, state, beats);
      break;
    }

    case "action": {
      const loc = file.locations.find((l) => l.id === state.location);
      const action = loc?.actions.find((a) => a.id === intent.id);
      if (!loc || !action || !evalCond(state, action.available)) {
        beats.push(clarify("Ezt itt és most nem tudod megtenni."));
        break;
      }
      if (talking) endInterrogation(state, talking, beats);
      const outcome = action.outcomes.find((o) => evalCond(state, o.when)) ?? action.outcomes[action.outcomes.length - 1];
      if (action.sleep) {
        beats.push({ kind: "narration", text: outcome.text });
        sleep(file, state, beats);
        break;
      }
      advance(file, state, action.minutes, beats);
      if (state.ending) break;
      beats.push({ kind: "narration", text: outcome.text });
      applyEffects(file, state, outcome, beats);
      break;
    }

    case "talk": {
      const npc = npcsHere(file, state).find((n) => n.id === intent.npc);
      if (!npc) {
        beats.push(clarify("Ő most nincs itt."));
        break;
      }
      if (talking?.id === npc.id) break;
      if (talking) endInterrogation(state, talking, beats);
      const s = state.npcs[npc.id];
      if (s.closed || s.patience <= 0) {
        beats.push({ kind: "narration", text: npc.refusesLine });
        break;
      }
      advance(file, state, INTERROGATION_MINUTES, beats);
      if (state.ending) break;
      state.interrogation = { npc: npc.id, oneMoreUsed: false, closing: false, expression: "neutral" };
      speak(state, npc, npc.greeting, beats, "neutral");
      break;
    }

    case "ask": {
      if (!talking || state.interrogation?.closing) {
        beats.push(clarify(talking ? "Már csak egy utolsó kérdésre van módod, vagy elköszönsz." : "Előbb szólíts meg valakit."));
        break;
      }
      const topic = availableTopics(file, state, talking.id).find((t) => t.id === intent.topic);
      if (!topic) {
        beats.push(clarify("Erről most nem tudsz mit kérdezni tőle."));
        break;
      }
      const extra = extraCost(state, talking.id);
      const { repeated } = answerTopic(file, state, talking, topic, beats);
      spendPatience(state, talking, (repeated ? 2 : 1) + extra, beats);
      break;
    }

    case "pressure": {
      if (!talking || state.interrogation?.closing) {
        beats.push(clarify("Nincs kire nyomást gyakorolnod."));
        break;
      }
      const extra = extraCost(state, talking.id);
      const s = state.npcs[talking.id];
      s.trust = Math.max(0, s.trust - 1);
      speak(state, talking, talking.pressureLine, beats, "irritated");
      spendPatience(state, talking, 2 + extra, beats);
      break;
    }

    case "empathy": {
      if (!talking || state.interrogation?.closing) {
        beats.push(clarify("Nincs kihez szólnod."));
        break;
      }
      const extra = extraCost(state, talking.id);
      const e = talking.empathy;
      if (e && evalCond(state, e.when) && !state.flags.includes(e.flag)) {
        state.flags.push(e.flag);
        beats.push({ kind: "narration", text: e.text });
        setShown(state, e.expression, e.characterState);
        applyEffects(file, state, e, beats, talking.id);
      } else {
        speak(state, talking, talking.empathyDefault, beats);
      }
      spendPatience(state, talking, 1 + extra, beats);
      break;
    }

    case "present": {
      const ids = intent.ids.filter((id) => owns(state, id));
      if (!talking || state.interrogation?.closing || ids.length === 0) {
        beats.push(clarify(talking ? "Ezt most nem tudod elé tenni." : "Nincs kinek megmutatnod. Előbb szólíts meg valakit."));
        break;
      }
      const extra = extraCost(state, talking.id);
      const stale = showEvidence(file, state, talking, ids, beats);
      // New evidence costs nothing; showing the same thing again is a repeated question.
      if (stale > 0) spendPatience(state, talking, stale * (1 + extra), beats);
      break;
    }

    case "oneMore": {
      if (!talking || !state.interrogation || state.interrogation.oneMoreUsed) {
        beats.push(clarify("Erre most nincs alkalom."));
        break;
      }
      const topic = availableTopics(file, state, talking.id).find((t) => t.id === intent.topic);
      if (!topic) {
        beats.push(clarify("Válaszd ki, mire kérdezel rá utoljára."));
        break;
      }
      const s = state.npcs[talking.id];
      state.interrogation.oneMoreUsed = true;
      const evidence = intent.evidence && owns(state, intent.evidence) ? expandEvidence(file, [intent.evidence]) : [];
      const strong =
        topic.oneMore && s.stressed.includes(topic.id) && topic.oneMore.evidenceAny.some((e) => evidence.includes(e));
      if (strong && topic.oneMore) {
        for (const id of evidence) {
          if (!s.shown.includes(id)) s.shown.push(id);
          const flag = `shown.${talking.id}.${id}`;
          if (!state.flags.includes(flag)) state.flags.push(flag);
        }
        setShown(state, topic.oneMore.expression ?? "shaken", topic.oneMore.characterState);
        beats.push({
          kind: "speech",
          speaker: talking.id,
          speakerName: talking.name,
          text: topic.oneMore.text,
          expression: state.interrogation.expression,
        });
        applyEffects(file, state, topic.oneMore, beats, talking.id);
      } else {
        beats.push({ kind: "narration", text: "Már a kalapodért nyúlsz, amikor megállsz. – Ja, és csak még egy kérdés." });
        if (evidence.length) showEvidence(file, state, talking, evidence, beats);
        answerTopic(file, state, talking, topic, beats);
      }
      s.oneMoreDay = dayOf(state.minute);
      beats.push({ kind: "narration", text: "Megemeled a kalapod, és kimész. A beszélgetésnek vége." });
      state.interrogation = null;
      break;
    }

    case "leave":
      if (talking) endInterrogation(state, talking, beats);
      else beats.push(clarify("Most nem beszélsz senkivel."));
      break;

    case "crosscheck": {
      const ids = [...new Set(intent.ids)].filter((id) => owns(state, id)).sort();
      if (ids.length < 2 || ids.length > 3) {
        beats.push(clarify("Két vagy három bejegyzést tegyél egymás mellé."));
        break;
      }
      const key = ids.join("+");
      const known = state.crosscheck.history[key];
      const combo = file.crosscheck.find((c) => c.clues.length === ids.length && c.clues.every((x) => ids.includes(x)));
      const near = !combo && ids.length === 3 && file.crosscheck.some((c) => c.clues.every((x) => ids.includes(x)));
      if (known) {
        // The same selection again costs nothing: the Lieutenant already thought it through.
        beats.push({ kind: "system", text: "Ezt egyszer már végiggondoltad." });
        if (known === "match" && combo) beats.push({ kind: "deduction", text: combo.deduction.text, refId: combo.deduction.id });
        else beats.push({ kind: "thought", text: known === "near" ? file.crosscheckTexts.near : file.crosscheckTexts.none });
        break;
      }
      if (state.crosscheck.attempts <= 0) {
        beats.push({ kind: "thought", text: file.crosscheckTexts.noAttempts });
        break;
      }
      state.crosscheck.attempts -= 1;
      advance(file, state, CROSSCHECK_MINUTES, beats);
      if (state.ending) break;
      if (combo) {
        state.crosscheck.history[key] = "match";
        if (!state.deductions.includes(combo.deduction.id)) state.deductions.push(combo.deduction.id);
        beats.push({ kind: "thought", text: combo.deduction.thought });
        beats.push({ kind: "deduction", text: combo.deduction.text, refId: combo.deduction.id });
      } else {
        state.crosscheck.history[key] = near ? "near" : "none";
        beats.push({ kind: "thought", text: near ? file.crosscheckTexts.near : file.crosscheckTexts.none });
      }
      break;
    }

    case "accuse": {
      if (state.accusationsLeft <= 0) break;
      const { claims } = intent;
      const ev = {
        who: intent.evidence.who.filter((id) => owns(state, id)),
        how: intent.evidence.how.filter((id) => owns(state, id)),
        why: intent.evidence.why.filter((id) => owns(state, id)),
      };
      const optionOk = (list: { id: string; available?: Cond }[], id: string) =>
        list.some((o) => o.id === id && evalCond(state, o.available));
      const a = file.accusation;
      if (
        !optionOk(a.who, claims.who) ||
        !optionOk(a.how, claims.how) ||
        !optionOk(a.why, claims.why) ||
        !ev.who.length ||
        !ev.how.length ||
        !ev.why.length
      ) {
        beats.push(clarify("A vádhoz három állítás kell, és mindegyik mellé legalább egy bizonyíték a füzetből."));
        break;
      }
      if (talking) endInterrogation(state, talking, beats, false);
      beats.push({ kind: "narration", text: "Leteszed a vádat Okafor asztalára. Három állítás, mellettük a bizonyítékok." });
      // The three claims are judged together; the result never says which one failed.
      const fits =
        meets(a.rules.who, claims.who, expandEvidence(file, ev.who)) &&
        meets(a.rules.how, claims.how, expandEvidence(file, ev.how)) &&
        meets(a.rules.why, claims.why, expandEvidence(file, ev.why));
      state.accusationsLeft -= 1;
      if (fits) {
        beats.push({ kind: "system", text: a.fits });
        state.ending = "solved";
        break;
      }
      beats.push({ kind: "system", text: a.doesNotFit });
      if (state.accusationsLeft <= 0) {
        state.ending = "failed";
        break;
      }
      const accused = file.npcs.find((n) => n.id === claims.who);
      if (accused) {
        state.npcs[accused.id].closed = true;
        beats.push({ kind: "narration", text: accused.lawyerLine });
      }
      beats.push({ kind: "thought", text: "Még egy lehetőségem maradt. Utána Okafor elveszi az ügyet." });
      break;
    }
  }

  return { state, beats };
}
