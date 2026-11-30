import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

// Stessa tecnica di tests/routing.test.js: il .ts viene traspilato e importato,
// così il test prova la funzione vera e non una copia della sua regex.
async function loadModule(relativePath) {
  const source = await readFile(new URL(relativePath, import.meta.url), "utf8");
  const code = ts.transpile(source, { module: ts.ModuleKind.ESNext });
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

const readSource = (relativePath) => readFile(new URL(relativePath, import.meta.url), "utf8");

test("/rpo si apre senza sessione, il resto del gestionale no", async () => {
  const { isPublicPath, requiresSession } = await loadModule("../src/routePolicy.ts");

  for (const path of ["/login", "/rpo", "/rpo/", "/rpo/strumenti", "/RPO", "/Rpo/Strumenti"]) {
    assert.equal(isPublicPath(path), true, `${path} deve essere pubblica`);
    assert.equal(requiresSession(path), false, `${path} non deve chiedere login`);
  }

  // /login/ e /LOGIN restano da normalizzare, come prima di questo modulo.
  for (const path of ["/crm", "/pws", "/telefonista", "/planimetrie", "/rpo-extra", "/rpoTool", "/", "/immobili", "/login/", "/LOGIN"]) {
    assert.equal(isPublicPath(path), false, `${path} non è pubblica`);
    assert.equal(requiresSession(path), true, `${path} deve chiedere login`);
  }
});

test("l'ospite vede il contenuto su /rpo, non su /login", async () => {
  const { rendersForGuest } = await loadModule("../src/routePolicy.ts");

  for (const path of ["/rpo", "/rpo/", "/rpo/strumenti", "/RPO"]) {
    assert.equal(rendersForGuest(path), true, `${path} deve mostrare lo strumento all'ospite`);
  }

  for (const path of ["/login", "/login/", "/LOGIN", "/crm", "/planimetrie", "/"]) {
    assert.equal(rendersForGuest(path), false, `${path} non deve mostrare contenuto a un ospite`);
  }
});

// I test sotto leggono il sorgente perché src/lib/supabase.ts non è
// importabile fuori da Vite (usa import.meta.env a livello di modulo).
// Le asserzioni sono sulla forma minima, non sulle stringhe di messaggio.
test("authHeaders continua a lanciare, publicAuthHeaders no", async () => {
  const source = await readSource("../src/lib/supabase.ts");
  const authAt = source.indexOf("export async function authHeaders");
  const publicAt = source.indexOf("export async function publicAuthHeaders");
  assert.ok(authAt > -1 && publicAt > authAt, "le due funzioni devono esserci, authHeaders per prima");

  const strict = source.slice(authAt, publicAt);
  assert.ok(strict.includes("if (!token)"), "authHeaders deve fermarsi quando il token manca");
  assert.ok(strict.includes("throw"), "authHeaders deve lanciare, non restituire {}");

  const permissive = source.slice(publicAt);
  assert.ok(permissive.includes("return token ?"), "publicAuthHeaders deve restituire {} senza token");
  assert.ok(!permissive.includes("throw"), "publicAuthHeaders non deve lanciare");
});

test("in RpoTool ogni header passa da publicAuthHeaders", async () => {
  const source = await readSource("../src/RpoTool.tsx");
  assert.ok(/import \{[^}]*publicAuthHeaders[^}]*\} from "\.\/lib\/supabase";/.test(source),
    "RpoTool deve importare publicAuthHeaders");

  const headerLines = source.split("\n").filter((line) => line.includes("headers: await"));
  assert.ok(headerLines.length >= 4, "attese almeno quattro chiamate all'API");
  for (const line of headerLines) {
    assert.ok(line.includes("publicAuthHeaders"), `header non permissivo: ${line.trim()}`);
  }
});

test("RpoTool legge la sessione dal contesto e non manda l'ospite al login", async () => {
  const source = await readSource("../src/RpoTool.tsx");

  assert.ok(source.includes("useHasSession()"), "la sessione arriva da useHasSession");
  assert.ok(!source.includes("auth.getSession()"), "RpoTool non rilegge la sessione da Supabase");
  assert.ok(source.includes("const showRpoLinkedTools = hasSession === true;"));
  assert.ok(!source.includes("const showRpoLinkedTools = false;"), "niente costante scritta a mano");

  // Con la sessione il logo è un pulsante, senza sessione è statico.
  assert.ok(source.includes('className="rpo-logo-static"'), "logo statico per l'ospite");
  assert.ok(!source.includes("logoPath"), "il logo non punta a /rpo: non naviga affatto");
});
