/**
 * Regole di visibilità di moduli e pagine per ruolo.
 *
 * Stanno qui e non in main.tsx perché anche i test devono poterle usare:
 * un collegamento che apre una pagina chiusa al ruolo semplice è un errore.
 */

/** Ruoli che possono aprire la pagina Account (utenti, ruoli e accessi). */
const accountManagerRoles = ["TITOLARE", "ASSOCIATO", "COORDINATORE/TRICE", "SVILUPPATORE"];

/** Pagine reali del modulo "utilita". Una pagina sconosciuta resta chiusa. */
export const utilityPageKeys = [
  "account-ruoli",
  "utilita-preferenze",
  "utilita-backup",
  "utilita-portali",
  "utilita-info-territoriali",
];

/** Modulo aperto al ruolo. */
export function isModuleOpenToRole(role: string, moduleKey: string) {
  return moduleKey !== "impostazioni" || role === "TITOLARE" || role === "SVILUPPATORE";
}

/** Pagina aperta al ruolo. Le altre pagine scaricano solo dati, quindi restano aperte. */
export function isPageOpenToRole(role: string, moduleKey: string, pageKey: string) {
  if (moduleKey !== "utilita") {
    return true;
  }

  if (!utilityPageKeys.includes(pageKey)) {
    return false;
  }

  return pageKey !== "account-ruoli" || accountManagerRoles.includes(role);
}
