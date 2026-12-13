# Cloudflare Pages — rpo-fenix-app

Frontend SPA + Pages Functions in `functions/api/`, che riusano senza
modifiche gli handler Vercel in `api/` tramite
`functions/_lib/vercel-adapter.js`. Vercel resta attivo in parallelo.

Route migrate:
- `/api/planimetrie-3d` (Hugging Face via fetch, auth Supabase)
- `/api/planimetrie` (stub 410, endpoint sostituito)
- `/api/cyborg/import-census` (stub 410, endpoint dismesso)

Route NON migrate:
- `/api/converter` e `/api/scanner` sono funzioni Python Vercel
  (`api/converter.py`, `api/scanner.py`) basate su pandas/openpyxl.
  Le Pages Functions sono solo JavaScript/TypeScript: su Cloudflare
  queste due route rispondono con il fallback SPA finché non vengono
  riscritte in JS (parsing XLSX + porting delle validazioni anti
  zip-bomb in `server/uploads.py`) o spostate su un servizio Python
  separato. Su Vercel continuano a funzionare.

Nota: `maxDuration: 120` di Vercel non ha equivalente da configurare su
Pages; l'attesa delle risposte Hugging Face è I/O, non CPU.

## Variabili da impostare su Cloudflare Pages (Production e Preview)

Frontend (build-time, prefisso VITE_):
- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_PUBLISHABLE_KEY`
- `VITE_SUPABASE_CAPTCHA_PROVIDER`
- `VITE_SUPABASE_CAPTCHA_SITE_KEY`

Server (secret):
- `HF_TOKEN` (senza, `/api/planimetrie-3d` risponde col fallback locale)

Opzionali:
- `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY` (fallback: le `VITE_*` sopra;
  servono anche alle funzioni Python su Vercel)
- `HF_3D_MODEL`, `HF_3D_VISION_MODEL`, `HF_3D_IMAGE_MODEL` (default nel codice)

Non servono su Cloudflare (solo script locali): `SUPABASE_SERVICE_ROLE_KEY`,
`SUPABASE_ACCESS_TOKEN`/`SUPABASE_MANAGEMENT_TOKEN`/`SUPABASE_PAT`,
`FENIX_TEST_EMAIL`, `FENIX_TEST_PASSWORD`, `BASE_URL`, `BROWSER_PATH`.
