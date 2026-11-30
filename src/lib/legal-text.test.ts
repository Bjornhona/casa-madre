import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { describe } from "node:test";

import { resolveLegalLines, resolveLegalText } from "./legal-text.ts";
import esMessages from "../../messages/es.json" with { type: "json" };
import enMessages from "../../messages/en.json" with { type: "json" };

/**
 * Two things are under test here, and the second is the important one.
 *
 * First, the marker resolver: bold runs, the cookie-policy link, placeholder
 * substitution, and — the rule with legal weight — that a line whose
 * placeholder has no value is dropped whole rather than rendered as a bare
 * label ("NIF:" with nothing after it).
 *
 * Second, that the catalogs still say what `context/content/
 * privacy-policy-content.md` says. That file is canonical and must not be
 * reworded, shortened or reordered; it is an approved draft still pending
 * review by the client's gestora, so the text on the page has to be the text
 * that was signed off on, section for section, line for line. Checking it by
 * eye across 12 sections in two languages is exactly the review that passes
 * right up until the day it matters.
 */

const VALUES = {
  LEGAL_NAME: "Ejemplo SL",
  NIF: "B12345678",
  ADDRESS: "Calle Falsa 1, 08001 Barcelona",
  EMAIL: "hola@example.com",
  PHONE: "+34600000000",
};

const resolve = (source: string, values = VALUES) =>
  resolveLegalText(source, values, "/es/cookies");

describe("resolveLegalText", () => {
  test("splits bold runs out of the surrounding sentence", () => {
    assert.deepEqual(resolve("**Atender tus consultas** (formulario)"), [
      { type: "bold", text: "Atender tus consultas" },
      { type: "text", text: " (formulario)" },
    ]);
  });

  test("turns the cookie marker into a link, keeping its label", () => {
    assert.deepEqual(resolve("Detalle en la [COOKIE_POLICY: Política de cookies]."), [
      { type: "text", text: "Detalle en la " },
      { type: "link", text: "Política de cookies", href: "/es/cookies" },
      { type: "text", text: "." },
    ]);
  });

  test("substitutes a placeholder without fragmenting the sentence", () => {
    assert.deepEqual(resolve("escríbenos a [EMAIL] con el asunto"), [
      { type: "text", text: "escríbenos a hola@example.com con el asunto" },
    ]);
  });

  test("drops the whole line when a placeholder has no value", () => {
    assert.equal(resolve("NIF: [NIF]", { ...VALUES, NIF: "" }), null);
    assert.equal(resolve("Teléfono: [PHONE]", { ...VALUES, PHONE: "   " }), null);
  });

  test("keeps the line when the value is present", () => {
    assert.deepEqual(resolve("NIF: [NIF]"), [
      { type: "text", text: "NIF: B12345678" },
    ]);
  });

  test("an unknown placeholder is a bug, not missing data", () => {
    assert.throws(() => resolve("Algo: [NOPE]"), /Unknown legal placeholder/);
  });

  test("text with no markers passes through as a single run", () => {
    assert.deepEqual(resolve("Sin marcadores."), [
      { type: "text", text: "Sin marcadores." },
    ]);
  });
});

describe("resolveLegalLines", () => {
  test("keeps only the lines that survive, in order", () => {
    const lines = resolveLegalLines(
      ["NIF: [NIF]", "Domicilio: [ADDRESS]", "Correo: [EMAIL]", "Teléfono: [PHONE]"],
      { ...VALUES, NIF: "", PHONE: "" },
      "/es/cookies",
    );
    assert.deepEqual(
      lines.map((runs) => runs.map((r) => r.text).join("")),
      ["Domicilio: Calle Falsa 1, 08001 Barcelona", "Correo: hola@example.com"],
    );
  });

  test("every line dropped leaves an empty list, not a list of blanks", () => {
    const values = { NIF: "", PHONE: "" };
    assert.deepEqual(
      resolveLegalLines(["NIF: [NIF]", "Teléfono: [PHONE]"], values, "/es/cookies"),
      [],
    );
  });
});

