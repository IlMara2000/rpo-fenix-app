/**
 * Logica pura del consenso cookie.
 * Nessun import di React e nessun accesso diretto a window: si testa con node:test
 * passando uno storage finto.
 */

export const CONSENT_VERSION = 1;
export const CONSENT_STORAGE_KEY = "fenix-cookie-consent-v1";

export const consentCategoryIds = ["necessari", "preferenze", "statistiche", "marketing"] as const;

export type ConsentCategory = (typeof consentCategoryIds)[number];
export type OptionalCategory = Exclude<ConsentCategory, "necessari">;

export type ConsentChoices = Record<OptionalCategory, boolean>;

export type ConsentState = {
  version: number;
  savedAt: string;
  choices: ConsentChoices;
};

export type CategoryInfo = {
  readonly id: ConsentCategory;
  readonly label: string;
  readonly description: string;
  readonly required: boolean;
};

/**
 * Le categorie sono dati, non chiavi di un Record: i componenti le iterano e non
 * fanno mai `info[category]`, che con `noUncheckedIndexedAccess` darebbe `undefined`.
 */
export const consentCategories: readonly CategoryInfo[] = [
  {
    id: "necessari",
    label: "Necessari",
    description:
      "Sessione, sicurezza e preferenze di base. Senza questi il sito non funziona e non sono disattivabili.",
    required: true,
  },
  {
    id: "preferenze",
    label: "Preferenze",
    description: "Ricordano scelte che hai già fatto, come lingua, zona o vista salvata.",
    required: false,
  },
  {
    id: "statistiche",
    label: "Statistiche",
    description: "Misure aggregate di utilizzo, per capire cosa funziona. Non servono a identificarti.",
    required: false,
  },
  {
    id: "marketing",
    label: "Marketing",
    description:
      "Misurazione di campagne e annunci. Sono i cookie più invasivi e restano spenti se non li accendi.",
    required: false,
  },
];

/** Accesso per chiave con una Map: nessuna indicizzazione di un tipo con chiavi union. */
export const categoryInfo: ReadonlyMap<ConsentCategory, CategoryInfo> = new Map(
  consentCategories.map((info) => [info.id, info] as const),
);

export const optionalCategories: readonly OptionalCategory[] = consentCategories
  .map((info) => info.id)
  .filter((id): id is OptionalCategory => id !== "necessari");

export const rejectedChoices: ConsentChoices = {
  preferenze: false,
  statistiche: false,
  marketing: false,
};

export const acceptedChoices: ConsentChoices = {
  preferenze: true,
  statistiche: true,
  marketing: true,
};

/** La sola parte di Storage che serve: così i test non hanno bisogno del browser. */
export type ConsentStorage = {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
};

export function normalizeChoices(
  input: Partial<Record<OptionalCategory, boolean>> | null | undefined,
): ConsentChoices {
  return {
    preferenze: input?.preferenze === true,
    statistiche: input?.statistiche === true,
    marketing: input?.marketing === true,
  };
}

/** Valore dell'interruttore, senza indicizzare `ConsentChoices` con una chiave facoltativa. */
export function choiceFor(choices: ConsentChoices, category: ConsentCategory): boolean {
  if (category === "necessari") return true;
  return choices[category];
}

/** Inverte una categoria facoltativa; su `necessari` non fa nulla. */
export function toggleChoice(choices: ConsentChoices, category: ConsentCategory): ConsentChoices {
  switch (category) {
    case "preferenze":
      return { ...choices, preferenze: !choices.preferenze };
    case "statistiche":
      return { ...choices, statistiche: !choices.statistiche };
    case "marketing":
      return { ...choices, marketing: !choices.marketing };
    default:
      return choices;
  }
}

export function labelFor(category: ConsentCategory): string {
  return categoryInfo.get(category)?.label ?? category;
}

function readRaw(storage: ConsentStorage): string | null {
  try {
    return storage.getItem(CONSENT_STORAGE_KEY);
  } catch {
    return null;
  }
}

function parseStored(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

/** Restituisce null quando non c'è una scelta valida: in quel caso il banner va mostrato. */
export function readConsent(storage: ConsentStorage | null | undefined): ConsentState | null {
  if (!storage) return null;

  const raw = readRaw(storage);
  if (!raw) return null;

  const parsed = parseStored(raw);
  if (typeof parsed !== "object" || parsed === null) return null;

  const candidate = parsed as { version?: unknown; savedAt?: unknown; choices?: unknown };
  if (candidate.version !== CONSENT_VERSION) return null;
  if (typeof candidate.savedAt !== "string" || Number.isNaN(Date.parse(candidate.savedAt))) return null;
  if (typeof candidate.choices !== "object" || candidate.choices === null) return null;

  return {
    version: CONSENT_VERSION,
    savedAt: candidate.savedAt,
    choices: normalizeChoices(candidate.choices as Partial<Record<OptionalCategory, boolean>>),
  };
}

export function writeConsent(
  storage: ConsentStorage,
  choices: Partial<Record<OptionalCategory, boolean>>,
  now: Date = new Date(),
): ConsentState {
  const state: ConsentState = {
    version: CONSENT_VERSION,
    savedAt: now.toISOString(),
    choices: normalizeChoices(choices),
  };
  storage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(state));
  return state;
}

export function clearConsent(storage: ConsentStorage | null | undefined): void {
  if (!storage) return;
  try {
    storage.removeItem(CONSENT_STORAGE_KEY);
  } catch {
    /* storage non disponibile: non c'è nulla da cancellare */
  }
}

export function needsBanner(state: ConsentState | null): boolean {
  return state === null;
}

/** `necessari` è sempre permesso; tutto il resto solo con consenso esplicito. */
export function isAllowed(state: ConsentState | null, category: ConsentCategory): boolean {
  return choiceFor(state?.choices ?? rejectedChoices, category);
}

/** Categorie passate da acceso a spento: servono per rimuovere gli script già caricati. */
export function revokedCategories(
  previous: ConsentState | null,
  next: ConsentState,
): OptionalCategory[] {
  if (!previous) return [];
  return optionalCategories.filter(
    (category) => previous.choices[category] && !next.choices[category],
  );
}

export function formatSavedAt(state: ConsentState | null, locale = "it-IT"): string {
  if (!state) return "nessuna scelta salvata";
  const date = new Date(state.savedAt);
  if (Number.isNaN(date.getTime())) return "nessuna scelta salvata";
  // Opzioni numeriche invece di dateStyle/timeStyle: compilano con qualunque lib ES2018+.
  return date.toLocaleString(locale, {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function describeChoices(state: ConsentState | null): string {
  if (!state) return "Nessuna scelta salvata: tutti i cookie non necessari sono spenti.";
  const granted = optionalCategories
    .filter((category) => state.choices[category])
    .map((category) => labelFor(category).toLowerCase());
  if (granted.length === 0) return "Hai rifiutato tutti i cookie non necessari.";
  return `Hai acconsentito a: ${granted.join(", ")}.`;
}
