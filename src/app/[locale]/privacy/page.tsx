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
  missingRecommendedLegalData,
  missingRequiredLegalData,
} from "@/lib/legal-data";
import { resolveLegalLines, resolveLegalText } from "@/lib/legal-text";

/**
 * Privacy policy.
 *
 * The text is not written here: it comes from the `legal.privacidad` catalogs,
 * which are a verbatim copy of `context/content/privacy-policy-content.md`.
 * That file is canonical — an approved draft, still pending review by the
 * client's gestora — so nothing on this page may reword, shorten or reorder
 * it. `src/lib/legal-text.test.ts` holds the catalogs to it.
 *
 * This page's only job is to resolve the placeholders from LEGAL_DATA and hand
 * the result to the shared legal chrome.
 */

/** Shape of the `legal.privacidad` catalog entry (read with `t.raw`). */
type CatalogBlock =
  | { type: "p"; text: string }
  | { type: "ul"; items: string[] };
type CatalogPrivacy = {
  title: string;
  lastUpdated: string;
  intro: string;
  sections: { heading: string; blocks: CatalogBlock[] }[];
};

// Locale-agnostic: next-intl's <Link> adds the prefix, so this resolves to
// /es/cookies or /en/cookies according to where the reader is.
const COOKIE_POLICY_HREF = "/cookies";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return legalMetadata(locale, "privacidad", "/privacy");
}

export default async function PrivacidadPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations({ locale, namespace: "legal" });
  const privacy = t.raw("privacidad") as CatalogPrivacy;

  // The controller's name and contact address are what make this document a
  // valid privacy notice — a policy that cannot say who is processing your
  // data is worse than no policy. The canonical file requires they never be
  // empty, so a missing one fails the build rather than publishing a notice
  // with a hole in it. The optional fields below simply drop their line.
  const fatal = missingRequiredLegalData().filter(
    (field) => field === "legalName" || field === "email",
  );
  if (fatal.length > 0) {
    throw new Error(
      `Privacy policy cannot be rendered without ${fatal.join(" and ")}. ` +
        `Set NEXT_PUBLIC_CLIENT_LEGAL_NAME / NEXT_PUBLIC_CLIENT_CONTACT_EMAIL.`,
    );
  }

  // formatLegalAddress() is never empty on its own: city, region and country
  // are constants in LEGAL_DATA, so an unset street and postcode still leave
  // "Barcelona, Barcelona, España" — which is not an address, and publishing it
  // as this controller's domicilio would be worse than saying nothing. Only the
  // street and postcode come from the client, and those are what
  // missingRecommendedLegalData() reports, so treat the line as absent until
  // they arrive and let resolveLegalText drop it, as the canonical file asks.
  const addressIncomplete = missingRecommendedLegalData().length > 0;

  const values = {
    LEGAL_NAME: LEGAL_DATA.legalName,
    NIF: LEGAL_DATA.taxId,
    ADDRESS: addressIncomplete ? "" : formatLegalAddress(),
    EMAIL: LEGAL_DATA.email,
    PHONE: LEGAL_DATA.phone,
  };

  const sections: LegalSection[] = privacy.sections.map((section) => ({
    heading: section.heading,
    blocks: section.blocks
      .map((block): LegalBlock | null => {
        if (block.type === "ul") {
          const items = resolveLegalLines(
            block.items,
            values,
            COOKIE_POLICY_HREF,
          );
          // Every line dropped — drop the list rather than render an empty one.
          return items.length > 0 ? { type: "ul", items } : null;
        }
        const runs = resolveLegalText(block.text, values, COOKIE_POLICY_HREF);
        return runs ? { type: "p", runs } : null;
      })
      .filter((block): block is LegalBlock => block !== null),
  }));

  return (
    <>
      <SiteNav />
      <main>
        <LegalPage
          title={privacy.title}
          lastUpdatedLabel={t("lastUpdated")}
          // The canonical file carries its own date, which is deliberately not
          // LEGAL_DATA.lastUpdated: that one tracks /legal and /cookies, and
          // this document was revised on its own schedule.
          lastUpdated={privacy.lastUpdated}
          intro={privacy.intro}
          sections={sections}
          backLabel={t("backHome")}
        />
      </main>
      <Footer />
    </>
  );
}
