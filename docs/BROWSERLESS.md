# Browserless

Browserless offre browser Chromium gestiti nel cloud. Il progetto li usa con `playwright-core`,
la stessa libreria già usata dagli script Playwright locali.

## Token

1. Accedi o crea un account su [browserless.io](https://browserless.io/account/).
2. Copia l'API token dalla dashboard.
3. Esportalo solo nell'ambiente della shell, senza scriverlo nel repository:

   ```sh
   export BROWSERLESS_TOKEN=...
   ```

   `.env.example` elenca `BROWSERLESS_TOKEN=` vuoto. I file `.env*` locali sono ignorati da Git.

## Esempio minimo

Apre `https://example.com/` in un browser Browserless e stampa il titolo:

```sh
node scripts/browserless-example.js
```

Variabile facoltativa (uguale per entrambi gli script):

- `BROWSERLESS_ENDPOINT`: endpoint da usare (default `wss://production-sfo.browserless.io`,
  per l'Europa `wss://production-ams.browserless.io`). Può avere un percorso o parametri
  (per esempio `/chromium`); lo script aggiunge `token` da solo e non lo stampa.

## `scripts/check-body-coverage.js`

Se `BROWSERLESS_TOKEN` è presente nell'ambiente, lo script si collega a Browserless con
`chromium.connectOverCDP` invece di avviare un Chromium locale. Senza token il comportamento
resta quello di prima. Il browser remoto non raggiunge `127.0.0.1`, quindi con Browserless
passa un indirizzo pubblico:

```sh
export FENIX_TEST_EMAIL=...
export FENIX_TEST_PASSWORD=...
node scripts/check-body-coverage.js --base-url https://grfenix.vercel.app
```

Gli altri script Playwright (`tests/recovery-flow.e2e.test.js`, `scripts/check-authenticated-shells.js`)
restano invariati.
