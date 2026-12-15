#!/usr/bin/env node
/**
 * Esempio minimo: apre una pagina pubblica in un browser gestito da Browserless.
 *
 *   export BROWSERLESS_TOKEN=...     (token da browserless.io/account)
 *   node scripts/browserless-example.js
 *
 * Variabili accettate: BROWSERLESS_TOKEN (obbligatoria), BROWSERLESS_ENDPOINT
 * (facoltativa, default wss://production-sfo.browserless.io; per l'Europa
 * wss://production-ams.browserless.io). Il token viene aggiunto all'endpoint
 * dallo script: non serve scriverlo nell'indirizzo.
 *
 * Il token si legge solo dall'ambiente e non viene stampato né salvato.
 */
import { chromium } from "playwright-core";

const PUBLIC_URL = "https://example.com/";
const BROWSERLESS_ENDPOINT_DEFAULT = "wss://production-sfo.browserless.io";

function browserlessUrl(token) {
  const raw = String(process.env.BROWSERLESS_ENDPOINT || "").trim() || BROWSERLESS_ENDPOINT_DEFAULT;
  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("BROWSERLESS_ENDPOINT non è un indirizzo valido.");
  }
  url.searchParams.set("token", token);
  return url;
}

function redactToken(message, token) {
  return token
    ? message.split(encodeURIComponent(token)).join("***").split(token).join("***")
    : message;
}

async function main() {
  const token = String(process.env.BROWSERLESS_TOKEN || "").trim();
  if (!token) {
    throw new Error("Manca BROWSERLESS_TOKEN: esportalo nell'ambiente (vedi docs/BROWSERLESS.md).");
  }
  const endpoint = browserlessUrl(token);
  const browser = await chromium.connectOverCDP(endpoint.href);
  try {
    const context = browser.contexts()[0] || (await browser.newContext());
    const page = await context.newPage();
    await page.goto(PUBLIC_URL, { waitUntil: "domcontentloaded", timeout: 45000 });
    console.log(`Pagina: ${PUBLIC_URL}`);
    console.log(`Titolo: ${await page.title()}`);
  } finally {
    await browser.close().catch(() => {});
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  const token = String(process.env.BROWSERLESS_TOKEN || "").trim();
  console.error(`Errore: ${redactToken(message, token)}`);
  process.exitCode = 1;
});
