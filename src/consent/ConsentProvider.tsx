import { useEffect, useState, type ReactNode } from "react";
import {
  CONSENT_STORAGE_KEY,
  acceptedChoices,
  clearConsent,
  isAllowed as isCategoryAllowed,
  needsBanner,
  optionalCategories,
  readConsent,
  rejectedChoices,
  revokedCategories,
  writeConsent,
  type ConsentCategory,
  type ConsentChoices,
  type ConsentState,
  type ConsentStorage,
} from "./consent";
import { ConsentContext, type ConsentContextValue } from "./consentContext";
import { CookieBanner } from "./CookieBanner";
import { removeConsentScripts } from "./loadIfConsented";
import "./consent.css";

/** localStorage può lanciare (modalità privata, cookie bloccati): meglio un fallback in memoria. */
function browserStorage(): ConsentStorage | null {
  if (typeof window === "undefined") return null;
  try {
    const storage = window.localStorage;
    const probe = "__fenix_consent_probe__";
    storage.setItem(probe, "1");
    storage.removeItem(probe);
    return storage;
  } catch {
    return null;
  }
}

function memoryStorage(): ConsentStorage {
  const entries = new Map<string, string>();
  return {
    getItem: (key) => entries.get(key) ?? null,
    setItem: (key, value) => {
      entries.set(key, value);
    },
    removeItem: (key) => {
      entries.delete(key);
    },
  };
}

type ConsentProviderProps = {
  children: ReactNode;
  /** Solo per test o per iniettare uno storage diverso. */
  storage?: ConsentStorage | null;
};

function resolveStorage(explicit: ConsentStorage | null | undefined): ConsentStorage {
  if (explicit !== undefined) return explicit ?? memoryStorage();
  return browserStorage() ?? memoryStorage();
}

export function ConsentProvider({ children, storage }: ConsentProviderProps) {
  // Lo storage si sceglie una volta sola nell'initializer di useState:
  // niente ref scritti durante il render.
  const [store] = useState<ConsentStorage>(() => resolveStorage(storage));
  const [state, setState] = useState<ConsentState | null>(() => readConsent(store));
  const [preferencesOpen, setPreferencesOpen] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onStorage = (event: StorageEvent) => {
      if (event.key !== CONSENT_STORAGE_KEY) return;
      setState(readConsent(store));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [store]);

  function apply(choices: ConsentChoices) {
    const next = writeConsent(store, choices);
    const revoked = revokedCategories(state, next);
    setState(next);
    setPreferencesOpen(false);
    if (revoked.length > 0 && typeof window !== "undefined") {
      // Gli script già caricati non si possono «disattivare»: si tolgono e si ricarica puliti.
      for (const category of revoked) removeConsentScripts(category);
      window.location.reload();
    }
  }

  /** Revoca totale: si torna allo stato di partenza, quindi il banner torna a chiedere. */
  function withdrawAll() {
    clearConsent(store);
    setState(null);
    setPreferencesOpen(false);
    if (typeof window !== "undefined") {
      for (const category of optionalCategories) removeConsentScripts(category);
      window.location.reload();
    }
  }

  const value: ConsentContextValue = {
    state,
    bannerOpen: needsBanner(state),
    preferencesOpen,
    openPreferences: () => setPreferencesOpen(true),
    closePreferences: () => setPreferencesOpen(false),
    save: apply,
    acceptAll: () => apply(acceptedChoices),
    rejectAll: () => apply(rejectedChoices),
    withdraw: withdrawAll,
    isAllowed: (category: ConsentCategory) => isCategoryAllowed(state, category),
  };

  return (
    <ConsentContext.Provider value={value}>
      {children}
      <CookieBanner />
    </ConsentContext.Provider>
  );
}
