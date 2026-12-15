import { Building2, Handshake, MessageSquareText, UsersRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { CrmData, PropertyRecord } from "../crm/kit";
import { formatEuro } from "../crm/operationsDomain";

/** Tinte della palette della piattaforma: nessun colore nuovo. */
export type GradientToken = "wine" | "crimson" | "ember" | "ash";

/** Periodi del cruscotto, in giorni. */
export const periodOptions = [7, 30, 90] as const;
export type PeriodDays = (typeof periodOptions)[number];

/** Account che guarda il cruscotto: bastano nome ed email per riconoscere i record. */
export type DashboardAccount = {
  id: string;
  name: string;
  email?: string;
};

export type StatCardData = {
  id: string;
  title: string;
  value: string;
  /** Variazione del periodo contro il periodo precedente; null senza dati a confronto. */
  change: number | null;
  icon: LucideIcon;
  gradient: GradientToken;
};

export type ChartPoint = {
  label: string;
  value: number;
};

export type RevenueSplit = {
  /** Provvigioni e canoni pagati nel periodo. */
  collected: number;
  /** Canoni non pagati già scaduti: tutti, senza limite di periodo. */
  overdue: number;
  /** Canoni non pagati in scadenza nei prossimi giorni del periodo. */
  upcoming: number;
};

export type RecentState = "ok" | "open" | "lost";

export type RecentRow = {
  id: string;
  title: string;
  detail: string;
  value: string;
  state: RecentState;
  stateLabel: string;
};

export type DashboardData = {
  stats: StatCardData[];
  /** Incassato per blocco del periodo: giorni, blocchi di 6 giorni o mesi. */
  series: ChartPoint[];
  revenue: RevenueSplit;
  recent: RecentRow[];
};

const shortMonths = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
const weekdays = new Intl.DateTimeFormat("it-IT", { weekday: "short" });

/** Data locale sicura: rifiuta i giorni che non esistono, come il 31 febbraio. */
function buildDate(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month - 1, day);
  const valid = date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  return valid ? date : null;
}

/** Legge le date del CRM: `2026-11-24` oppure `24/11/2026, 10:30`. */
function parseDate(value?: string): Date | null {
  const text = String(value || "").trim();
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (iso) {
    return buildDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }
  const italian = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(text);
  if (italian) {
    return buildDate(Number(italian[3]), Number(italian[2]), Number(italian[1]));
  }
  return null;
}

/** Mezzanotte del giorno della data: i confronti non dipendono dall'ora. */
function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

