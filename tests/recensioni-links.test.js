import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import ts from "typescript";

async function loadModule(relativePath) {
  const source = await readFile(new URL(relativePath, import.meta.url), "utf8");
  const code = ts.transpile(source, { module: ts.ModuleKind.ESNext });
  return import(`data:text/javascript;base64,${Buffer.from(code).toString("base64")}`);
}

/** Legge `modulePages` da main.tsx: modulo -> chiavi delle sue pagine. */
async function loadPageRegistry() {
  const source = await readFile(new URL("../src/main.tsx", import.meta.url), "utf8");
  const file = ts.createSourceFile("main.tsx", source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);

  let declaration = null;
  const visit = (node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === "modulePages"
    ) {
      declaration = node;
      return;
    }
    ts.forEachChild(node, visit);
  };
  visit(file);

  assert.ok(declaration, "modulePages deve esistere in main.tsx");
  let initializer = declaration.initializer;
  while (initializer && (ts.isAsExpression(initializer) || ts.isSatisfiesExpression(initializer))) {
    initializer = initializer.expression;
  }
  assert.ok(initializer && ts.isObjectLiteralExpression(initializer), "modulePages deve essere un oggetto letterale");

  const registry = new Map();
  for (const moduleProperty of initializer.properties) {
    assert.ok(
      ts.isPropertyAssignment(moduleProperty) && ts.isIdentifier(moduleProperty.name),
      "ogni modulo di modulePages deve avere un nome semplice",
    );
    const moduleKey = moduleProperty.name.text;
    const pages = [];
    for (const pageNode of moduleProperty.initializer.elements) {
      const keyProperty = pageNode.properties.find(
        (property) => ts.isPropertyAssignment(property) && property.name.getText() === "key",
      );
      assert.ok(keyProperty && ts.isStringLiteral(keyProperty.initializer), `pagina senza chiave in ${moduleKey}`);
      pages.push(keyProperty.initializer.text);
    }
    registry.set(moduleKey, pages);
  }

  return registry;
}

const { feedbackItems } = await loadModule("../src/crm/marketFeedback.ts");
const { pagePaths } = await loadModule("../src/crm/routes.ts");
const { isModuleOpenToRole, isPageOpenToRole, utilityPageKeys } = await loadModule("../src/crm/access.ts");
const pageRegistry = await loadPageRegistry();
const mainSource = await readFile(new URL("../src/main.tsx", import.meta.url), "utf8");
/** Ruolo più semplice: chiamate, note, clienti e agenda. */
const SIMPLE_ROLE = "TELEFONISTA";

test("ogni scheda Recensioni ha un collegamento, con etichetta e destinazione", () => {
  assert.ok(feedbackItems.length >= 31, "le schede della pagina Recensioni sono ancora tutte qui");

  const ids = new Set();
  for (const item of feedbackItems) {
    assert.ok(!ids.has(item.id), `id ripetuto: ${item.id}`);
    ids.add(item.id);

    assert.ok(item.action, `la scheda ${item.id} non apre nessuna pagina di Fenix`);
    assert.ok(item.action.label.trim().length > 0, `il pulsante della scheda ${item.id} non ha testo`);
    assert.ok(item.action.moduleKey.trim().length > 0, `modulo mancante nella scheda ${item.id}`);
    assert.ok(item.action.pageKey.trim().length > 0, `pagina mancante nella scheda ${item.id}`);
  }
});

test("ogni collegamento apre una pagina che esiste davvero nel suo modulo", () => {
  for (const item of feedbackItems) {
    const { moduleKey, pageKey } = item.action;
    const pages = pageRegistry.get(moduleKey);

    assert.ok(
      pages,
      `la scheda ${item.id} punta al modulo "${moduleKey}", che non esiste`,
    );
    assert.ok(
      pages.includes(pageKey),
      `la scheda ${item.id} punta a "${pageKey}", che non è una pagina di "${moduleKey}". ` +
        `Pagine valide: ${pages.join(", ")}`,
    );
  }
});

test("ogni pagina aperta dalle schede ha un percorso pubblico", () => {
  for (const item of feedbackItems) {
    const { pageKey } = item.action;
    assert.ok(
      pagePaths[pageKey],
      `la pagina "${pageKey}" della scheda ${item.id} non ha un percorso in routes.ts`,
    );
  }
});

test("le pagine aperte di utilita sono solo quelle reali", () => {
  assert.deepEqual(
    [...utilityPageKeys].sort(),
    [...pageRegistry.get("utilita")].sort(),
    "src/crm/access.ts deve elencare le pagine di utilita di main.tsx, né più né meno",
  );
  assert.equal(isPageOpenToRole(SIMPLE_ROLE, "utilita", "pagina-inventata"), false);
});

test("main.tsx usa le stesse regole di ruolo del test", () => {
  assert.match(
    mainSource,
    /from "\.\/crm\/access"/,
    "main.tsx deve leggere le regole di ruolo da src/crm/access.ts, non ripeterle",
  );
});

test("ogni scheda si apre anche con un ruolo senza permessi da Titolare", () => {
  assert.ok(!isModuleOpenToRole(SIMPLE_ROLE, "impostazioni"), "il test deve usare un ruolo davvero limitato");

  for (const item of feedbackItems) {
    const { moduleKey, pageKey } = item.action;
    assert.ok(
      isModuleOpenToRole(SIMPLE_ROLE, moduleKey),
      `la scheda ${item.id} apre il modulo "${moduleKey}", chiuso al ruolo ${SIMPLE_ROLE}`,
    );
    assert.ok(
      isPageOpenToRole(SIMPLE_ROLE, moduleKey, pageKey),
      `la scheda ${item.id} apre la pagina "${pageKey}", chiusa al ruolo ${SIMPLE_ROLE}`,
    );
  }
});

test("nessuna pagina è registrata in due moduli", () => {
  const owner = new Map();
  for (const [moduleKey, pages] of pageRegistry) {
    for (const pageKey of pages) {
      assert.ok(
        !owner.has(pageKey),
        `la pagina "${pageKey}" è in "${owner.get(pageKey)}" e in "${moduleKey}"`,
      );
      owner.set(pageKey, moduleKey);
    }
  }
});
