import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test, { describe } from "node:test";

import {
  formatAicatList,
  resolveLegalLines,
  resolveLegalText,
} from "./legal-text.ts";
import { LOCALE_COOKIE } from "../i18n/locale-cookie.ts";
import { ACCESS_COOKIE, ACCESS_TTL_SECONDS } from "./preview-auth.ts";
import esMessages from "../../messages/es.json" with { type: "json" };
import enMessages from "../../messages/en.json" with { type: "json" };

/**
 * Two things are under test here, and the second is the important one.
 *
 * First, the marker resolver: bold runs, the document links, placeholder
 * substitution, and — the rule with legal weight — that a line whose
 * placeholder has no value is dropped whole rather than rendered as a bare
 * label ("NIF:" with nothing after it).
 *
 * Second, that the catalogs still say what `context/content/
 * privacy-policy-content.md` and `context/content/legal-notice-content.md` say.
 * Those files are canonical and must not be reworded, shortened or reordered;
 * both are drafts pending review (the privacy policy by the client's gestora,
 * the legal notice by the client and her gestora), so the text on the page has
 * to be the text that goes to review, section for section, line for line.
 * Checking it by eye across 22 sections in two languages is exactly the review
 * that passes right up until the day it matters.
 */

const VALUES = {
  LEGAL_NAME: "Ejemplo SL",
  NIF: "B12345678",
  ADDRESS: "Calle Falsa 1, 08001 Barcelona",
  EMAIL: "hola@example.com",
  PHONE: "+34600000000",
};

const LINKS = {
  COOKIE_POLICY: "/es/cookies",
  PRIVACY_POLICY: "/es/privacy",
  IMAGE_CREDITS: "/es/image-credits",
};

const resolve = (
  source: string,
  values: Record<string, string> = VALUES,
  links: Record<string, string> = LINKS,
) => resolveLegalText(source, values, links);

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

  test("every link marker resolves to its own href", () => {
    assert.deepEqual(
      resolve(
        "Ver [PRIVACY_POLICY: Política de privacidad] y [IMAGE_CREDITS: Créditos de imágenes].",
      ),
      [
        { type: "text", text: "Ver " },
        { type: "link", text: "Política de privacidad", href: "/es/privacy" },
        { type: "text", text: " y " },
        { type: "link", text: "Créditos de imágenes", href: "/es/image-credits" },
        { type: "text", text: "." },
      ],
    );
  });

  test("resolves a placeholder that sits inside a bold run", () => {
    // How the cookie policy names a cookie: `**[LOCALE_COOKIE]**`. Resolving
    // only the top level would print the marker to the reader verbatim.
    assert.deepEqual(
      resolve("**[NIF]** (Casa Madre): el identificador.", VALUES),
      [
        { type: "bold", text: "B12345678" },
        { type: "text", text: " (Casa Madre): el identificador." },
      ],
    );
  });

  test("drops the whole line when a placeholder inside bold is empty", () => {
    // The gate-off cookie policy relies on exactly this: no access cookie to
    // name, so the bullet goes rather than rendering "**** (Casa Madre): …".
    assert.equal(resolve("**[NIF]** (Casa Madre): el identificador.", {
      ...VALUES,
      NIF: "",
    }), null);
  });

  test("an unknown placeholder inside bold throws too", () => {
    assert.throws(() => resolve("**[NOPE]** algo"), /Unknown legal placeholder/);
  });

  test("a link marker with no href is a bug, not missing data", () => {
    // Silently rendering the label as plain text would drop a link the document
    // is required to carry, and nothing would say so.
    assert.throws(
      () => resolve("Ver [TERMS: Condiciones]."),
      /Unknown legal link marker/,
    );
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
      LINKS,
    );
    assert.deepEqual(
      lines.map((runs) => runs.map((r) => r.text).join("")),
      ["Domicilio: Calle Falsa 1, 08001 Barcelona", "Correo: hola@example.com"],
    );
  });

  test("every line dropped leaves an empty list, not a list of blanks", () => {
    const values = { NIF: "", PHONE: "" };
    assert.deepEqual(
      resolveLegalLines(["NIF: [NIF]", "Teléfono: [PHONE]"], values, LINKS),
      [],
    );
  });
});

describe("formatAicatList", () => {
  const AGENTS = [
    { name: "Ana Pérez", aicat: "AICAT 1234" },
    { name: "Marta Ruiz", aicat: "AICAT 5678" },
  ];

  test("names each holder beside her number", () => {
    assert.equal(
      formatAicatList(AGENTS),
      "Ana Pérez — nº AICAT 1234 · Marta Ruiz — nº AICAT 5678",
    );
  });

  test("leaves out an agent with no number rather than naming her blank", () => {
    assert.equal(
      formatAicatList([...AGENTS, { name: "Sin número", aicat: "" }]),
      "Ana Pérez — nº AICAT 1234 · Marta Ruiz — nº AICAT 5678",
    );
    assert.equal(
      formatAicatList([{ name: null, aicat: "AICAT 9999" }]),
      "",
    );
  });

  test("no agents at all gives the empty value that drops the line", () => {
    assert.equal(formatAicatList([]), "");
    assert.equal(resolve("AICAT: [AICAT_LIST]", {
      ...VALUES,
      AICAT_LIST: formatAicatList([]),
    }), null);
  });
});

