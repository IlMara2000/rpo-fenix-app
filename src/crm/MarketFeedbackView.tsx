import { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  MessageSquareText,
  Search,
  X,
} from "lucide-react";
import {
  feedbackItems,
  feedbackProducts,
  feedbackThemes,
  type FeedbackItem,
  type FeedbackTheme,
} from "./marketFeedback";

/**
 * Recensioni dei gestionali immobiliari e risposta di Fenix.
 * Il problema resta in evidenza; accanto c'è la funzione che lo copre.
 */
export function MarketFeedbackView({
  onOpenModule,
}: {
  onOpenModule: (moduleKey: string, pageKey?: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [theme, setTheme] = useState<FeedbackTheme | "Tutti">("Tutti");
  const [product, setProduct] = useState<string>("Tutti");

  const filtered = useMemo(() => {
    const term = query.trim().toLowerCase();
    return feedbackItems.filter((item) => {
      if (theme !== "Tutti" && item.theme !== theme) return false;
      if (product !== "Tutti" && item.product !== product) return false;
      if (!term) return true;
      return [item.product, item.theme, item.problem, item.solution, item.quote ?? ""]
        .join(" ")
        .toLowerCase()
        .includes(term);
    });
  }, [product, query, theme]);

  const grouped = useMemo(() => {
    const map = new Map<FeedbackTheme, FeedbackItem[]>();
    filtered.forEach((item) => {
      map.set(item.theme, [...(map.get(item.theme) ?? []), item]);
    });
    return Array.from(map.entries()).sort(([a], [b]) => a.localeCompare(b));
  }, [filtered]);

  const ready = feedbackItems.filter((item) => item.status === "pronto").length;
  const open = feedbackItems.length - ready;
  const filterActive = theme !== "Tutti" || product !== "Tutti" || query.trim().length > 0;

  return (
    <div className="workspace-grid feedback-view">
      <section className="workspace-panel span-12 feedback-intro">
        <div className="feedback-intro-copy">
          <span className="system-label">
            <MessageSquareText size={13} aria-hidden="true" /> Ascolto del mercato
          </span>
          <h2>Cosa lamentano gli agenti, e come lo risolve Fenix</h2>
          <p>
            Recensioni pubbliche di Capterra, Trustpilot e del forum immobilio, più la verifica
            fatta sull'import Area159. Ogni voce dice cosa fa Fenix oggi e cosa resta da fare:
            apri il collegamento e controlli.
          </p>
        </div>
        <div className="feedback-metrics" role="list" aria-label="Riepilogo recensioni">
          <div role="listitem">
            <strong>{feedbackItems.length}</strong>
            <span>Problemi raccolti</span>
          </div>
          <div role="listitem">
            <strong>{ready}</strong>
            <span>Coperti da Fenix</span>
          </div>
          <div role="listitem" className={open ? "is-open" : ""}>
            <strong>{open}</strong>
            <span>Da completare</span>
          </div>
        </div>
      </section>

      <section className="workspace-panel span-12 feedback-source-note">
        <div>
          <strong>Nota sulle fonti</strong>
          <p>
            Su Area159 e Integra non esistono recensioni negative pubbliche: per Area159 i limiti
            vengono dalla prova reale di import (indirizzo e contatti mancanti), per Integra in
            Italia il nome non corrisponde a un gestionale immobiliare. Le altre voci sono
            segnalazioni di agenti su prodotti concorrenti, riportate con il collegamento.
          </p>
        </div>
      </section>

      <section className="workspace-panel span-12 feedback-controls" aria-label="Filtri recensioni">
        <div className="feedback-controls-body">
        <label className="feedback-search">
          <Search size={16} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Cerca un problema, un gestionale, una funzione…"
            aria-label="Cerca nelle recensioni"
          />
          {query ? (
            <button type="button" onClick={() => setQuery("")} aria-label="Cancella la ricerca">
              <X size={15} />
            </button>
          ) : null}
        </label>
        <div className="feedback-chip-row" role="group" aria-label="Filtra per gestionale">
          {["Tutti", ...feedbackProducts].map((name) => (
            <button
              key={name}
              type="button"
              className={product === name ? "active" : ""}
              aria-pressed={product === name}
              onClick={() => setProduct(name)}
            >
              {name}
            </button>
          ))}
        </div>
        <div className="feedback-chip-row is-theme" role="group" aria-label="Filtra per tema">
          {(["Tutti", ...feedbackThemes] as const).map((name) => (
            <button
              key={name}
              type="button"
              className={theme === name ? "active" : ""}
              aria-pressed={theme === name}
              onClick={() => setTheme(name as FeedbackTheme | "Tutti")}
            >
              {name}
            </button>
          ))}
        </div>
        {filterActive ? (
          <button
            type="button"
            className="feedback-reset"
            onClick={() => {
              setQuery("");
              setTheme("Tutti");
              setProduct("Tutti");
            }}
          >
            Azzera filtri
          </button>
        ) : null}
        </div>
      </section>

      {grouped.length ? (
        grouped.map(([groupTheme, items]) => (
          <section className="span-12 feedback-group" key={groupTheme}>
            <h3>
              {groupTheme}
              <small>{items.length}</small>
            </h3>
            <div className="feedback-cards">
              {items.map((item) => (
                <article className="feedback-card" key={item.id}>
                  <header>
                    <span className="feedback-product">{item.product}</span>
                    <span className={`feedback-status ${item.status}`}>
                      {item.status === "pronto" ? (
                        <>
                          <CheckCircle2 size={13} aria-hidden="true" /> Coperto
                        </>
                      ) : (
                        <>
                          <AlertCircle size={13} aria-hidden="true" /> Da completare
                        </>
                      )}
                    </span>
                  </header>
                  <p className="feedback-problem">{item.problem}</p>
                  {item.quote ? <blockquote>“{item.quote}”</blockquote> : null}
                  <div className="feedback-solution">
                    <span>
                      <CheckCircle2 size={15} aria-hidden="true" /> In Fenix
                    </span>
                    <p>{item.solution}</p>
                  </div>
                  <footer>
                    {item.action ? (
                      <button
                        type="button"
                        className="feedback-action"
                        onClick={() => onOpenModule(item.action!.moduleKey, item.action!.pageKey)}
                      >
                        {item.action.label}
                        <ArrowRight size={14} aria-hidden="true" />
                      </button>
                    ) : (
                      <span />
                    )}
                    {item.source ? (
                      <a href={item.source.url} target="_blank" rel="noopener noreferrer">
                        {item.source.label}
                        <ExternalLink size={12} aria-hidden="true" />
                      </a>
                    ) : (
                      <span className="feedback-evidence">{item.evidence}</span>
                    )}
                  </footer>
                </article>
              ))}
            </div>
          </section>
        ))
      ) : (
        <section className="workspace-panel span-12">
          <div className="empty-state">
            <strong>Nessuna recensione con questi filtri</strong>
            <small>Cancella la ricerca o scegli un altro tema.</small>
          </div>
        </section>
      )}
    </div>
  );
}
