import { createContext, useContext } from "react";
import type { ConsentCategory, ConsentChoices, ConsentState } from "./consent";

export type ConsentContextValue = {
  state: ConsentState | null;
  bannerOpen: boolean;
  preferencesOpen: boolean;
  openPreferences: () => void;
  closePreferences: () => void;
  save: (choices: ConsentChoices) => void;
  acceptAll: () => void;
  rejectAll: () => void;
  withdraw: () => void;
  isAllowed: (category: ConsentCategory) => boolean;
};

export const ConsentContext = createContext<ConsentContextValue | null>(null);

export function useConsent(): ConsentContextValue {
  const value = useContext(ConsentContext);
  if (!value) throw new Error("useConsent() va usato dentro <ConsentProvider>");
  return value;
}
