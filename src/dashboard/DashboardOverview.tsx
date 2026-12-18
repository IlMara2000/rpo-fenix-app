import { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import type { CrmData } from "../crm/kit";
import { formatEuro } from "../crm/operationsDomain";
import { StatsCard } from "./StatsCard";
import { RevenueChart } from "./RevenueChart";
import { RecentList } from "./RecentList";
import {
  buildDashboardData,
  periodOptions,
  scopeCrmData,
  type DashboardAccount,
  type PeriodDays,
} from "./data";

const periodLabels: Record<PeriodDays, string> = {
  7: "Ultimi 7 giorni",
  30: "Ultimi 30 giorni",
  90: "Ultimi 90 giorni",
};

/**
 * Blocco cruscotto della pagina Oggi: filtri, statistiche, entrate e lista recente.
 * Il periodo decide variazione e grafico, l'account decide i record letti.
 */
export function DashboardOverview({
  data,
  accounts,
  scopeLabel,
}: {
  data: CrmData;
  accounts: DashboardAccount[];
  scopeLabel: string;
}) {
  const reduceMotion = useReducedMotion();
  const [days, setDays] = useState<PeriodDays>(30);
  const [accountId, setAccountId] = useState("");

  const dashboard = useMemo(() => {
    const account = accounts.find((item) => item.id === accountId) ?? null;
    return buildDashboardData(scopeCrmData(data, account), { days });
  }, [accounts, accountId, data, days]);

  const { collected, overdue, upcoming } = dashboard.revenue;
  const hasMoney = collected + overdue + upcoming > 0;

  return (
    <>
      <section className="dash-filters" aria-label="Filtri del cruscotto">
        <div className="dash-period" role="group" aria-label="Periodo">
          {periodOptions.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === days}
              data-active={option === days ? "true" : "false"}
              onClick={() => setDays(option)}
            >
              {option} giorni
            </button>
          ))}
        </div>

        {accounts.length > 1 ? (
          <label className="dash-account">
            <span>Account</span>
            <select value={accountId} onChange={(event) => setAccountId(event.target.value)}>
              <option value="">Tutti gli account</option>
              {accounts.map((account) => (
                <option key={account.id} value={account.id}>
                  {account.name}
                </option>
              ))}
            </select>
          </label>
        ) : (
          <span className="dash-account-static">Vista: {scopeLabel}</span>
        )}
      </section>

      <motion.section
        className="stats-grid"
        aria-label="Statistiche principali"
        initial="hidden"
        animate="show"
        variants={{
          hidden: {},
          show: { transition: { staggerChildren: reduceMotion ? 0 : 0.08 } },
        }}
      >
        {dashboard.stats.map((card) => (
          <StatsCard
            key={card.id}
            title={card.title}
            value={card.value}
            change={card.change}
            note={`vs ${days} giorni prima`}
            icon={card.icon}
            gradient={card.gradient}
          />
        ))}
      </motion.section>

      <section className="dash-grid" aria-label="Andamento e immobili recenti">
        <article className="glass-card dash-panel">
          <div className="dash-panel-head">
            <div>
              <h2 className="dash-panel-title">Entrate</h2>
              <p className="dash-panel-note">
                Incassato e in arrivo nel periodo scelto. Lo scaduto conta tutti i canoni non pagati, senza
                limite di periodo.
              </p>
            </div>
            <span className="dash-panel-tag">{periodLabels[days]}</span>
          </div>

          <div className="dash-money">
            <div className="dash-money-item" data-tone="in">
              <span className="dash-money-label">Incassato</span>
              <strong className="dash-money-value">{formatEuro(collected)}</strong>
            </div>
            <div className="dash-money-item" data-tone="late">
              <span className="dash-money-label">Scaduto</span>
              <strong className="dash-money-value">{formatEuro(overdue)}</strong>
            </div>
            <div className="dash-money-item">
              <span className="dash-money-label">In arrivo</span>
              <strong className="dash-money-value">{formatEuro(upcoming)}</strong>
            </div>
          </div>

          {!hasMoney ? (
            <p className="dash-panel-empty">
              Nessuna entrata registrata: aggiungi canoni da Locazioni o provvigioni da Trattative.
            </p>
          ) : collected > 0 ? (
            <RevenueChart data={dashboard.series} />
          ) : (
            <p className="dash-panel-empty">
              Nessun incasso negli ultimi {days} giorni: prova un periodo più lungo.
            </p>
          )}
        </article>

        <article className="glass-card dash-panel">
          <div className="dash-panel-head">
            <h2 className="dash-panel-title">Immobili recenti</h2>
          </div>
          <RecentList rows={dashboard.recent} />
        </article>
      </section>
    </>
  );
}
