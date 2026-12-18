import { lazy, Suspense, useEffect } from "react";
import { ArrowLeft, Loader2 } from "lucide-react";

const Plan3DGenerator = lazy(() =>
  import("./AI/Plan3DGenerator").then((module) => ({ default: module.Plan3DGenerator })),
);

type PlanimetrieToolProps = {
  onNavigate: (path: string) => void;
};

export function PlanimetrieTool({ onNavigate }: PlanimetrieToolProps) {
  useEffect(() => {
    document.title = "Fenix Group | Planimetrie";
  }, []);

  return (
    <main className="plan-shell">
      <header className="plan-header">
        <button
          type="button"
          onClick={() => {
            if (window.history.length > 1) {
              window.history.back();
              return;
            }
            onNavigate("/");
          }}
        >
          <ArrowLeft size={17} />
          Indietro
        </button>
        <img src="/logo.png" alt="Fenix Group" />
        <button type="button" onClick={() => onNavigate("/crm")}>
          CRM
        </button>
      </header>

      <section className="plan-hero">
        <div>
          <span className="system-label">Da JPG a planimetria arredata</span>
          <h1>Planimetrie</h1>
        </div>
      </section>

      <Suspense
        fallback={
          <section className="plan-ai-loading">
            <Loader2 className="spin" size={22} />
            Caricamento del modulo Planimetrie…
          </section>
        }
      >
        <Plan3DGenerator />
      </Suspense>
    </main>
  );
}
