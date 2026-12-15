#!/usr/bin/env node
/**
 * Esempio minimo: apre una pagina pubblica in un browser gestito da Browserless.
 *
 *   export BROWSERLESS_TOKEN=...     (token da browserless.io/account)
 *   node scripts/browserless-example.js
 *
 * Variabili accettate: BROWSERLESS_TOKEN (obbligatoria), BROWSERLESS_ENDPOINT
 * (facoltativa, default wss://production-sfo.browserless.io; per l'Europa
 * wss://production-ams.browserless.io).
 *
 * Il token si legge solo dall'ambiente e non viene stampato né salvato.
 */
import { chromium } from "playwright-core";

const PUBLIC_URL = "https://example.com/";

async function main() {
  const token = String(process.env.BROWSERLESS_TOKEN || "").trim();
  if (!token) {
    throw new Error("Manca BROWSERLESS_TOKEN: esportalo nell'ambiente (vedi docs/BROWSERLESS.md).");
  }
  const endpoint = String(process.env.BROWSERLESS_ENDPOINT || "wss://production-sfo.browserless.io").trim();
  const browser = await chromium.connectOverCDP(`${endpoint}?token=${encodeURIComponent(token)}`);
  try {
    const context = browser.contexts()[0] || (await browser.newContext());
    const page = await context.newPage();
    await page.goto(PUBLIC_URL, { waitUntil: "domcontentloaded", timeout: 45000 });
    console.log(`Pagina: ${PUBLIC_URL}`);
    console.log(`Titolo: ${await page.title()}`);
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  const token = String(process.env.BROWSERLESS_TOKEN || "").trim();
  console.error(`Errore: ${token ? message.split(token).join("***") : message}`);
  process.exitCode = 1;
});
