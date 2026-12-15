#!/usr/bin/env node
/**
 * Verifica headless che il body resti coperto dagli shell anche sulle pagine autenticate.
 *
 * Fa il login con un account di test, apre /suite e /crm#start/start-dashboard e, per ognuna,
 * confronta due catture full-page: la pagina reale e la stessa con `body { background: #ff00ff }`
 * forzato. Se i pixel non cambiano, nessuno shell lascia trasparire il body (la regola background
 * sul body è morta anche lì); se cambiano, numero e riquadro dei pixel diversi dicono dove affiora.
 *
 * Le credenziali si leggono SOLO dall'ambiente e non vengono stampate, salvate o messe in un file;
 * gli screenshot restano in memoria e non vengono scritti su disco.
 *
 *   export FENIX_TEST_EMAIL=...     (account di test con status "Attivo")
 *   export FENIX_TEST_PASSWORD=...
 *   node scripts/check-body-coverage.js
 *
 * Opzioni:
 *   --base-url <url>      indirizzo del dev server (default http://127.0.0.1:5173)
 *   --browser <percorso>  eseguibile Chromium (default: primo trovato fra Brave/Chrome/Chromium/Edge)
 *   --help                questo testo
 *
 * Variabili accettate: FENIX_TEST_EMAIL, FENIX_TEST_PASSWORD, BASE_URL, BROWSER_PATH,
 * BROWSERLESS_TOKEN, BROWSERLESS_ENDPOINT.
 *
 * Con BROWSERLESS_TOKEN nell'ambiente lo script si collega a un browser gestito da Browserless
 * (endpoint di default wss://production-sfo.browserless.io, vedi docs/BROWSERLESS.md) invece
 * di avviare un Chromium locale: in quel caso --base-url deve puntare a un indirizzo pubblico.
 * Senza token resta il browser locale come prima.
 *
 * Richiede il dev server già avviato (`npm run dev`) oppure un --base-url pubblico,
 * e `playwright-core` (devDependency).
 * Codice di uscita: 0 se tutte le rotte restano coperte, 1 se una no o se qualcosa va storto.
 */
import { existsSync } from "node:fs";

const ROUTES = ["/suite", "/crm#start/start-dashboard"];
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
const SHELL_SELECTORS = [
  ".workspace-shell",
  ".suite-selector-shell",
  ".pws-shell",
  ".telefonista-shell",
  ".rpo-shell",
  ".plan-shell",
  ".login-screen",
];
const BROWSER_CANDIDATES = [
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
  "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/usr/bin/chromium-browser",
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe",
];

function usage() {
  console.log("Uso: FENIX_TEST_EMAIL=... FENIX_TEST_PASSWORD=... node scripts/check-body-coverage.js [opzioni]");
  console.log("  --base-url <url>      dev server (default http://127.0.0.1:5173)");
  console.log("  --browser <percorso>  eseguibile Chromium (default: Brave/Chrome/Chromium/Edge)");
  console.log("Le credenziali restano nell'ambiente: lo script non le stampa né le salva.");
  console.log("Con BROWSERLESS_TOKEN si collega a Browserless invece del browser locale (docs/BROWSERLESS.md).");
}

function readOptions(argv) {
  const options = {
    baseUrl: process.env.BASE_URL || "http://127.0.0.1:5173",
    browser: process.env.BROWSER_PATH || "",
    help: false,
  };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    if (flag === "--base-url") {
      options.baseUrl = String(argv[i + 1] || "").trim();
      i += 1;
    } else if (flag === "--browser") {
      options.browser = String(argv[i + 1] || "").trim();
      i += 1;
    } else if (flag === "--help" || flag === "-h") {
      options.help = true;
    } else {
      throw new Error(`Opzione non riconosciuta: ${flag}`);
    }
  }
  if (!options.baseUrl) throw new Error("--base-url non può essere vuoto.");
  return options;
}

function findBrowser(explicit) {
  if (explicit) {
    if (!existsSync(explicit)) throw new Error(`Browser non trovato: ${explicit}`);
    return explicit;
  }
  const found = BROWSER_CANDIDATES.find((candidate) => existsSync(candidate));
  if (!found) {
    throw new Error(
      "Nessun browser Chromium trovato: installa Chrome/Chromium/Brave oppure passa --browser <percorso>.",
    );
  }
  return found;
}

