// Relative, with the extension, rather than "@/lib/content": `pnpm test:unit`
// runs this module under Node's type stripping, which resolves neither the
// `@/` alias nor an extensionless specifier for a *value* import. (The alias
// survives elsewhere only in `import type`, which is erased before Node sees
// it.) tsconfig has `allowImportingTsExtensions`, so Next is happy either way.
import { isEmpty } from "./content.ts";

/**
 * The small marker vocabulary the legal catalogs carry, and how it resolves.
 *
 * The approved text lives in `context/content/privacy-policy-content.md` and
 * `context/content/legal-notice-content.md`, and is copied into the catalogs
 * *verbatim*, markers and all — `**bold**`, `[PLACEHOLDER]`,
 * `[COOKIE_POLICY: label]`. Keeping the markers rather than pre-splitting the
 * strings is deliberate: the catalog stays diffable against the canonical file,
 * so "reproduce the text exactly" is something a test can check (see
 * legal-text.test.ts) instead of something a reviewer has to eyeball across 22
 * sections in two languages.
 *
 * This is not a markdown parser and must not grow into one. Three marker
 * shapes, no nesting, no recursion.
 */

export type LegalRun =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "link"; text: string; href: string };

/** Placeholder name → value, e.g. `{ EMAIL: "hola@…" }`. */
export type LegalValues = Readonly<Record<string, string>>;

/**
 * Link marker name → href, e.g. `{ COOKIE_POLICY: "/cookies" }`.
 *
 * The hrefs stay with the calling page rather than living here: they are routes,
 * and next-intl's `<Link>` is what turns `/cookies` into `/es/cookies`. This
 * module only decides which label gets wrapped in which one.
 */
export type LegalLinks = Readonly<Record<string, string>>;

// `**bold**` | `[LINK_NAME: label]` | `[PLACEHOLDER]`
const MARKER = /\*\*(.+?)\*\*|\[([A-Z_]+):\s*([^\]]+)\]|\[([A-Z_]+)\]/g;

/** A `[PLACEHOLDER]` sitting on its own, with no label after a colon. */
const PLACEHOLDER = /\[([A-Z_]+)\]/g;

/**
 * Substitute the placeholders in a run of plain text.
 *
 * `null` means "one of them is empty, drop the line" — the same rule
 * `resolveLegalText` applies at the top level, so a placeholder behaves
 * identically whether or not it happens to sit inside `**bold**`. The cookie
 * policy needs that: its cookie names are authored as `**[LOCALE_COOKIE]**`,
 * and the gate-off build has no access cookie to name at all.
 *
 * This is the one concession to nesting, and it is deliberately not recursion:
 * bold inside bold, or a link inside bold, still won't work and shouldn't.
 */
function substitute(text: string, values: LegalValues): string | null {
  let empty = false;
  PLACEHOLDER.lastIndex = 0;
  const resolved = text.replace(PLACEHOLDER, (_, name: string) => {
    if (!(name in values)) {
      throw new Error(`Unknown legal placeholder: [${name}]`);
    }
    const value = values[name];
    if (isEmpty(value)) empty = true;
    return value;
  });
  return empty ? null : resolved;
}

/**
 * Resolve one catalog string into renderable runs.
 *
 * Returns `null` when a placeholder it contains has no value — the signal for
 * the caller to drop the whole line. That is what keeps an unset NIF from
 * rendering as a bare "NIF:" label: emptiness is decided here, once, by
 * `isEmpty` (the same rule the rest of the catalog copy uses), not by each
 * call site guessing.
 *
 * A placeholder with no entry in `values` at all is a programming error, not
 * missing data, so it throws rather than silently blanking a legal disclosure.
 */
export function resolveLegalText(
  source: string,
  values: LegalValues,
  links: LegalLinks,
): LegalRun[] | null {
  const runs: LegalRun[] = [];
  let cursor = 0;

  const pushText = (text: string) => {
    if (!text) return;
    const last = runs[runs.length - 1];
    // Merge adjacent plain text so a resolved placeholder doesn't fragment the
    // sentence it sits in.
    if (last?.type === "text") last.text += text;
    else runs.push({ type: "text", text });
  };

  MARKER.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = MARKER.exec(source)) !== null) {
    pushText(source.slice(cursor, match.index));
    cursor = match.index + match[0].length;

    const [, bold, linkName, linkLabel, placeholder] = match;

    if (bold !== undefined) {
      const text = substitute(bold, values);
      if (text === null) return null;
      runs.push({ type: "bold", text });
    } else if (linkName !== undefined && linkLabel !== undefined) {
      // A link marker with no href is a missing wiring, not missing data: the
      // label would render as plain text and the reader would never know the
      // document was supposed to point them somewhere.
      const href = links[linkName];
      if (href === undefined) {
        throw new Error(`Unknown legal link marker: [${linkName}: …]`);
      }
      runs.push({ type: "link", text: linkLabel, href });
    } else if (placeholder !== undefined) {
      if (!(placeholder in values)) {
        throw new Error(`Unknown legal placeholder: [${placeholder}]`);
      }
      const value = values[placeholder];
      if (isEmpty(value)) return null;
      pushText(value);
    }
  }

  pushText(source.slice(cursor));
  return runs;
}

/**
 * Resolve a list of lines, dropping the ones whose placeholders are empty.
 * An all-empty list comes back empty, so the caller can drop the `<ul>` too
 * rather than render an empty one.
 */
export function resolveLegalLines(
  sources: readonly string[],
  values: LegalValues,
  links: LegalLinks,
): LegalRun[][] {
  return sources
    .map((source) => resolveLegalText(source, values, links))
    .filter((runs): runs is LegalRun[] => runs !== null);
}

/**
 * The `[AICAT_LIST]` value: the agents' individual AICAT registrations, as one
 * line.
 *
 * AICAT registration is personal, not company-level — there is no number for
 * Casa Madre itself — so the legal notice has to name each holder beside her
 * number. Agents without a number are left out rather than printed with a
 * blank: the result is a disclosure, and a name next to nothing reads as a
 * registration that does not exist. All of them missing gives "", which the
 * resolver then uses to drop the whole line.
 */
export function formatAicatList(
  agents: readonly { name?: string | null; aicat?: string | null }[],
): string {
  return agents
    .filter((agent) => !isEmpty(agent.name) && !isEmpty(agent.aicat))
    .map((agent) => `${agent.name} — nº ${agent.aicat}`)
    .join(" · ");
}
