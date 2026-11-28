import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

/**
 * L'inventario della pagina /cookie è una promessa al visitatore: se il codice scrive
 * una chiave e la pagina non la elenca, la pagina dice una cosa falsa. Questo test
 * legge le scritture nei sorgenti e le confronta con `storageInventory` di CookiePage.
 */

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const srcDir = path.join(root, "src");
const cookiePagePath = path.join(srcDir, "consent", "CookiePage.tsx");
const privateStoragePath = path.join(srcDir, "lib", "privateStorage.ts");

/** Prefisso per account: il test verifica sotto che privateStorage usi ancora questo. */
const PRIVATE_PREFIX = "fenix-private:<utente>:";
/** Sonda del provider, scritta e rimossa subito: non resta sul dispositivo. */
const TRANSIENT_KEYS = new Set(["__fenix_consent_probe__"]);

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.(ts|tsx)$/.test(entry.name) ? [full] : [];
  });
}

const files = sourceFiles(srcDir).map((file) => ({ file, text: readFileSync(file, "utf8") }));

/** Costanti stringa (`const NAME = "..."`), con il file in cui sono definite. */
const perFileConstants = new Map();
const valuesByName = new Map();
for (const { file, text } of files) {
  for (const match of text.matchAll(/\bconst\s+([A-Za-z_$][\w$]*)\s*(?::\s*[^=\n]+)?=\s*"([^"\n]*)"/g)) {
    const [, name, value] = match;
    if (!perFileConstants.has(file)) perFileConstants.set(file, new Map());
    perFileConstants.get(file).set(name, value);
    if (!valuesByName.has(name)) valuesByName.set(name, new Set());
    valuesByName.get(name).add(value);
  }
}

function resolveKey(token, file) {
  const local = perFileConstants.get(file)?.get(token);
  if (local !== undefined) return local;
  const values = valuesByName.get(token);
  if (!values || values.size === 0) return null;
  if (values.size === 1) return [...values][0];
  throw new Error(
    `Chiave ambigua "${token}" in ${path.relative(root, file)}: ${[...values].join(" / ")}`,
  );
}

const writePattern = /(?<![\w$])(localStorage|privateStorage|storage)\.setItem\(\s*(?:"([^"\n]*)"|([A-Za-z_$][\w$]*))/g;

function writtenKeysIn(file, text) {
  const keys = new Set();
  for (const match of text.matchAll(writePattern)) {
    const [, receiver, literal, identifier] = match;
    const base = literal !== undefined ? literal : resolveKey(identifier, file);
    if (base === null) {
      throw new Error(`Chiave non risolvibile "${identifier}" in ${path.relative(root, file)}`);
    }
    if (TRANSIENT_KEYS.has(base)) continue;
    keys.add(receiver === "privateStorage" ? `${PRIVATE_PREFIX}${base}` : base);
  }
  return keys;
}

const written = new Set();
for (const { file, text } of files) {
  for (const key of writtenKeysIn(file, text)) written.add(key);
}

function inventoryKeys() {
  const text = readFileSync(cookiePagePath, "utf8");
  const start = text.indexOf("const storageInventory");
  const end = text.indexOf("\n];", start);
  assert.ok(start >= 0 && end > start, "storageInventory non trovato in CookiePage.tsx");
  const block = text.slice(start, end);
  return new Set([...block.matchAll(/\bname:\s*"([^"\n]+)"/g)].map((match) => match[1]));
}

test("privateStorage usa ancora il prefisso atteso dal test", () => {
  const source = readFileSync(privateStoragePath, "utf8");
  assert.match(source, /`fenix-private:\$\{owner\}:\$\{key\}`/);
});

test("l'inventario elenca tutte le chiavi localStorage scritte dal codice", () => {
  const inventory = inventoryKeys();
  assert.ok(inventory.size >= 10, `inventario sospettosamente corto: ${inventory.size} voci`);
  const missing = [...written].filter((key) => !inventory.has(key)).sort();
  assert.deepEqual(missing, [], "chiavi scritte dal codice e assenti dall'inventario di CookiePage");
});

test("l'inventario non elenca chiavi che il codice non scrive", () => {
  const inventory = inventoryKeys();
  const stale = [...inventory].filter((key) => !written.has(key)).sort();
  assert.deepEqual(stale, [], "voci dell'inventario senza una scrittura corrispondente nel codice");
});
