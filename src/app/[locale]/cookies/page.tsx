import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { SiteNav } from "@/components/SiteNav";
import { Footer } from "@/components/Footer";
import {
  LegalPage,
  type LegalBlock,
  type LegalSection,
} from "@/components/LegalPage";
import { legalMetadata } from "@/lib/page-metadata";
import { LOCALE_COOKIE } from "@/i18n/locale-cookie";
import { ACCESS_COOKIE, ACCESS_TTL_SECONDS } from "@/lib/preview-auth";
import { resolveLegalLines, resolveLegalText } from "@/lib/legal-text";

/**
 * Cookie policy.
 *
 * The text is not written here: it comes from the `legal.cookies` catalogs,
 * which are a verbatim copy of `context/content/cookie-policy-content.md`. That
 * file is canonical — a draft, pending review by the client and her gestora —
 * so nothing on this page may reword, shorten or reorder it.
 * `src/lib/legal-text.test.ts` holds the catalogs to it.
 *
 * Every cookie name and lifetime it states was read out of a real browser, and
 * each one is resolved here from the constant that actually produces it, so the
 * page cannot drift from the code: the name from `LOCALE_COOKIE` (passed to
 * next-intl's routing) and from `ACCESS_COOKIE`, the access lifetime from
 * `ACCESS_TTL_SECONDS`.
 *
 * NOTE: No cookie-consent banner is rendered — the site sets only technical
 * cookies, which are exempt under LSSI Art. 22.2. The language cookie is exempt
 * only because the visitor chooses the language, which is why `src/proxy.ts`
 * suppresses next-intl's automatic write of it. If analytics, advertising or
 * other non-technical cookies are added later, a consent banner + management UI
 * MUST be introduced before they fire, and section 3 updated accordingly.
 */

/** Shape of the `legal.cookies` catalog entry (read with `t.raw`). */
type CatalogBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };
type CatalogCookies = {
  title: string;
  lastUpdated: string;
  intro: string;
  sections: { heading: string; blocks: CatalogBlock[] }[];
};

// Locale-agnostic: next-intl's <Link> adds the prefix, so this resolves to
// /es/privacy or /en/privacy according to where the reader is.
const LINKS = { PRIVACY_POLICY: "/privacy" };

const SECONDS_PER_DAY = 60 * 60 * 24;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return legalMetadata(locale, "cookies", "/cookies");
}

export default async function CookiesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "legal" });
  const cookies = t.raw("cookies") as CatalogCookies;

  // The team-access cookie only exists while the holding page is up: it is
  // issued by /acceso, which has nothing to let you past once the gate is off.
  // Disclosing a cookie nobody can be carrying would be the inaccuracy here, so
  // its values go empty and the resolver drops that bullet whole.
  const gated = process.env.NEXT_PUBLIC_COMING_SOON === "true";

  const values = {
    LOCALE_COOKIE: LOCALE_COOKIE.name,
    // `LOCALE_COOKIE` carries no `maxAge`, so the browser treats it as a
    // session cookie — which is what a real browser check showed, and what
    // legal-text.test.ts pins so the published wording can't quietly go stale.
    LOCALE_DURATION: t("cookieDurations.session"),
    ACCESS_COOKIE: gated ? ACCESS_COOKIE : "",
    ACCESS_DURATION: gated
      ? t("cookieDurations.days", { days: ACCESS_TTL_SECONDS / SECONDS_PER_DAY })
      : "",
  };

  const sections: LegalSection[] = cookies.sections.map((section) => ({
    heading: section.heading,
    blocks: section.blocks
      .map((block): LegalBlock | null => {
        if (block.type === "ul") {
          const items = resolveLegalLines(block.items, values, LINKS);
          // Every line dropped — drop the list rather than render an empty one.
          return items.length > 0 ? { type: "ul", items } : null;
        }
        const runs = resolveLegalText(block.text, values, LINKS);
        return runs ? { type: "p", runs } : null;
      })
      .filter((block): block is LegalBlock => block !== null),
  }));

  return (
    <>
      <SiteNav />
      <main>
        <LegalPage
          title={cookies.title}
          lastUpdatedLabel={t("lastUpdated")}
          // The canonical file carries its own date, as /legal and /privacy do.
          lastUpdated={cookies.lastUpdated}
          intro={cookies.intro}
          sections={sections}
          backLabel={t("backHome")}
        />
      </main>
      <Footer />
    </>
  );
}
