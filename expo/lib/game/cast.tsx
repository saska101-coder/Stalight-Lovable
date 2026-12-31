// The uploaded portraits and loops of the game's characters, keyed by their id in the case file.
// Additive: with no account, no network or no uploads this is empty and screens draw their placeholders.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AppState } from "react-native";

import { useAccount } from "../account";
import { getGameCast } from "../api.gen";
import type { CastAsset } from "./characters/states";

type Cast = { assetsFor: (gameKey: string) => readonly CastAsset[]; refresh: () => void };

const NONE: readonly CastAsset[] = [];
const Ctx = createContext<Cast>({ assetsFor: () => NONE, refresh: () => {} });
// The private links last an hour; they are renewed well before that.
const RENEW_MS = 40 * 60 * 1000;

export function CastProvider({ children }: { children: ReactNode }) {
  const { userId } = useAccount();
  const [cast, setCast] = useState<Record<string, CastAsset[]>>({});
  const loadedAt = useRef(0);
  const owner = useRef<string | null>(null);

  const load = useCallback(() => {
    owner.current = userId;
    if (!userId) {
      loadedAt.current = 0;
      return setCast({});
    }
    getGameCast()
      .then(({ cast: next }) => {
        if (owner.current !== userId) return;
        loadedAt.current = Date.now();
        setCast(Object.fromEntries(next.map((c) => [c.gameKey, c.assets])));
      })
      // A failed load keeps whatever is already shown; the placeholders cover the rest.
      .catch(() => {});
  }, [userId]);

  useEffect(load, [load]);

  useEffect(() => {
    if (!userId) return;
    const renew = () => {
      if (Date.now() - loadedAt.current > RENEW_MS) load();
    };
    const timer = setInterval(renew, 60 * 1000);
    const sub = AppState.addEventListener("change", (s) => s === "active" && renew());
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, [userId, load]);

  const value = useMemo<Cast>(() => ({ assetsFor: (key) => cast[key] ?? NONE, refresh: load }), [cast, load]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useCast(): Cast {
  return useContext(Ctx);
}