/* ------------------------------------------------------------------ */

type Block =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };
type Section = { heading: string; blocks: Block[] };
type Privacy = {
  title: string;
  lastUpdated: string;
  intro: string;
  sections: Section[];
};

const STAMP = { es: "Última actualización:", en: "Last updated:" };

/** Parse one language half of the canonical .md into the catalog's shape. */
function parseCanonical(locale: "es" | "en"): Privacy {
  const md = readFileSync(
    new URL("../../context/content/privacy-policy-content.md", import.meta.url),
    "utf8",
  );
  const head =
    locale === "es" ? "## ES — Política de privacidad" : "## EN — Privacy Policy";
  const body = md.split(head)[1].split(/^---$/m)[0];
  const parts = body.split(/^### /m);

  const intro = parts[0]
    .trim()
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean)
    .join(" ");

  let lastUpdated = "";
  const sections: Section[] = [];

  for (const part of parts.slice(1)) {
    const lines = part.trim().split("\n");
    const blocks: Block[] = [];
    let items: string[] = [];
    const flush = () => {
      if (items.length) blocks.push({ type: "ul", items });
      items = [];
    };
    for (const raw of lines.slice(1)) {
      const line = raw.trim();
      if (!line) continue;
      if (line.startsWith("- ")) {
        items.push(line.slice(2).trim());
        continue;
      }
      flush();
      if (line.startsWith(STAMP[locale])) {
        lastUpdated = line.slice(STAMP[locale].length).trim().replace(/\.$/, "");
        continue;
      }
      blocks.push({ type: "p", text: line });
    }
    flush();
    sections.push({ heading: lines[0].trim(), blocks });
  }

  return { title: head.split("— ")[1], lastUpdated, intro, sections };
}

describe("privacy catalog matches the canonical .md", () => {
  for (const locale of ["es", "en"] as const) {
    const catalog = (locale === "es" ? esMessages : enMessages).legal
      .privacidad as unknown as Privacy;
    const canonical = parseCanonical(locale);

    test(`[${locale}] title, intro and last-updated stamp`, () => {
      assert.equal(catalog.title, canonical.title);
      assert.equal(catalog.intro, canonical.intro);
      assert.equal(catalog.lastUpdated, canonical.lastUpdated);
    });

    test(`[${locale}] every section, in order, with its exact text`, () => {
      assert.equal(catalog.sections.length, canonical.sections.length);
      assert.deepEqual(catalog.sections, canonical.sections);
    });
  }

  test("both catalogs are structurally identical", () => {
    const shape = (section: Section) => ({
      blocks: section.blocks.map((b) =>
        b.type === "ul" ? `ul:${b.items.length}` : "p",
      ),
    });
    const es = (esMessages.legal.privacidad as unknown as Privacy).sections;
    const en = (enMessages.legal.privacidad as unknown as Privacy).sections;
    assert.deepEqual(es.map(shape), en.map(shape));
  });

  test("the intro carries no markers", () => {
    // The page passes `intro` straight through as a plain string, so a marker
    // added there later would render raw. Catch it here rather than on the page.
    for (const messages of [esMessages, enMessages]) {
      const { intro } = messages.legal.privacidad as unknown as Privacy;
      assert.doesNotMatch(intro, /\*\*|\[[A-Z_]+[:\]]/);
    }
  });

  test("every placeholder in the catalog is one the resolver knows", () => {
    const known = new Set([...Object.keys(VALUES), "COOKIE_POLICY"]);
    for (const messages of [esMessages, enMessages]) {
      const privacy = messages.legal.privacidad as unknown as Privacy;
      const strings = privacy.sections.flatMap((s) =>
        s.blocks.flatMap((b) => (b.type === "ul" ? b.items : [b.text])),
      );
      for (const source of [privacy.intro, ...strings]) {
        for (const [, name] of source.matchAll(/\[([A-Z_]+)[:\]]/g)) {
          assert.ok(known.has(name), `unknown placeholder [${name}] in: ${source}`);
        }
      }
    }
  });
});
