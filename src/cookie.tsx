import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ConsentProvider } from "./consent/ConsentProvider";
import { CookiePage } from "./consent/CookiePage";

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Root element not found.");
}

createRoot(rootElement).render(
  <StrictMode>
    <ConsentProvider>
      <CookiePage />
    </ConsentProvider>
  </StrictMode>,
);
