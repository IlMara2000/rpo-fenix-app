import type { ReactNode } from "react";
import { useConsent } from "./consentContext";

export function CookieSettingsLink({
  className,
  children = "Preferenze cookie",
}: {
  className?: string;
  children?: ReactNode;
}) {
  const { openPreferences } = useConsent();
  return (
    <button
      type="button"
      className={className ? `fcb-link ${className}` : "fcb-link"}
      onClick={openPreferences}
    >
      {children}
    </button>
  );
}
