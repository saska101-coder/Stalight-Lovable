// Who is signed in, if anyone. The game never needs this: a guest has no session and loses nothing.
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";

import { getMe } from "./api.gen";
import { useSession } from "./supabase-auth";

type Account = {
  /** True until the saved session has been read. */
  loading: boolean;
  userId: string | null;
  email: string | null;
  /** Decided by the server from the protected role list; the Studio's data is refused without it either way. */
  isAdmin: boolean;
  checkingRole: boolean;
  recheck: () => void;
};

const Ctx = createContext<Account>({ loading: false, userId: null, email: null, isAdmin: false, checkingRole: false, recheck: () => {} });

export function AccountProvider({ children }: { children: ReactNode }) {
  const { session, loading } = useSession();
  const userId = session?.user.id ?? null;
  const [role, setRole] = useState<{ userId: string; isAdmin: boolean } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!userId) return setRole(null);
    let alive = true;
    getMe()
      .then((me) => alive && setRole({ userId, isAdmin: me.isAdmin }))
      // Offline or no backend: treated as "not an admin" until the next check.
      .catch(() => alive && setRole({ userId, isAdmin: false }));
    return () => {
      alive = false;
    };
  }, [userId, attempt]);

  const recheck = useCallback(() => setAttempt((n) => n + 1), []);
  const value = useMemo<Account>(
    () => ({
      loading,
      userId,
      email: session?.user.email ?? null,
      isAdmin: !!userId && role?.userId === userId && role.isAdmin,
      checkingRole: !!userId && role?.userId !== userId,
      recheck,
    }),
    [loading, userId, session?.user.email, role, recheck],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAccount(): Account {
  return useContext(Ctx);
}
