/**
 * Politica delle rotte rispetto alla sessione.
 *
 * Una sola funzione decide se un percorso richiede il login: prima la regola
 * viveva in due punti di main.tsx (redirect e rendering) e non era provabile
 * senza montare l'app.
 *
 * /login è pubblico solo nella forma esatta: /login/ e /LOGIN restano da
 * normalizzare, come faceva `path !== "/login"` prima di questo modulo.
 */
const PUBLIC_WITHOUT_SESSION = [/^\/login$/, /^\/rpo(\/|$)/i];

/** Vero se la rotta si apre senza sessione. */
export function isPublicPath(pathname: string): boolean {
  return PUBLIC_WITHOUT_SESSION.some((pattern) => pattern.test(pathname));
}

/** Vero se la rotta richiede una sessione attiva. */
export function requiresSession(pathname: string): boolean {
  return !isPublicPath(pathname);
}

/**
 * Vero se la rotta mostra il contenuto a chi non ha sessione: tutto il
 * pubblico tranne /login, dove deve restare la schermata di accesso.
 * L'eccezione vive qui, non in main.tsx.
 */
export function rendersForGuest(pathname: string): boolean {
  return isPublicPath(pathname) && pathname !== "/login";
}
