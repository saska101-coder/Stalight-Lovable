// Deterministic intent recognition: it only understands what the player wants. It never decides an outcome.
// A future AI recogniser can replace this module as long as it returns the same Intent.
import { availableTopics, evalCond, npcsHere } from "./engine";
import type { CaseFile, GameState, Intent } from "./types";

const MAP: Record<string, string> = { á: "a", é: "e", í: "i", ó: "o", ö: "o", ő: "o", ú: "u", ü: "u", ű: "u" };

/** Lower-case, Hungarian diacritics folded, punctuation dropped (":" and "-" kept for times and codes). */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[áéíóöőúüű]/g, (c) => MAP[c] ?? c)
    .replace(/[^a-z0-9:\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const hasAny = (n: string, stems: string[]) => stems.some((s) => n.includes(s));
const score = (n: string, keywords: string[]) => keywords.reduce((sum, k) => sum + (n.includes(k) ? k.length : 0), 0);

function best<T>(n: string, items: T[], keywords: (item: T) => string[]): T | undefined {
  let top: T | undefined;
  let topScore = 0;
  for (const item of items) {
    const s = score(n, keywords(item));
    if (s > topScore) {
      top = item;
      topScore = s;
    }
  }
  return top;
}

const TALK = ["beszel", "kerdez", "kihallgat", "megszolit", "szolok", "faggat"];
const TRAVEL = ["megy", "menj", "utaz", "indul", "setal", "atmegy", "vissza", "elmegy", "benez"];
const PRESENT = ["mutat", "ele tesz", "ele rak", "atad", "szembesit", "lerak"];
const PRESSURE = ["fenyeget", "megfelemlit", "hazudik", "hazudsz", "hazug", "ordit", "kiabal", "idiota", "hulye", "letartoztat", "borton", "rairjeszt"];
const EMPATHY = ["megnyugtat", "megiger", "nem jelent", "egyutterz", "megert", "sajnal", "nem lesz baj", "ne felj", "nyugodj", "biztat"];
const LEAVE = ["viszlat", "elkoszon", "elbucsu", "befejez", "tavoz", "otthagy", "koszonom ennyi", "ennyi volt"];
const ONE_MORE = ["meg egy kerdes", "csak meg egy", "utolso kerdes", "meg valami"];
const LOOK = ["korulnez", "szetnez", "hol vagyok", "mit latok", "korbenez"];
const WAIT = ["var", "idot toltok", "ulok"];

export function parse(file: CaseFile, state: GameState, raw: string): Intent {
  const n = normalize(raw);
  if (!n) return { type: "unknown", text: raw };
  const owned = file.clues.filter((c) => state.clues.includes(c.id));
  const clue = best(n, owned, (c) => c.keywords);
  const deduction = state.deductions.find((d) => n.includes(d.toLowerCase()));
  const evidenceId = clue?.id ?? deduction;

  if (state.interrogation) {
    const topics = availableTopics(file, state, state.interrogation.npc);
    const topic = best(n, topics, (t) => t.keywords);
    if (hasAny(n, ONE_MORE)) return topic ? { type: "oneMore", topic: topic.id, evidence: evidenceId } : { type: "unknown", text: raw };
    if (hasAny(n, LEAVE)) return { type: "leave" };
    if (hasAny(n, PRESENT) && evidenceId) return { type: "present", ids: [evidenceId] };
    if (hasAny(n, PRESSURE)) return { type: "pressure" };
    if (hasAny(n, EMPATHY)) return { type: "empathy" };
    if (topic) return { type: "ask", topic: topic.id };
    if (evidenceId) return { type: "present", ids: [evidenceId] };
  }

  if (hasAny(n, WAIT)) {
    const until = /(\d{1,2})[:.](\d{2})/.exec(n) ?? /(\d{1,2}) ?oraig/.exec(n);
    if (until) {
      const target = Number(until[1]) * 60 + Number(until[2] && until[2].length === 2 ? until[2] : 0);
      const now = state.minute % 1440;
      return { type: "wait", minutes: ((target - now + 1440) % 1440) || 1440 };
    }
    const amount = /(\d+) ?(ora|perc)/.exec(n);
    if (amount) return { type: "wait", minutes: Number(amount[1]) * (amount[2] === "ora" ? 60 : 1) };
    if (/\bvar/.test(n)) return { type: "wait", minutes: 60 };
  }
  if (hasAny(n, LOOK)) return { type: "look" };

  const here = npcsHere(file, state);
  const npc = best(n, here, (p) => p.keywords);
  const places = file.locations.filter((l) => evalCond(state, l.available) && l.id !== state.location);
  const place = best(n, places, (l) => l.keywords);
  const current = file.locations.find((l) => l.id === state.location);
  const action = best(n, (current?.actions ?? []).filter((a) => evalCond(state, a.available)), (a) => a.keywords);

  if (npc && hasAny(n, TALK)) return { type: "talk", npc: npc.id };
  if (place && hasAny(n, TRAVEL)) return { type: "travel", to: place.id };
  if (action) return { type: "action", id: action.id };
  if (npc) return { type: "talk", npc: npc.id };
  if (place) return { type: "travel", to: place.id };
  return { type: "unknown", text: raw };
}
