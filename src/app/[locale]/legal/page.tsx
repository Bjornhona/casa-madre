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
import {
  LEGAL_DATA,
  formatLegalAddress,
  missingRequiredLegalData,
} from "@/lib/legal-data";
import {
  formatAicatList,
  resolveLegalLines,
  resolveLegalText,
} from "@/lib/legal-text";
import { sanityFetch } from "@/sanity/lib/live";
import { AGENT_AICATS_QUERY } from "@/sanity/lib/queries";

/**
 * Legal notice (LSSI Art. 10).
 *
 * The text is not written here: it comes from the `legal.aviso` catalogs, which
 * are a verbatim copy of `context/content/legal-notice-content.md`. That file is
 * canonical — a draft, pending review by the client and her gestora — so
 * nothing on this page may reword, shorten or reorder it.
 * `src/lib/legal-text.test.ts` holds the catalogs to it.
 *
 * This page's only job is to resolve the placeholders — from LEGAL_DATA, and
 * from Sanity for the agents' AICAT registrations — and hand the result to the
 * shared legal chrome.
 */

/** Shape of the `legal.aviso` catalog entry (read with `t.raw`). */
type CatalogBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };
type CatalogAviso = {
  title: string;
  lastUpdated: string;
  intro: string;
  sections: { heading: string; blocks: CatalogBlock[] }[];
};

// Locale-agnostic: next-intl's <Link> adds the prefix, so these resolve to
// /es/… or /en/… according to where the reader is.
const LINKS = {
  PRIVACY_POLICY: "/privacy",
  COOKIE_POLICY: "/cookies",
  IMAGE_CREDITS: "/image-credits",
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return legalMetadata(locale, "legal", "/legal");
}

export default async function LegalNoticePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "legal" });
  const aviso = t.raw("aviso") as CatalogAviso;

  // AICAT registration is individual, not company-level, so the numbers live on
  // the `agent` documents. The query already drops agents without one, so an
  // empty result means an empty value — and the resolver then omits the line.
  const { data: aicatAgents } = await sanityFetch({ query: AGENT_AICATS_QUERY });

  // Who the provider is and how to reach them is the entire point of an Art. 10
  // notice: a legal notice that cannot identify its owner is worse than none.
  // The canonical file requires these three never be empty, so a missing one
  // fails the build rather than publishing a notice with a hole in it. The
  // optional fields below simply drop their line.
  const fatal = [
    ...missingRequiredLegalData().filter(
      (field) => field === "legalName" || field === "email",
    ),
    ...(LEGAL_DATA.domain ? [] : ["domain"]),
  ];
  if (fatal.length > 0) {
    throw new Error(
      `Legal notice cannot be rendered without ${fatal.join(" and ")}. ` +
        `Set NEXT_PUBLIC_CLIENT_LEGAL_NAME / NEXT_PUBLIC_CLIENT_CONTACT_EMAIL.`,
    );
  }

  const values = {
    LEGAL_NAME: LEGAL_DATA.legalName,
    NIF: LEGAL_DATA.taxId,
    // Straight from the shared helper, exactly as /privacy and the ficha do, so
    // all three disclosures show one address. It never comes back empty (city
    // and country are constants), so the Domicilio line always renders — while
    // the street and postcode are unconfirmed it shortens to the city rather
    // than disappearing.
    ADDRESS: formatLegalAddress(),
    EMAIL: LEGAL_DATA.email,
    PHONE: LEGAL_DATA.phone,
    DOMAIN: LEGAL_DATA.domain,
    AICAT_LIST: formatAicatList(aicatAgents),
    // ANPIFF membership is personal, not the agency's, so the line names its
    // holder — same shape as the AICAT line beside it. Empty number still drops
    // the whole line, name and all.
    ANPIFF: LEGAL_DATA.credentials.npiff
      ? `${LEGAL_DATA.legalName} — nº ${LEGAL_DATA.credentials.npiff}`
      : "",
  };

  const sections: LegalSection[] = aviso.sections.map((section) => ({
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
          title={aviso.title}
          lastUpdatedLabel={t("lastUpdated")}
          // The canonical file carries its own date. Each legal document is
          // reviewed on its own schedule, so all three now date themselves this
          // way and LEGAL_DATA.lastUpdated has no consumer left.
          lastUpdated={aviso.lastUpdated}
          intro={aviso.intro}
          sections={sections}
          backLabel={t("backHome")}
        />
      </main>
      <Footer />
    </>
  );
}
