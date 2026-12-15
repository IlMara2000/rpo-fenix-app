import type { ChartPoint } from "./data";

/**
 * Grafico ad area in SVG puro: nessuna libreria di grafici.
 * Il viewBox è normalizzato, quindi il disegno si adatta alla larghezza senza overflow.
 */
export function RevenueChart({ data }: { data: ChartPoint[] }) {
  const width = 100;
  const height = 40;
  const top = 3;
  const bottom = 34;

  const max = Math.max(...data.map((point) => point.value), 1);
  const step = data.length > 1 ? width / (data.length - 1) : width;

  const x = (index: number) => index * step;
  const y = (value: number) => bottom - (value / max) * (bottom - top);

  const line = data
    .map((point, index) => `${index === 0 ? "M" : "L"}${x(index).toFixed(2)} ${y(point.value).toFixed(2)}`)
    .join(" ");
  const area = `${line} L${width} ${bottom} L0 ${bottom} Z`;

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="none"
        role="img"
        aria-label={`Incassato negli ultimi ${data.length} periodi`}
      >
        <defs>
          <linearGradient id="glass-area-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#ff6b6b" stopOpacity="0.42" />
            <stop offset="100%" stopColor="#cc2b2b" stopOpacity="0" />
          </linearGradient>
        </defs>

        {[0, 0.33, 0.66, 1].map((ratio) => (
          <line
            key={ratio}
            x1="0"
            x2={width}
            y1={top + ratio * (bottom - top)}
            y2={top + ratio * (bottom - top)}
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="1"
            vectorEffect="non-scaling-stroke"
          />
        ))}

        <path d={area} fill="url(#glass-area-fill)" />
        <path
          d={line}
          fill="none"
          stroke="#ff6b6b"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>

      <div className="chart-axis" aria-hidden="true">
        {data.map((point) => (
          <span key={point.label}>{point.label}</span>
        ))}
      </div>
    </div>
  );
}
