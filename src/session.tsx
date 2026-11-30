import { createContext, useContext, type ReactNode } from "react";

/**
 * La sessione come la conosce AuthBoundary: true/false quando è letta,
 * null quando non si sa ancora. Nessun componente la rilegge da Supabase.
 */
const SessionContext = createContext<boolean | null>(null);

export function SessionProvider({ hasSession, children }: { hasSession: boolean; children: ReactNode }) {
  return <SessionContext.Provider value={hasSession}>{children}</SessionContext.Provider>;
}

/** true/false con la sessione nota, null fuori dal provider o prima della lettura. */
export function useHasSession(): boolean | null {
  return useContext(SessionContext);
}
