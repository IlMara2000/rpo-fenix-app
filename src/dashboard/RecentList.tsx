import type { RecentRow } from "./data";

export function RecentList({ rows }: { rows: RecentRow[] }) {
  if (!rows.length) {
    return (
      <p className="dash-panel-empty">
        Nessun immobile in archivio. Aggiungi la prima scheda da Immobili → Nuovo.
      </p>
    );
  }

  return (
    <ul className="recent-list">
      {rows.map((row) => (
        <li className="recent-row" key={row.id}>
          <div className="recent-main">
            <p className="recent-title" title={row.title}>
              {row.title}
            </p>
            <p className="recent-detail">{row.detail}</p>
          </div>

          <div className="recent-end">
            <span className="recent-value">{row.value}</span>
            <span className="recent-status" data-state={row.state}>
              {row.stateLabel}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
