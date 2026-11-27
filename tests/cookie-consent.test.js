import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

async function loadTs(relativeEntry) {
  const root = fileURLToPath(new URL("..", import.meta.url));
  const result = await build({
    entryPoints: [path.join(root, relativeEntry)],
    bundle: true,
    format: "esm",
    platform: "node",
    target: "es2020",
    write: false,
    logLevel: "silent",
  });
  const code = result.outputFiles[0].text;
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

const consent = await loadTs("src/consent/consent.ts");
const gating = await loadTs("src/consent/loadIfConsented.ts");

function fakeStorage(initial = {}) {
  const entries = new Map(Object.entries(initial));
  return {
    getItem: (key) => (entries.has(key) ? entries.get(key) : null),
    setItem: (key, value) => {
      entries.set(key, String(value));
    },
    removeItem: (key) => {
      entries.delete(key);
    },
  };
}

function fakeDocument() {
  const appended = [];
  return {
    appended,
    createElement(tag) {
      return {
        tagName: tag,
        src: "",
        async: false,
        dataset: {},
        attributes: {},
        setAttribute(name, value) {
          this.attributes[name] = String(value);
        },
        remove() {
          const index = appended.indexOf(this);
          if (index >= 0) appended.splice(index, 1);
        },
      };
    },
    head: {
      appendChild(node) {
        appended.push(node);
        return node;
      },
    },
    querySelector(selector) {
      const match = /^script\[data-consent-src="(.+)"\]$/.exec(selector);
      if (!match) return null;
      return appended.find((node) => node.dataset.consentSrc === match[1]) ?? null;
    },
    querySelectorAll(selector) {
      const match = /^script\[data-consent-category="(.+)"\]$/.exec(selector);
      if (!match) return [];
      return appended.filter((node) => node.dataset.consentCategory === match[1]);
    },
  };
}

test("senza scelta salvata il banner è dovuto e nulla è permesso", () => {
  const state = consent.readConsent(fakeStorage());
  assert.equal(state, null);
  assert.equal(consent.needsBanner(state), true);
  assert.equal(consent.isAllowed(state, "necessari"), true);
  assert.equal(consent.isAllowed(state, "statistiche"), false);
  assert.equal(consent.choiceFor(consent.rejectedChoices, "necessari"), true);
});

test("il consenso parziale accende solo le categorie scelte", () => {
  const state = consent.writeConsent(fakeStorage(), { statistiche: true });
  assert.equal(state.version, consent.CONSENT_VERSION);
  assert.equal(Number.isNaN(Date.parse(state.savedAt)), false);
  assert.equal(consent.isAllowed(state, "statistiche"), true);
  assert.equal(consent.isAllowed(state, "marketing"), false);
  assert.equal(consent.isAllowed(state, "preferenze"), false);
});

test("la scelta resta scritta e si rilegge identica", () => {
  const storage = fakeStorage();
  consent.writeConsent(storage, { preferenze: true, statistiche: true });
  assert.deepEqual(consent.readConsent(storage).choices, {
    preferenze: true,
    statistiche: true,
    marketing: false,
  });
});

test("toggleChoice inverte solo le facoltative", () => {
  const once = consent.toggleChoice(consent.rejectedChoices, "statistiche");
  assert.equal(once.statistiche, true);
  assert.deepEqual(consent.toggleChoice(once, "statistiche"), consent.rejectedChoices);
  assert.deepEqual(consent.toggleChoice(once, "necessari"), once);
});

test("la revoca spegne solo ciò che era acceso", () => {
  const storage = fakeStorage();
  const first = consent.writeConsent(storage, { statistiche: true, marketing: true });
  const second = consent.writeConsent(storage, { statistiche: true });
  assert.deepEqual(consent.revokedCategories(first, second), ["marketing"]);
  assert.deepEqual(consent.revokedCategories(null, second), []);
});

test("versione vecchia, JSON rotto o valori strani: il banner torna", () => {
  const oldVersion = fakeStorage({
    [consent.CONSENT_STORAGE_KEY]: JSON.stringify({
      version: consent.CONSENT_VERSION - 1,
      savedAt: new Date().toISOString(),
      choices: { statistiche: true },
    }),
  });
  assert.equal(consent.readConsent(oldVersion), null);

  const broken = fakeStorage({ [consent.CONSENT_STORAGE_KEY]: "{non-json" });
  assert.equal(consent.readConsent(broken), null);

  const strange = fakeStorage({
    [consent.CONSENT_STORAGE_KEY]: JSON.stringify({
      version: consent.CONSENT_VERSION,
      savedAt: new Date().toISOString(),
      choices: { statistiche: "sì" },
    }),
  });
  assert.deepEqual(consent.readConsent(strange).choices, {
    preferenze: false,
    statistiche: false,
    marketing: false,
  });
});

test("uno storage che lancia non manda in errore il sito", () => {
  const hostile = {
    getItem() {
      throw new Error("bloccato");
    },
    setItem() {
      /* il test legge soltanto */
    },
    removeItem() {
      /* il test legge soltanto */
    },
  };
  assert.equal(consent.readConsent(hostile), null);
});

test("senza consenso nessuno script viene iniettato", () => {
  const doc = fakeDocument();
  const loaded = gating.loadIfConsented("statistiche", "https://example.test/a.js", {
    state: null,
    doc,
  });
  assert.equal(loaded, false);
  assert.equal(doc.appended.length, 0);
});

test("con consenso lo script entra una volta sola e si toglie alla revoca", () => {
  const doc = fakeDocument();
  const state = consent.writeConsent(fakeStorage(), { statistiche: true });
  assert.equal(
    gating.loadIfConsented("statistiche", "https://example.test/a.js", { state, doc }),
    true,
  );
  assert.equal(
    gating.loadIfConsented("statistiche", "https://example.test/a.js", { state, doc }),
    true,
  );
  assert.equal(doc.appended.length, 1);
  assert.equal(doc.appended[0].dataset.consentCategory, "statistiche");
  assert.equal(doc.appended[0].async, true);
  assert.equal(gating.removeConsentScripts("statistiche", doc), 1);
  assert.equal(doc.appended.length, 0);
});

test("ogni categoria ha il suo gate", () => {
  const doc = fakeDocument();
  const state = consent.writeConsent(fakeStorage(), { marketing: true });
  assert.equal(
    gating.loadIfConsented("statistiche", "https://example.test/stats.js", { state, doc }),
    false,
  );
  assert.equal(
    gating.loadIfConsented("marketing", "https://example.test/pixel.js", { state, doc }),
    true,
  );
  assert.equal(doc.appended.length, 1);
});

test("describeChoices dice cosa è acceso e cosa no", () => {
  const state = consent.writeConsent(fakeStorage(), { statistiche: true });
  assert.match(consent.describeChoices(state), /statistiche/);
  assert.doesNotMatch(consent.describeChoices(state), /marketing/);
  assert.match(consent.describeChoices(null), /spenti/);
});
