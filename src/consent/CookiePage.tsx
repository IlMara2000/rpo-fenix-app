import { useEffect, useState } from "react";
import {
  choiceFor,
  consentCategories,
  describeChoices,
  formatSavedAt,
  labelFor,
  normalizeChoices,
  toggleChoice,
  type ConsentCategory,
  type ConsentChoices,
} from "./consent";
import { useConsent } from "./consentContext";

type StorageRow = {
  readonly name: string;
  readonly category: ConsentCategory;
  readonly purpose: string;
  readonly duration: string;
};

/**
 * Inventario reale: il sito non imposta cookie, solo chiavi localStorage.
 * Le voci sono quelle scritte dal codice (src/main.tsx, src/pws/storage.ts,
 * src/TelefonistaTool.tsx, src/censimento/*, src/consent/consent.ts).
 * Se aggiungi una chiave e non la elenchi qui, questa pagina dice una cosa falsa.
 */
const storageInventory: readonly StorageRow[] = [
  {
    name: "fenix-cookie-consent-v1",
    category: "necessari",
    purpose: "Conserva le scelte fatte nel banner e in questa pagina.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-suite-current-user-v1",
    category: "necessari",
    purpose: "Tiene l'utente collegato tra una pagina e l'altra; viene rimosso all'uscita.",
    duration: "fino all'uscita",
  },
  {
    name: "fenix-suite-device-id",
    category: "necessari",
    purpose: "Identificativo casuale del browser, usato per collegare il dispositivo alla rete.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-suite-migration-v3",
    category: "necessari",
    purpose: "Ricorda versione dello schema, dispositivo e rete dell'ultima migrazione locale.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-suite-active-module",
    category: "necessari",
    purpose: "Ultima area del gestionale aperta, per riaprirla al rientro.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-suite-active-page",
    category: "necessari",
    purpose: "Ultima pagina aperta dentro l'area, per riaprirla al rientro.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-map-coordinates",
    category: "necessari",
    purpose: "Vecchie coordinate della mappa: vengono ricopiate una volta sui record degli immobili.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-suite-crm-data-v2",
    category: "necessari",
    purpose: "Copia dei dati CRM in formato precedente, scritta durante la migrazione locale dei dati vecchi.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-private:<utente>:fenix-suite-accounts-v1",
    category: "necessari",
    purpose: "Anagrafica degli account dell'agenzia, con ruoli e stato.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-private:<utente>:fenix-suite-crm-data-v2",
    category: "necessari",
    purpose: "Dati del gestionale: immobili, richieste, contatti, attività, obiettivi.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-private:<utente>:fenix-suite-pws-v1",
    category: "necessari",
    purpose: "Piani giornalieri dell'area PWS.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-private:<utente>:fenix-telefonista-calls-v1",
    category: "necessari",
    purpose: "Registro delle chiamate dell'area telefonista.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-private:<utente>:fenix-telefonista-draft-v1",
    category: "necessari",
    purpose: "Bozza della chiamata in corso, per non perdere le note.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-private:<utente>:cyborg-cens-local-v1",
    category: "necessari",
    purpose: "Censimento locale dell'area Cyborg: record e sessioni di lavoro.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-private:<utente>:fenix-suite-crm-pre-migration-v1",
    category: "necessari",
    purpose: "Copia di sicurezza dei dati CRM scritta prima di una migrazione.",
    duration: "fino alla cancellazione",
  },
  {
    name: "fenix-private:<utente>:fenix-suite-crm-pre-import-v1",
    category: "necessari",
    purpose: "Copia di sicurezza dei dati CRM scritta prima di un import da Area159.",
    duration: "fino alla cancellazione",
  },
];

export function CookiePage() {
  const { state, save, acceptAll, withdraw } = useConsent();
  const [draft, setDraft] = useState<ConsentChoices>(() => normalizeChoices(state?.choices));
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setDraft(normalizeChoices(state?.choices));
  }, [state]);

  // Il messaggio di conferma si spegne da solo: così non resta a dire una cosa non più vera.
  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 4000);
    return () => window.clearTimeout(timer);
  }, [saved]);

  function setChoice(category: ConsentCategory) {
    setDraft((current) => toggleChoice(current, category));
  }

  return (
    <main className="fcb-page">
      <h1>Cookie</h1>
      <p>
        {describeChoices(state)} Ultima scelta: {formatSavedAt(state)}.
      </p>
      <p>
        Il sito non imposta cookie propri né di terze parti, e non usa servizi di statistica
        o marketing. Le informazioni che servono a farti ritrovare i dati al rientro restano
        nel browser come chiavi <code>localStorage</code>, gestite direttamente da Fenix Suite.
      </p>

      <section aria-labelledby="fcb-page-title">
        <h2 id="fcb-page-title">Le tue preferenze</h2>
        <div className="fcb-options">
          {consentCategories.map((info) => (
            <label className="fcb-option" key={info.id}>
              <input
                type="checkbox"
                checked={choiceFor(draft, info.id)}
                disabled={info.required}
                onChange={() => setChoice(info.id)}
              />
              <span>
                <strong>{info.label}</strong>
                <span className="fcb-option-text">{info.description}</span>
              </span>
            </label>
          ))}
        </div>

        <div className="fcb-actions">
          <button
            type="button"
            className="fcb-button fcb-button-primary"
            onClick={() => {
              save(draft);
              setSaved(true);
            }}
          >
            Salva preferenze
          </button>
          <button type="button" className="fcb-button" onClick={acceptAll}>
            Accetta tutti
          </button>
          <button type="button" className="fcb-button" onClick={withdraw}>
            Ritira tutto il consenso
          </button>
        </div>
        <p className="fcb-status" aria-live="polite">
          {saved ? "Preferenze salvate." : ""}
        </p>
      </section>

      <section aria-labelledby="fcb-inventory-title">
        <h2 id="fcb-inventory-title">Cookie e archivi locali usati dal sito</h2>
        <table className="fcb-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Categoria</th>
              <th>Finalità</th>
              <th>Durata</th>
            </tr>
          </thead>
          <tbody>
            {storageInventory.map((row) => (
              <tr key={row.name}>
                <td>
                  <code>{row.name}</code>
                </td>
                <td>{labelFor(row.category)}</td>
                <td>{row.purpose}</td>
                <td>{row.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="fcb-note">
          Le voci con il prefisso <code>fenix-private:&lt;utente&gt;:</code> sono separate per
          account: restano in questo browser e diventano leggibili solo dopo l'accesso con
          quell'account.
        </p>
      </section>

      <p>
        <a href="/">Torna al sito</a>
      </p>
    </main>
  );
}