/** Confronto pixel fra due PNG, fatto dentro una pagina vuota (nessuna dipendenza extra). */
async function comparePng(scratchPage, first, second) {
  return scratchPage.evaluate(async ([a, b]) => {
    const load = (src) =>
      new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = () => reject(new Error("PNG illeggibile"));
        image.src = `data:image/png;base64,${src}`;
      });
    const [left, right] = await Promise.all([load(a), load(b)]);
    if (left.width !== right.width || left.height !== right.height) return { diff: -1, total: 0, bbox: null };
    const canvas = document.createElement("canvas");
    canvas.width = left.width;
    canvas.height = left.height;
    const context = canvas.getContext("2d");
    context.drawImage(left, 0, 0);
    const pixelsLeft = context.getImageData(0, 0, canvas.width, canvas.height).data;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(right, 0, 0);
    const pixelsRight = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let diff = 0;
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -1;
    let maxY = -1;
    for (let y = 0; y < canvas.height; y += 1) {
      for (let x = 0; x < canvas.width; x += 1) {
        const i = (y * canvas.width + x) * 4;
        if (
          pixelsLeft[i] !== pixelsRight[i] ||
          pixelsLeft[i + 1] !== pixelsRight[i + 1] ||
          pixelsLeft[i + 2] !== pixelsRight[i + 2]
        ) {
          diff += 1;
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
          if (y < minY) minY = y;
          if (y > maxY) maxY = y;
        }
      }
    }
    return {
      diff,
      total: canvas.width * canvas.height,
      bbox: diff > 0 ? [minX, minY, maxX, maxY] : null,
    };
  }, [first.toString("base64"), second.toString("base64")]);
}

