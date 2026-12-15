# fenix-suite

## Hook pre-commit

Dopo il clone abilita il controllo che blocca il commit di file di credenziali (`.env*`, `*.pem`, `*.key`, `*.p12`, `id_rsa`, `secrets`/`credentials`):

```sh
./scripts/install-hooks.sh
```

## Browserless

Per usare browser gestiti da Browserless negli script Playwright (per esempio `scripts/check-body-coverage.js`), crea un token su [browserless.io/account](https://browserless.io/account/) ed esporta `BROWSERLESS_TOKEN`. Istruzioni complete in [docs/BROWSERLESS.md](docs/BROWSERLESS.md).
