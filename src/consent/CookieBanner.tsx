import { useEffect, useState } from "react";
import {
  choiceFor,
  consentCategories,
  describeChoices,
  formatSavedAt,
  normalizeChoices,
  toggleChoice,
  type ConsentCategory,
  type ConsentChoices,
} from "./consent";
import { useConsent } from "./consentContext";

export function CookieBanner() {
  const {
    state,
    bannerOpen,
    preferencesOpen,
    save,
    acceptAll,
    rejectAll,
    openPreferences,
    closePreferences,
  } = useConsent();

  const [draft, setDraft] = useState<ConsentChoices>(() => normalizeChoices(state?.choices));

  useEffect(() => {
    setDraft(normalizeChoices(state?.choices));
  }, [state, preferencesOpen]);

  if (!bannerOpen && !preferencesOpen) return null;

  const expanded = preferencesOpen;

  function setChoice(category: ConsentCategory) {
    setDraft((current) => toggleChoice(current, category));
  }

  return (
    <section
      className="fcb-banner"
      role="dialog"
      aria-labelledby="fcb-title"
      aria-describedby="fcb-text"
    >
      <div className="fcb-inner">
        <div>
          <h2 className="fcb-title" id="fcb-title">
            Cookie a tua scelta
          </h2>
          <p className="fcb-text" id="fcb-text">
            Usiamo cookie necessari al funzionamento del sito e, solo con il tuo consenso, cookie di
            preferenza, statistica e marketing. Puoi cambiare idea quando vuoi da «Preferenze cookie» nel
            footer o dalla pagina Cookie.
          </p>
          {state ? (
            <p className="fcb-status" aria-live="polite">
              {describeChoices(state)} Ultima modifica: {formatSavedAt(state)}.
            </p>
          ) : null}
        </div>

        {expanded ? (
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
        ) : null}

        <div className="fcb-actions">
          {expanded ? (
            <>
              <button
                type="button"
                className="fcb-button fcb-button-primary"
                onClick={() => save(draft)}
              >
                Salva preferenze
              </button>
              <button type="button" className="fcb-button" onClick={closePreferences}>
                Chiudi
              </button>
            </>
          ) : (
            <>
              <button type="button" className="fcb-button fcb-button-primary" onClick={acceptAll}>
                Accetta tutti
              </button>
              <button type="button" className="fcb-button" onClick={rejectAll}>
                Rifiuta tutti
              </button>
              <button type="button" className="fcb-button fcb-button-quiet" onClick={openPreferences}>
                Preferenze
              </button>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
