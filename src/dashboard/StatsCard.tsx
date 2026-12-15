import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import type { GradientToken } from "./data";

type StatsCardProps = {
  title: string;
  value: string;
  /** Variazione in percentuale; null se i dati non bastano a calcolarla. */
  change: number | null;
  /** Testo sotto la percentuale: dice quale periodo si confronta. */
  note: string;
  icon: LucideIcon;
  gradient: GradientToken;
};

export function StatsCard({ title, value, change, note, icon: Icon, gradient }: StatsCardProps) {
  const reduceMotion = useReducedMotion();
  const positive = (change ?? 0) >= 0;
  const TrendIcon = positive ? ArrowUpRight : ArrowDownRight;

  return (
    <motion.div
      className="stat-slot"
      variants={{
        hidden: { opacity: 0, y: reduceMotion ? 0 : 14 },
        show: { opacity: 1, y: 0 },
      }}
      whileHover={reduceMotion ? undefined : { y: -5 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
    >
      <span className="stat-glow" data-gradient={gradient} aria-hidden="true" />

      <div className="glass-card stat-card">
        <div className="stat-body">
          <p className="stat-title">{title}</p>
          <p className="stat-value">{value}</p>
          {change === null ? null : (
            <p className={`stat-change ${positive ? "is-up" : "is-down"}`}>
              <TrendIcon size={16} aria-hidden="true" />
              <span>{Math.abs(change).toFixed(1)}%</span>
              <span className="stat-change-note">{note}</span>
            </p>
          )}
        </div>

        <span className="stat-icon" data-gradient={gradient} aria-hidden="true">
          <Icon size={22} />
        </span>
      </div>
    </motion.div>
  );
}
