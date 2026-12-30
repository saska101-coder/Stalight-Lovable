import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";

import type { Beat, GameState, Intent } from "./engine/types";
import type { PlayerView } from "./engine/view";
import { scriptedNarrator, type NarratorProvider } from "./narrator/provider";
import { act, actOnText, FIRST_CASE_ID, startCase, styleOf, viewOf, type Turn } from "./session";

const SAVE_KEY = "starlight-obscura.save.v1";
const SETTINGS_KEY = "starlight-obscura.settings.v1";
const LOG_LIMIT = 400;

export type LogLine = { id: string; kind: Beat["kind"] | "player"; text: string; speakerName?: string };
export type Settings = { music: number; sfx: number; language: "hu" };
export type SaveSummary = { day: number; clock: string; location: string; playerName: string; ended: boolean };

type Save = { state: GameState; log: LogLine[] };

type GameContext = {
  ready: boolean;
  settings: Settings;
  setSettings: (patch: Partial<Settings>) => void;
  summary: SaveSummary | null;
  view: PlayerView | null;
  log: LogLine[];
  newGame: (playerName: string) => void;
  /** Sends a structured action; `echo` is the player's line shown in the history. */
  dispatch: (intent: Intent, echo?: string) => void;
  /** Sends free text through the deterministic parser. */
  say: (text: string) => void;
  deleteSave: () => void;
};

const Ctx = createContext<GameContext | null>(null);
const defaults: Settings = { music: 7, sfx: 7, language: "hu" };

let counter = 0;
const lineId = () => `${Date.now().toString(36)}-${(counter++).toString(36)}`;

export function GameProvider({ children, narrator = scriptedNarrator }: { children: ReactNode; narrator?: NarratorProvider }) {
  const [ready, setReady] = useState(false);
  const [settings, setSettingsState] = useState<Settings>(defaults);
  const [save, setSave] = useState<Save | null>(null);
  const current = useRef<Save | null>(null);

  useEffect(() => {
    let alive = true;
    Promise.all([AsyncStorage.getItem(SAVE_KEY), AsyncStorage.getItem(SETTINGS_KEY)])
      .then(([rawSave, rawSettings]) => {
        if (!alive) return;
        try {
          if (rawSettings) setSettingsState({ ...defaults, ...(JSON.parse(rawSettings) as Partial<Settings>) });
          const parsed = rawSave ? (JSON.parse(rawSave) as Save) : null;
          if (parsed?.state?.version === 1) {
            current.current = parsed;
            setSave(parsed);
          }
        } catch {
          // A damaged save is treated as no save; the title screen then offers a new game only.
        }
      })
      .catch(() => {})
      .finally(() => alive && setReady(true));
    return () => {
      alive = false;
    };
  }, []);

  const commit = useCallback((next: Save | null) => {
    current.current = next;
    setSave(next);
    if (next) AsyncStorage.setItem(SAVE_KEY, JSON.stringify(next)).catch(() => {});
    else AsyncStorage.removeItem(SAVE_KEY).catch(() => {});
  }, []);

  const applyTurn = useCallback(
    (turn: Turn, base: LogLine[], echo?: string) => {
      const pending: LogLine[] = echo ? [...base, { id: lineId(), kind: "player", text: echo }] : base;
      const withBeats = (texts: string[]) =>
        [...pending, ...turn.beats.map((b, i) => ({ id: lineId(), kind: b.kind, text: texts[i] ?? b.text, speakerName: b.speakerName }))].slice(
          -LOG_LIMIT,
        );
      const speaker = turn.beats.find((b) => b.speaker)?.speaker;
      narrator
        .narrate(turn.beats, {
          place: turn.view.place,
          location: turn.view.location.name,
          clock: turn.view.clock,
          style: styleOf(turn.state, speaker),
        })
        // If a narrator fails, the engine's own wording is shown: the game never stalls on narration.
        .catch(() => turn.beats.map((b) => b.text))
        .then((texts) => commit({ state: turn.state, log: withBeats(texts) }));
    },
    [commit, narrator],
  );

  const value = useMemo<GameContext>(() => {
    const state = save?.state ?? null;
    const view = state ? viewOf(state) : null;
    return {
      ready,
      settings,
      setSettings: (patch) => {
        setSettingsState((s) => {
          const next = { ...s, ...patch };
          AsyncStorage.setItem(SETTINGS_KEY, JSON.stringify(next)).catch(() => {});
          return next;
        });
      },
      summary: view
        ? { day: view.day, clock: view.clock, location: view.location.name, playerName: view.playerName, ended: !!view.ending }
        : null,
      view,
      log: save?.log ?? [],
      newGame: (playerName) => applyTurn(startCase(FIRST_CASE_ID, playerName), []),
      dispatch: (intent, echo) => {
        const now = current.current;
        if (now) applyTurn(act(now.state, intent), now.log, echo);
      },
      say: (text) => {
        const now = current.current;
        const trimmed = text.trim();
        if (now && trimmed) applyTurn(actOnText(now.state, trimmed), now.log, trimmed);
      },
      deleteSave: () => commit(null),
    };
  }, [applyTurn, commit, ready, save, settings]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useGame(): GameContext {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useGame must be used inside GameProvider");
  return ctx;
}
