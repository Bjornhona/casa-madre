// Relative, with the extension, rather than "@/lib/content": `pnpm test:unit`
// runs this module under Node's type stripping, which resolves neither the
// `@/` alias nor an extensionless specifier for a *value* import. (The alias
// survives elsewhere only in `import type`, which is erased before Node sees
// it.) tsconfig has `allowImportingTsExtensions`, so Next is happy either way.
import { isEmpty } from "./content.ts";

/**
 * The small marker vocabulary the privacy catalog carries, and how it resolves.
 *
 * The approved text lives in `context/content/privacy-policy-content.md` and is
 * copied into the catalogs *verbatim*, markers and all — `**bold**`,
 * `[PLACEHOLDER]`, `[COOKIE_POLICY: label]`. Keeping the markers rather than
 * pre-splitting the strings is deliberate: the catalog stays diffable against
 * the canonical file, so "reproduce the text exactly" is something a test can
 * check (see legal-text.test.ts) instead of something a reviewer has to
 * eyeball across 24 sections in two languages.
 *
 * This is not a markdown parser and must not grow into one. Three markers, no
 * nesting, no recursion.
 */

export type LegalRun =
  | { type: "text"; text: string }
  | { type: "bold"; text: string }
  | { type: "link"; text: string; href: string };

/** Placeholder name → value, e.g. `{ EMAIL: "hola@…" }`. */
export type LegalValues = Readonly<Record<string, string>>;

// `**bold**` | `[COOKIE_POLICY: label]` | `[PLACEHOLDER]`
const MARKER = /\*\*(.+?)\*\*|\[COOKIE_POLICY:\s*([^\]]+)\]|\[([A-Z_]+)\]/g;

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
  cookiePolicyHref: string,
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

    const [, bold, cookieLabel, placeholder] = match;

    if (bold !== undefined) {
      runs.push({ type: "bold", text: bold });
    } else if (cookieLabel !== undefined) {
      runs.push({ type: "link", text: cookieLabel, href: cookiePolicyHref });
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
  cookiePolicyHref: string,
): LegalRun[][] {
  return sources
    .map((source) => resolveLegalText(source, values, cookiePolicyHref))
    .filter((runs): runs is LegalRun[] => runs !== null);
}
