// The engine's data model. Nothing here imports React or React Native, so a web client can reuse it.

/** A condition over what the investigation has established. `has` matches a clue, deduction or flag id. */
export type Cond =
  | { has: string }
  | { any: Cond[] }
  | { all: Cond[] }
  | { not: Cond }
  | { trust: { npc: string; atLeast: number } }
  | { beforeMinute: number };

export type Expression = "neutral" | "guarded" | "tense" | "shaken" | "irritated" | "relieved" | "closed";

/**
 * How a character is shown. The engine derives it from the expression a line sets; a case line may name it
 * outright with `characterState`. "lying" and "confused" exist only that way: a stress signal never implies them.
 */
export type CharacterState = "neutral" | "nervous" | "angry" | "afraid" | "lying" | "confused" | "cooperative" | "exhausted";

export type Effects = {
  setFlags?: string[];
  notes?: string[];
  grantClues?: string[];
  trust?: number;
};

export type Response = Effects & {
  when?: Cond;
  text: string;
  expression?: Expression;
  /** Names the shown state outright, for what the case has established (e.g. a lie the evidence has exposed). */
  characterState?: CharacterState;
};

export type Topic = {
  id: string;
  label: string;
  /** Normalised (lower-case, no diacritics) stems the parser looks for. */
  keywords: string[];
  available?: Cond;
  /** What the temple module reports the first time the topic comes up. A fact, never a reason. */
  stress?: string;
  /** First response whose condition holds is used; the last one has no condition. */
  responses: Response[];
  /** The stronger reaction "One More Question" draws out with the right evidence on a stressed topic. */
  oneMore?: Effects & { evidenceAny: string[]; text: string; expression?: Expression; characterState?: CharacterState };
};

export type Schedule = { from: number; to: number; location: string };

export type Npc = {
  id: string;
  name: string;
  role: string;
  initials: string;
  keywords: string[];
  style: string;
  patience: number;
  trust: number;
  schedule: Schedule[];
  greeting: string;
  farewell: string;
  repeatLine: string;
  pressureLine: string;
  outOfPatienceLine: string;
  refusesLine: string;
  lawyerLine: string;
  empathy?: Effects & { when?: Cond; flag: string; label: string; text: string; expression?: Expression; characterState?: CharacterState };
  empathyDefault: string;
  topics: Topic[];
  present: Record<string, Response[]>;
  presentDefault: string;
  alreadyShownLine: string;
};

export type ClueKind = "adat" | "tárgy" | "irat" | "vallomás";

export type Clue = {
  id: string;
  title: string;
  kind: ClueKind;
  description: string;
  keywords: string[];
};

export type LocationAction = {
  id: string;
  label: string;
  keywords: string[];
  minutes: number;
  available?: Cond;
  /** First outcome whose condition holds is used. */
  outcomes: (Effects & { when?: Cond; text: string })[];
  /** Sleeping resets fatigue and refills Crosscheck. */
  sleep?: boolean;
};

export type Location = {
  id: string;
  name: string;
  keywords: string[];
  motif: "ship" | "office" | "airlock" | "terminal" | "quarters" | "bar" | "dock" | "bay" | "records";
  description: string;
  travelMinutes: number;
  available?: Cond;
  /** Minutes of the day the place is open; closed places cannot be entered. */
  open?: { from: number; to: number };
  closedText?: string;
  actions: LocationAction[];
};

export type CrosscheckCombo = { id: string; clues: string[]; deduction: { id: string; text: string; thought: string } };

export type WorldEvent = {
  id: string;
  atMinute: number;
  /** Clues that can no longer be found once this fires. */
  losesClues?: string[];
  setFlags?: string[];
  text: string;
  /** The line is only shown if the Lieutenant could know about it. */
  silent?: boolean;
};

export type ClaimOption = { id: string; label: string; available?: Cond };

export type ClaimRule = { answer: string; evidenceAll?: string[]; evidenceAny?: string[] };

export type CaseFile = {
  id: string;
  title: string;
  subtitle: string;
  place: string;
  dateLabel: string;
  startMinute: number;
  startLocation: string;
  deadlineMinute: number;
  intro: string[];
  locations: Location[];
  npcs: Npc[];
  clues: Clue[];
  notes: Record<string, string>;
  crosscheck: CrosscheckCombo[];
  crosscheckTexts: { near: string; none: string; noAttempts: string };
  worldEvents: WorldEvent[];
  accusation: {
    who: ClaimOption[];
    how: ClaimOption[];
    why: ClaimOption[];
    rules: { who: ClaimRule; how: ClaimRule; why: ClaimRule };
    maxAttempts: number;
    fits: string;
    doesNotFit: string;
  };
  endings: Record<"solved" | "failed" | "timeout", { title: string; text: string[] }>;
};

export type NpcState = {
  patience: number;
  trust: number;
  /** topic id → index of the response last given, to detect a repeated question. */
  asked: Record<string, number>;
  shown: string[];
  closed: boolean;
  stressed: string[];
  oneMoreDay: number | null;
};

export type Interrogation = {
  npc: string;
  oneMoreUsed: boolean;
  closing: boolean;
  expression: Expression;
  /** Set only by a case line that names a state; cleared by the next line that changes the expression. */
  characterState?: CharacterState;
};

export type StressSignal = { npc: string; topic: string; text: string; minute: number };

export type CrosscheckOutcome = "match" | "near" | "none";

export type GameState = {
  version: 1;
  caseId: string;
  playerName: string;
  minute: number;
  fatigue: number;
  location: string;
  clues: string[];
  deductions: string[];
  flags: string[];
  notes: string[];
  lostClues: string[];
  firedEvents: string[];
  npcs: Record<string, NpcState>;
  interrogation: Interrogation | null;
  stress: StressSignal[];
  crosscheck: { attempts: number; lastRefill: number; history: Record<string, CrosscheckOutcome> };
  accusationsLeft: number;
  ending: "solved" | "failed" | "timeout" | null;
};

export type Claims = { who: string; how: string; why: string };
export type ClaimEvidence = { who: string[]; how: string[]; why: string[] };

export type Intent =
  | { type: "look" }
  | { type: "travel"; to: string }
  | { type: "action"; id: string }
  | { type: "talk"; npc: string }
  | { type: "ask"; topic: string }
  | { type: "pressure" }
  | { type: "empathy" }
  | { type: "present"; ids: string[] }
  | { type: "oneMore"; topic: string; evidence?: string }
  | { type: "leave" }
  | { type: "wait"; minutes: number }
  | { type: "crosscheck"; ids: string[] }
  | { type: "accuse"; claims: Claims; evidence: ClaimEvidence }
  | { type: "unknown"; text: string };

/** What the engine decided happened. The narrator turns beats into lines and may not add facts. */
export type BeatKind = "narration" | "speech" | "thought" | "system" | "stress" | "evidence" | "deduction" | "clarify";

export type Beat = {
  kind: BeatKind;
  /** The engine-approved wording. A scripted narrator prints it; an AI narrator may only rephrase it. */
  text: string;
  speaker?: string;
  speakerName?: string;
  expression?: Expression;
  refId?: string;
};

export type StepResult = { state: GameState; beats: Beat[] };
