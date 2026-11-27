import { isAllowed, type ConsentCategory, type ConsentState } from "./consent";

/**
 * Il minimo che serve da `document`. Nel browser è il document vero,
 * nei test è un finto: così il gate degli script si verifica senza DOM.
 */
export type ScriptDocument = {
  createElement(tag: "script"): HTMLScriptElement;
  head: { appendChild(node: HTMLScriptElement): unknown };
  querySelector(selectors: string): Element | null;
  querySelectorAll?(selectors: string): ArrayLike<Element>;
};

function defaultDocument(): ScriptDocument | null {
  return typeof document === "undefined" ? null : (document as unknown as ScriptDocument);
}

export type LoadScriptOptions = {
  state: ConsentState | null;
  doc?: ScriptDocument;
  attributes?: Record<string, string>;
};

/**
 * Inietta lo script solo con consenso attivo, e una volta sola.
 * Restituisce true anche quando lo script era già presente.
 */
export function loadIfConsented(
  category: ConsentCategory,
  src: string,
  options: LoadScriptOptions,
): boolean {
  const doc = options.doc ?? defaultDocument();
  if (!doc) return false;
  if (!isAllowed(options.state, category)) return false;

  const selector = `script[data-consent-src="${src}"]`;
  if (doc.querySelector(selector)) return true;

  const script = doc.createElement("script");
  script.src = src;
  script.async = true;
  script.dataset.consentCategory = category;
  script.dataset.consentSrc = src;
  for (const [name, value] of Object.entries(options.attributes ?? {})) {
    script.setAttribute(name, value);
  }
  doc.head.appendChild(script);
  return true;
}

/** Toglie dal documento gli script della categoria revocata e dice quanti ne ha rimossi. */
export function removeConsentScripts(
  category: ConsentCategory,
  doc: ScriptDocument | null = defaultDocument(),
): number {
  const nodes = doc?.querySelectorAll
    ? Array.from(doc.querySelectorAll(`script[data-consent-category="${category}"]`))
    : [];
  for (const node of nodes) node.remove();
  return nodes.length;
}
