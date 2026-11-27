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

type CookieRow = {
  readonly name: string;
  readonly category: ConsentCategory;
  readonly provider: string;
  readonly purpose: string;
  readonly duration: string;
};

// MODELLO: sostituisci queste righe con i cookie che il sito imposta davvero.
// Se aggiungi un cookie e non lo elenchi qui, questa pagina dice una cosa falsa.
const cookieInventory: readonly CookieRow[] = [
  {
    name: "fenix-cookie-consent-v1",
    category: "necessari",
    provider: "Fenix Suite",
    purpose: "Conserva le scelte cookie fatte in questa pagina.",
    duration: "12 mesi",
  },
  {
    name: "fenix_session",
    category: "necessari",
    provider: "Fenix Suite",
    purpose: "Tiene aperta la sessione dopo l'accesso.",
    duration: "sessione",
  },
  {
    name: "fenix_prefs",
    category: "preferenze",
    provider: "Fenix Suite",
    purpose: "Ricorda lingua e viste scelte.",
    duration: "12 mesi",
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
        <h2 id="fcb-inventory-title">Cookie usati dal sito</h2>
        <table className="fcb-table">
          <thead>
            <tr>
              <th>Nome</th>
              <th>Categoria</th>
              <th>Fornitore</th>
              <th>Finalità</th>
              <th>Durata</th>
            </tr>
          </thead>
          <tbody>
            {cookieInventory.map((row) => (
              <tr key={row.name}>
                <td>
                  <code>{row.name}</code>
                </td>
                <td>{labelFor(row.category)}</td>
                <td>{row.provider}</td>
                <td>{row.purpose}</td>
                <td>{row.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <p>
        <a href="/">Torna al sito</a>
      </p>
    </main>
  );
}