/** Sposta la data di giorni interi: il mese corto non sbaglia il conto. */
function shiftDays(date: Date, days: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function within(time: number, from: Date, to: Date): boolean {
  return time >= from.getTime() && time <= to.getTime();
}

/** Importo in euro da un campo scritto a mano: "250.000" vale 250000. */
function amountOf(value?: string): number {
  const digits = String(value || "").replace(/[^\d.,]/g, "");
  if (!/\d/.test(digits)) {
    return 0;
  }
  const trailing = /[.,](\d+)$/.exec(digits);
  const normalized =
    trailing && trailing[1].length <= 2
      ? `${digits.slice(0, -trailing[1].length - 1).replace(/[.,]/g, "")}.${trailing[1]}`
      : digits.replace(/[.,]/g, "");
  const amount = Number(normalized);
  return Number.isFinite(amount) ? amount : 0;
}

function count(value: number) {
  return new Intl.NumberFormat("it-IT").format(value);
}

function pad(value: number) {
  return String(value).padStart(2, "0");
}

/**
 * Nuovi record del periodo (oggi compreso) contro i giorni precedenti.
 * Restituisce null quando manca uno dei due lati: meglio nessun numero
 * che un +100% nato dal vuoto.
 */
function periodChange(records: { updatedAt?: string }[], days: PeriodDays, today: Date): number | null {
  const end = startOfDay(today);
  const start = shiftDays(end, -(days - 1));
  const before = shiftDays(start, -days);
  let current = 0;
  let previous = 0;

  records.forEach((record) => {
    const date = parseDate(record.updatedAt);
    if (!date) {
      return;
    }
    const time = startOfDay(date).getTime();
    if (within(time, start, end)) {
      current += 1;
    } else if (within(time, before, shiftDays(start, -1))) {
      previous += 1;
    }
  });

  if (!current || !previous) {
    return null;
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

/** Attività registrate nel periodo. */
function activitiesInPeriod(data: CrmData, days: PeriodDays, today: Date): number {
  const end = startOfDay(today);
  const start = shiftDays(end, -(days - 1));
  return data.activities.filter((activity) => {
    const date = parseDate(activity.updatedAt);
    return date !== null && within(startOfDay(date).getTime(), start, end);
  }).length;
}

/* ------------------------------------------------------------------ */
/* Ambito account                                                      */
/* ------------------------------------------------------------------ */

/** Chiavi con cui il CRM scrive il nome di chi lavora un record. */
function accountKeys(account: DashboardAccount): Set<string> {
  const keys = new Set<string>();
  const add = (value?: string) => {
    const text = String(value || "").trim().toLowerCase();
    if (text) {
      keys.add(text);
    }
  };
  add(account.name);
  add(account.name.split(" ")[0]);
  add(account.email?.split("@")[0]?.split(".")[0]);
  return keys;
}

function matchAccount(value: string | undefined, keys: Set<string>): boolean {
  const text = String(value || "").trim().toLowerCase();
  return Boolean(text) && keys.has(text);
}

/**
 * Tiene solo i record dell'account scelto.
 * Un record senza nome agente resta visibile solo con "Tutti gli account":
 * attribuirlo a qualcuno sarebbe un dato inventato.
 */
export function scopeCrmData(data: CrmData, account: DashboardAccount | null): CrmData {
  if (!account) {
    return data;
  }
  const keys = accountKeys(account);
  return {
    ...data,
    properties: data.properties.filter((property) => matchAccount(property.owner, keys)),
    contacts: data.contacts.filter((contact) => matchAccount(contact.owner, keys)),
    activities: data.activities.filter((activity) => matchAccount(activity.owner, keys)),
    deals: data.deals.filter((deal) => matchAccount(deal.agent, keys)),
    leases: data.leases.filter((lease) => matchAccount(lease.agent, keys)),
    mandates: data.mandates.filter((mandate) => matchAccount(mandate.agent, keys)),
    goals: data.goals.filter((goal) => matchAccount(goal.owner, keys)),
  };
}

/* ------------------------------------------------------------------ */
/* Entrate                                                             */
/* ------------------------------------------------------------------ */

type CashEvent = { date: Date; amount: number };

/** Provvigioni pagate e canoni incassati, con la loro data. */
function collections(data: CrmData): CashEvent[] {
  const events: CashEvent[] = [];

  data.deals.forEach((deal) => {
    const date = parseDate(deal.commissionPaidAt);
    const amount = amountOf(deal.commissionEarned || deal.commissionAmount);
    if (date && amount) {
      events.push({ date, amount });
    }
  });

  data.leases.forEach((lease) => {
    lease.payments.forEach((payment) => {
      const amount = amountOf(payment.amount);
      // Incassato senza data di pagamento: vale il giorno della scadenza.
      const date = parseDate(payment.paidAt) ?? (payment.status === "Incassato" ? parseDate(payment.dueDate) : null);
      if (date && amount) {
        events.push({ date, amount });
      }
    });
  });

  return events;
}

/**
 * Canoni non pagati: lo scaduto non ha periodo (un canone fermo da mesi
 * resta visibile), l'in arrivo guarda i prossimi giorni del periodo.
 */
function pendingPayments(data: CrmData, today: Date, horizon: Date) {
  let overdue = 0;
  let upcoming = 0;

  data.leases.forEach((lease) => {
    lease.payments.forEach((payment) => {
      const paidDate = parseDate(payment.paidAt) ?? (payment.status === "Incassato" ? parseDate(payment.dueDate) : null);
      if (paidDate) {
        return;
      }
      const due = parseDate(payment.dueDate);
      const amount = amountOf(payment.amount);
      if (!due || !amount) {
        return;
      }
      const time = due.getTime();
      if (time < today.getTime()) {
        overdue += amount;
      } else if (time <= horizon.getTime()) {
        upcoming += amount;
      }
    });
  });

  return { overdue, upcoming };
}

type SeriesRange = { from: Date; to: Date; label: string };

/** Blocchi del grafico: il periodo scelto decide quanto è fine la lettura. */
function seriesRanges(days: PeriodDays, today: Date): SeriesRange[] {
  const end = startOfDay(today);

  if (days === 7) {
    return Array.from({ length: 7 }, (_, index) => {
      const day = shiftDays(end, index - 6);
      return { from: day, to: day, label: weekdays.format(day).replace(".", "") };
    });
  }

  if (days === 30) {
    return Array.from({ length: 5 }, (_, index) => {
      const from = shiftDays(end, -29 + index * 6);
      return { from, to: shiftDays(from, 5), label: `${pad(from.getDate())}/${pad(from.getMonth() + 1)}` };
    });
  }

  return Array.from({ length: 3 }, (_, index) => {
    const month = new Date(end.getFullYear(), end.getMonth() - (2 - index), 1);
    const to = new Date(month.getFullYear(), month.getMonth() + 1, 0);
    return { from: month, to, label: shortMonths[month.getMonth()] };
  });
}

function revenueSeries(events: CashEvent[], days: PeriodDays, today: Date): ChartPoint[] {
  return seriesRanges(days, today).map((range) => ({
    label: range.label,
    value: events.reduce(
      (sum, event) => (within(event.date.getTime(), range.from, range.to) ? sum + event.amount : sum),
      0,
    ),
  }));
}

/* ------------------------------------------------------------------ */
/* Immobili recenti                                                    */
/* ------------------------------------------------------------------ */

function propertyState(status: string): RecentState {
  if (/vendut|chius|rogit|affittat|conclus/i.test(status)) {
    return "ok";
  }
  if (/pers|ritirat|annull|non disponibil/i.test(status)) {
    return "lost";
  }
  return "open";
}

function propertyValue(price: string): string {
  const amount = amountOf(price);
  return amount > 0 ? formatEuro(amount) : price || "-";
}

function recentProperties(properties: PropertyRecord[]): RecentRow[] {
  return [...properties]
    .sort((first, second) => {
      const firstTime = parseDate(first.updatedAt)?.getTime() ?? 0;
      const secondTime = parseDate(second.updatedAt)?.getTime() ?? 0;
      return secondTime - firstTime;
    })
    .slice(0, 5)
    .map((property) => ({
      id: property.id,
      title: property.title || "Immobile senza titolo",
      detail: [property.zone, property.owner].filter(Boolean).join(" · ") || "Dati da completare",
      value: propertyValue(property.price),
      state: propertyState(property.status),
      stateLabel: property.status || "Da lavorare",
    }));
}

/**
 * Numeri del cruscotto letti dal CRM.
 * Una sola funzione: quando i dati arrivano dalle API, cambia solo la fonte di `CrmData`.
 */
export function buildDashboardData(
  data: CrmData,
  options: { days?: PeriodDays; today?: Date } = {},
): DashboardData {
  const days = options.days ?? 30;
  const today = options.today ?? new Date();
  const end = startOfDay(today);
  const start = shiftDays(end, -(days - 1));
  const horizon = shiftDays(end, days);

  const events = collections(data);
  const collected = events.reduce((sum, event) => (within(event.date.getTime(), start, end) ? sum + event.amount : sum), 0);
  const pending = pendingPayments(data, end, horizon);
  const openDeals = data.deals.filter((deal) => deal.stage !== "Chiusa" && deal.stage !== "Persa").length;

  return {
    stats: [
      {
        id: "properties",
        title: "Immobili in archivio",
        value: count(data.properties.length),
        change: periodChange(data.properties, days, today),
        icon: Building2,
        gradient: "wine",
      },
      {
        id: "contacts",
        title: "Contatti in rubrica",
        value: count(data.contacts.length),
        change: periodChange(data.contacts, days, today),
        icon: UsersRound,
        gradient: "crimson",
      },
      {
        id: "deals",
        title: "Trattative aperte",
        value: count(openDeals),
        change: periodChange(data.deals, days, today),
        icon: Handshake,
        gradient: "ember",
      },
      {
        id: "activities",
        title: "Attività nel periodo",
        value: count(activitiesInPeriod(data, days, today)),
        change: periodChange(data.activities, days, today),
        icon: MessageSquareText,
        gradient: "ash",
      },
    ],
    series: revenueSeries(events, days, today),
    revenue: { collected, overdue: pending.overdue, upcoming: pending.upcoming },
    recent: recentProperties(data.properties),
  };
}
