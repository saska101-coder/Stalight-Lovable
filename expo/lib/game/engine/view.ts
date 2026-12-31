// The player-visible projection of the game. Screens render this and nothing else:
// it carries no gate, no undiscovered clue, no answer. This is the boundary a server would enforce.
import {
  availableTopics,
  CROSSCHECK_MAX,
  dayOf,
  evalCond,
  FATIGUE_TIRED,
  isOpen,
  minuteOfDay,
  npcsHere,
} from "./engine";
import { characterStateOf } from "../characters/states";
import type { CaseFile, CharacterState, Expression, GameState } from "./types";

export type EvidenceView = { id: string; title: string; kind: string; description: string; isDeduction: boolean; sources?: string[] };
export type OptionView = { id: string; label: string };

export type PlayerView = {
  playerName: string;
  caseTitle: string;
  place: string;
  clock: string;
  day: number;
  dateLabel: string;
  deadlineLabel: string;
  hoursLeft: number;
  fatigue: number;
  tired: boolean;
  location: { id: string; name: string; motif: string };
  present: { id: string; name: string; role: string; initials: string; willing: boolean }[];
  actions: { id: string; label: string; minutes: number }[];
  destinations: { id: string; name: string; minutes: number; open: boolean; current: boolean }[];
  interrogation: {
    npc: { id: string; name: string; role: string; initials: string };
    patience: number;
    patienceMax: number;
    trust: number;
    expression: Expression;
    /** Which portrait or loop the screen shows. Derived from the engine's state, never from a stress signal. */
    state: CharacterState;
    topics: { id: string; label: string; asked: boolean; stressed: boolean }[];
    canOneMore: boolean;
    closing: boolean;
    empathyLabel: string | null;
  } | null;
  evidence: EvidenceView[];
  deductions: EvidenceView[];
  notes: string[];
  stress: { npcName: string; text: string; clock: string }[];
  crosscheck: { attempts: number; max: number };
  accusation: { left: number; max: number; who: OptionView[]; how: OptionView[]; why: OptionView[] };
  ending: { id: "solved" | "failed" | "timeout"; title: string; text: string[] } | null;
};

const pad = (n: number) => String(n).padStart(2, "0");
export const clockOf = (minute: number) => `${pad(Math.floor(minuteOfDay(minute) / 60))}:${pad(minuteOfDay(minute) % 60)}`;

export function toPlayerView(file: CaseFile, state: GameState): PlayerView {
  const loc = file.locations.find((l) => l.id === state.location) ?? file.locations[0];
  const talking = state.interrogation ? file.npcs.find((n) => n.id === state.interrogation?.npc) : undefined;
  const options = (list: { id: string; label: string; available?: Parameters<typeof evalCond>[1] }[]) =>
    list.filter((o) => evalCond(state, o.available)).map((o) => ({ id: o.id, label: o.label }));

  return {
    playerName: state.playerName,
    caseTitle: file.title,
    place: file.place,
    clock: clockOf(state.minute),
    day: dayOf(state.minute),
    dateLabel: file.dateLabel,
    deadlineLabel: `${dayOf(file.deadlineMinute)}. nap ${clockOf(file.deadlineMinute)}`,
    hoursLeft: Math.max(0, Math.floor((file.deadlineMinute - state.minute) / 60)),
    fatigue: Math.round(state.fatigue),
    tired: state.fatigue > FATIGUE_TIRED,
    location: { id: loc.id, name: loc.name, motif: loc.motif },
    present: npcsHere(file, state).map((n) => ({
      id: n.id,
      name: n.name,
      role: n.role,
      initials: n.initials,
      willing: !state.npcs[n.id].closed && state.npcs[n.id].patience > 0,
    })),
    actions: loc.actions.filter((a) => evalCond(state, a.available)).map((a) => ({ id: a.id, label: a.label, minutes: a.minutes })),
    destinations: file.locations
      .filter((l) => evalCond(state, l.available))
      .map((l) => ({
        id: l.id,
        name: l.name,
        minutes: l.travelMinutes,
        open: isOpen(l, state.minute + l.travelMinutes),
        current: l.id === state.location,
      })),
    interrogation:
      talking && state.interrogation
        ? {
            npc: { id: talking.id, name: talking.name, role: talking.role, initials: talking.initials },
            patience: state.npcs[talking.id].patience,
            patienceMax: talking.patience,
            trust: state.npcs[talking.id].trust,
            expression: state.interrogation.expression,
            state: characterStateOf(state.interrogation.expression, state.interrogation.characterState),
            topics: availableTopics(file, state, talking.id).map((t) => ({
              id: t.id,
              label: t.label,
              asked: t.id in state.npcs[talking.id].asked,
              stressed: state.npcs[talking.id].stressed.includes(t.id),
            })),
            canOneMore: !state.interrogation.oneMoreUsed,
            closing: state.interrogation.closing,
            empathyLabel:
              talking.empathy && evalCond(state, talking.empathy.when) && !state.flags.includes(talking.empathy.flag)
                ? talking.empathy.label
                : null,
          }
        : null,
    evidence: file.clues
      .filter((c) => state.clues.includes(c.id))
      .map((c) => ({ id: c.id, title: c.title, kind: c.kind, description: c.description, isDeduction: false })),
    deductions: file.crosscheck
      .filter((c) => state.deductions.includes(c.deduction.id))
      .map((c) => ({
        id: c.deduction.id,
        title: "Következtetés",
        kind: "következtetés",
        description: c.deduction.text,
        isDeduction: true,
        sources: c.clues,
      })),
    notes: state.notes.map((n) => file.notes[n]).filter(Boolean),
    stress: state.stress
      .map((s) => ({
        npcName: file.npcs.find((n) => n.id === s.npc)?.name ?? "",
        text: s.text,
        clock: `${dayOf(s.minute)}. nap ${clockOf(s.minute)}`,
      }))
      .reverse(),
    crosscheck: { attempts: state.crosscheck.attempts, max: CROSSCHECK_MAX },
    accusation: {
      left: state.accusationsLeft,
      max: file.accusation.maxAttempts,
      who: options(file.accusation.who),
      how: options(file.accusation.how),
      why: options(file.accusation.why),
    },
    ending: state.ending ? { id: state.ending, ...file.endings[state.ending] } : null,
  };
}