/* ------------------------------------------------------------------ */

type Block =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };
type Section = { heading: string; blocks: Block[] };
type Document = {
  title: string;
  lastUpdated: string;
  intro: string;
  sections: Section[];
};

const STAMP = { es: "Última actualización:", en: "Last updated:" };

/** The three structured legal documents, and what each one is allowed to say. */
const DOCUMENTS = [
  {
    name: "privacy",
    key: "privacidad",
    file: "privacy-policy-content.md",
    heads: {
      es: "## ES — Política de privacidad",
      en: "## EN — Privacy Policy",
    },
    markers: ["COOKIE_POLICY"],
  },
  {
    name: "legal notice",
    key: "aviso",
    file: "legal-notice-content.md",
    heads: { es: "## ES — Aviso legal", en: "## EN — Legal notice" },
    markers: [
      "DOMAIN",
      "AICAT_LIST",
      "ANPIFF",
      "PRIVACY_POLICY",
      "COOKIE_POLICY",
      "IMAGE_CREDITS",
    ],
  },
  {
    name: "cookie policy",
    key: "cookies",
    file: "cookie-policy-content.md",
    heads: { es: "## ES — Política de cookies", en: "## EN — Cookie policy" },
    markers: [
      "LOCALE_COOKIE",
      "LOCALE_DURATION",
      "ACCESS_COOKIE",
      "ACCESS_DURATION",
      "PRIVACY_POLICY",
    ],
  },
] as const;

/** Parse one language half of a canonical .md into the catalog's shape. */
function parseCanonical(
  doc: (typeof DOCUMENTS)[number],
  locale: "es" | "en",
): Document {
  const md = readFileSync(
    new URL(`../../context/content/${doc.file}`, import.meta.url),
    "utf8",
  );
  const head = doc.heads[locale];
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

/**
 * The cookie policy states two names and two lifetimes as fact. They were read
 * out of a real browser once; these assertions are what stop the code drifting
 * away from the published text afterwards, since nothing else would notice.
 */
describe("the cookie policy's factual claims still hold", () => {
  test("the language cookie is named NEXT_LOCALE", () => {
    assert.equal(LOCALE_COOKIE.name, "NEXT_LOCALE");
  });

  test("the language cookie has no maxAge, so 'sesión' / 'session' is true", () => {
    // Give it a maxAge and the browser keeps it across restarts — at which
    // point section 2 of the policy is simply wrong.
    assert.ok(
      !("maxAge" in LOCALE_COOKIE) && !("expires" in LOCALE_COOKIE),
      "LOCALE_COOKIE gained a lifetime: /cookies still says it is a session cookie",
    );
  });

  test("the access cookie is named cm_access and lasts a whole number of days", () => {
    assert.equal(ACCESS_COOKIE, "cm_access");
    const days = ACCESS_TTL_SECONDS / 86_400;
    assert.equal(days, 30);
    // The policy renders "{days, plural, …}", so a fractional TTL would print
    // something like "30.5 days".
    assert.equal(days, Math.trunc(days));
  });
});

/** The catalog entry a document renders from, in either locale. */
const catalogOf = (doc: (typeof DOCUMENTS)[number], locale: "es" | "en") =>
  (locale === "es" ? esMessages : enMessages).legal[
    doc.key
  ] as unknown as Document;

for (const doc of DOCUMENTS) {
  describe(`${doc.name} catalog matches the canonical .md`, () => {
    for (const locale of ["es", "en"] as const) {
      const catalog = catalogOf(doc, locale);
      const canonical = parseCanonical(doc, locale);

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
      assert.deepEqual(
        catalogOf(doc, "es").sections.map(shape),
        catalogOf(doc, "en").sections.map(shape),
      );
    });

    test("the intro carries no markers", () => {
      // The page passes `intro` straight through as a plain string, so a marker
      // added there later would render raw. Catch it here, not on the page.
      for (const locale of ["es", "en"] as const) {
        assert.doesNotMatch(
          catalogOf(doc, locale).intro,
          /\*\*|\[[A-Z_]+[:\]]/,
        );
      }
    });

    test("every marker in the catalog is one the page resolves", () => {
      const known = new Set<string>([
        ...Object.keys(VALUES),
        ...doc.markers,
      ]);
      for (const locale of ["es", "en"] as const) {
        const catalog = catalogOf(doc, locale);
        const strings = catalog.sections.flatMap((s) =>
          s.blocks.flatMap((b) => (b.type === "ul" ? b.items : [b.text])),
        );
        for (const source of [catalog.intro, ...strings]) {
          for (const [, name] of source.matchAll(/\[([A-Z_]+)[:\]]/g)) {
            assert.ok(known.has(name), `unknown marker [${name}] in: ${source}`);
          }
        }
      }
    });
  });
}