/** Fotografa la pagina, forza il background del body e rifotografa: il delta è ciò che il body mostra. */
async function measureRoute(page, scratchPage, baseUrl, route) {
  await page.goto(baseUrl + route, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForSelector(SHELL_SELECTORS.join(","), { timeout: 30000 }).catch(() => null);
  await page.waitForTimeout(1200);
  await page.evaluate(() => document.querySelectorAll(".fcb-banner").forEach((node) => node.remove()));
  // Ferma animazioni e transizioni: rumore in meno fra le due catture.
  await page.addStyleTag({
    content: "*,*::before,*::after{animation:none !important;transition:none !important}",
  });
  await page.waitForTimeout(250);

  const geometry = await page.evaluate((shellSelectors) => {
    const element = shellSelectors.map((selector) => document.querySelector(selector)).find(Boolean);
    const rect = element ? element.getBoundingClientRect() : null;
    const bodyRect = document.body.getBoundingClientRect();
    return {
      path: `${location.pathname}${location.hash}`,
      shell: element ? element.className : null,
      shellSize: rect ? [Math.round(rect.width), Math.round(rect.height)] : null,
      bodySize: [Math.round(bodyRect.width), Math.round(bodyRect.height)],
      viewport: [window.innerWidth, window.innerHeight],
      documentHeight: document.documentElement.scrollHeight,
    };
  }, SHELL_SELECTORS);

  const before = await page.screenshot({ fullPage: true });
  await page.addStyleTag({ content: "body{background:#ff00ff !important}" });
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
  const after = await page.screenshot({ fullPage: true });
  const delta = await comparePng(scratchPage, before, after);

  return { route, ...geometry, ...delta, loggedOut: geometry.path.startsWith("/login") };
}

async function login(page, baseUrl, email, password) {
  await page.goto(`${baseUrl}/login`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForSelector('form.login-form input[name="email"]', { timeout: 30000 });
  const captchaVisible = await page
    .locator(".login-captcha")
    .isVisible()
    .catch(() => false);
  await page.fill('form.login-form input[name="email"]', email);
  await page.fill('form.login-form input[name="password"]', password);
  await page.click('form.login-form button[type="submit"]');

  const outcome = await page
    .waitForFunction(
      () => {
        const error = document.querySelector(".login-error");
        if (error && error.textContent && error.textContent.trim()) return "error";
        return location.pathname !== "/login" ? "ok" : false;
      },
      { timeout: 45000 },
    )
    .then((handle) => handle.jsonValue())
    .catch(() => "timeout");

  if (outcome === "error") {
    const message = (await page.textContent(".login-error").catch(() => "")) || "errore non riportato";
    return { ok: false, reason: message.trim(), captchaVisible };
  }
  if (outcome !== "ok") {
    return {
      ok: false,
      reason: captchaVisible
        ? "accesso non completato: c'e' un captcha anti-bot da risolvere, quindi lo script headless non puo' proseguire"
        : "accesso non completato entro 45s",
      captchaVisible,
    };
  }
  // La verifica della sessione passa da Supabase: aspetta che l'area riservata sia montata.
  await page.waitForTimeout(2500);
  return { ok: true, captchaVisible };
}

async function main() {
  const options = readOptions(process.argv.slice(2));
  if (options.help) {
    usage();
    return;
  }

  const email = String(process.env.FENIX_TEST_EMAIL || "").trim();
  const password = String(process.env.FENIX_TEST_PASSWORD || "");
  if (!email || !password) {
    throw new Error(
      "Mancano le credenziali di test: esporta FENIX_TEST_EMAIL e FENIX_TEST_PASSWORD (restano nell'ambiente).",
    );
  }

  const token = String(process.env.BROWSERLESS_TOKEN || "").trim();
  let chromium;
  try {
    ({ chromium } = await import("playwright-core"));
  } catch {
    throw new Error("playwright-core non è installato: eseguilo con npm (è fra le devDependencies).");
  }

  let browser;
  let browserLabel;
  if (token) {
    const endpoint = browserlessUrl(token);
    browser = await chromium.connectOverCDP(endpoint.href);
    browserLabel = `Browserless (${endpoint.href.replace(/[?#].*$/, "")})`;
  } else {
    browserLabel = findBrowser(options.browser);
    browser = await chromium.launch({ executablePath: browserLabel, headless: true });
  }
  const results = [];
  let loginInfo = { ok: false, reason: "login non tentato" };
  try {
    const context =
      browser.contexts()[0] || (await browser.newContext({ viewport: { width: 1280, height: 860 } }));
    const page = await context.newPage();
    await page.setViewportSize({ width: 1280, height: 860 });
    const scratchPage = await context.newPage();

    loginInfo = await login(page, options.baseUrl, email, password);
    if (loginInfo.ok) {
      for (const route of ROUTES) {
        results.push(await measureRoute(page, scratchPage, options.baseUrl, route));
      }
    }
  } finally {
    await browser.close().catch(() => {});
  }

  const covered = results.filter((item) => item.diff === 0 && !item.loggedOut);

  console.log("Copertura del body sulle pagine autenticate");
  console.log(`Dev server: ${options.baseUrl}`);
  console.log(`Browser: ${browserLabel}`);
  console.log("");
  if (!loginInfo.ok) {
    console.log(`LOGIN FALLITO: ${loginInfo.reason}`);
    console.log("Le credenziali arrivano da FENIX_TEST_EMAIL / FENIX_TEST_PASSWORD e non vengono salvate.");
  } else {
    console.log(`Login riuscito${loginInfo.captchaVisible ? " (captcha presente e superato)" : ""}.`);
    console.log("");
    for (const item of results) {
      const label = item.loggedOut
        ? "NON VERIFICATA (rimbalzata su /login: sessione persa)"
        : item.diff < 0
          ? "NON CONFRONTABILE (catture di dimensioni diverse)"
          : item.diff === 0
            ? "BODY COPERTO"
            : "BODY VISIBILE";
      console.log(`[${label}] ${item.route}`);
      console.log(
        `  shell=${item.shell || "(nessuno)"} shellSize=${JSON.stringify(item.shellSize)} ` +
          `body=${JSON.stringify(item.bodySize)} viewport=${JSON.stringify(item.viewport)} doc=${item.documentHeight}`,
      );
      console.log(
        `  pixel diversi=${item.diff} su ${item.total}` +
          (item.bbox ? ` — riquadro [x1,y1,x2,y2]=${JSON.stringify(item.bbox)}` : ""),
      );
      console.log("");
    }
  }

  if (!loginInfo.ok || results.length !== ROUTES.length || covered.length !== ROUTES.length) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  const token = String(process.env.BROWSERLESS_TOKEN || "").trim();
  console.error(`Errore: ${redactToken(message, token)}`);
  process.exitCode = 1;
});
