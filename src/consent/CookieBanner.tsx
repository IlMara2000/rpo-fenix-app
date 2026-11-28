import { useEffect, useRef, useState } from "react";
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
  const bannerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    setDraft(normalizeChoices(state?.choices));
  }, [state, preferencesOpen]);

  // Il banner è fisso: riserva nel documento la sua altezza, altrimenti copre il fondo
  // della pagina (per esempio la voce cookie nel footer del login) e il clic non arriva.
  useEffect(() => {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    const node = bannerRef.current;
    if (!node) {
      root.style.removeProperty("--fcb-banner-space");
      return;
    }
    const apply = () => root.style.setProperty("--fcb-banner-space", `${node.offsetHeight}px`);
    apply();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(apply);
    observer?.observe(node);
    return () => {
      observer?.disconnect();
      root.style.removeProperty("--fcb-banner-space");
    };
  }, [bannerOpen, preferencesOpen]);

  if (!bannerOpen && !preferencesOpen) return null;

  const expanded = preferencesOpen;

  function setChoice(category: ConsentCategory) {
    setDraft((current) => toggleChoice(current, category));
  }

  return (
    <section
      ref={bannerRef}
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
