import type { ReactNode } from "react";
import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Kicker } from "@/components/ui/Kicker";
import { SerifHeading } from "@/components/ui/SerifHeading";
import { groupCreditsByBarrio, splitOverviewCredits } from "@/lib/image-credits";
import { licenceFor, licenceHref } from "@/lib/image-licences";
import { urlFor } from "@/sanity/lib/image";
import type { NEIGHBOURHOOD_IMAGE_CREDITS_QUERY_RESULT } from "@/sanity/types.gen";

/**
 * Public attribution for the photographs in the Barrios section.
 *
 * A server component, and deliberately plain: no hero, no motion, no reveal —
 * this page exists to be read and cited, and the licences it satisfies are
 * better served by text that is present on first paint. The chrome (dark header
 * band, narrow measure, hairline rules, label/value grid) is lifted from
 * `LegalPage` so it reads as part of the same legal set.
 *
 * Only licence-mandated fields are rendered, and only when the record actually
 * has them — nothing is inferred or filled in. The internal columns of the
 * Studio record (`verification`, `notes`, the internal name) are not even
 * projected by the query, so they cannot leak here.
 */

type Credit = NEIGHBOURHOOD_IMAGE_CREDITS_QUERY_RESULT[number];

const COLUMN = "mx-auto w-full max-w-[72ch]";

/** Hostname as link text — more informative than "see source", still exact. */
function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export async function ImageCredits({
  locale,
  credits,
}: {
  locale: string;
  credits: NEIGHBOURHOOD_IMAGE_CREDITS_QUERY_RESULT;
}) {
  const t = await getTranslations({ locale, namespace: "imageCredits" });
  const tPage = await getTranslations({ locale, namespace: "pages.imageCredits" });

  const groups = groupCreditsByBarrio(credits);
  // Overview photographs that belong to no barrio get a full entry here; the
  // rest are credited under their barrio and only cross-linked, so the same
  // attribution is never printed twice. Either way the "#overview" anchor
  // exists whenever there is an overview photograph to credit.
  const {
    all: overview,
    only: overviewOnly,
    shared: overviewShared,
  } = splitOverviewCredits(credits);

  const licenceLabel = (code: Credit["licence"]) => {
    const licence = licenceFor(code);
    if (licence?.name) return licence.name;
    if (code === "public-domain") return t("licences.publicDomain");
    if (code === "custom") return t("licences.custom");
    return t("licences.unknown");
  };

  /** A licence name, linked to its deed when there is one to link. */
  const licenceNode = (code: Credit["licence"], override: string | null) => {
    const href = licenceHref(code, override);
    const label = licenceLabel(code);
    return href ? (
      <a
        href={href}
        target="_blank"
        rel="license noreferrer"
        className="underline underline-offset-4 transition-colors duration-300 hover:text-brown"
      >
        {label}
      </a>
    ) : (
      label
    );
  };

  function rowsFor(credit: Credit) {
    const rows: { label: string; value: ReactNode }[] = [];

    if (credit.creator?.trim())
      rows.push({ label: t("creator"), value: credit.creator });

    if (credit.sourceUrl?.trim())
      rows.push({
        label: t("source"),
        value: (
          <a
            href={credit.sourceUrl}
            target="_blank"
            rel="noreferrer"
            className="underline underline-offset-4 transition-colors duration-300 hover:text-brown"
          >
            {hostOf(credit.sourceUrl)}
          </a>
        ),
      });

    if (credit.licence)
      rows.push({
        label: t("licence"),
        value: licenceNode(credit.licence, credit.licenceUrl),
      });

    // Notices the source obliges us to reproduce, verbatim and public.
    const notices = [credit.extraAttribution, credit.attributionRequirements]
      .map((notice) => notice?.trim())
      .filter((notice): notice is string => Boolean(notice));
    if (notices.length > 0)
      rows.push({
        label: t("attribution"),
        value: notices.map((notice, i) => (
          <span key={i} className={i === 0 ? "block" : "mt-2 block"}>
            {notice}
          </span>
        )),
      });

    if (credit.modified) {
      // The licence obliges us to state that the image was changed, so a record
      // with no description still gets a notice — a generic one, which says only
      // what we know for certain rather than inventing the specifics.
      const described = credit.modificationNote?.trim();
      const note =
        described ||
        (credit.aiAssisted ? t("modifiedAiFallback") : t("modifiedFallback"));
      const previous = credit.previousNotices?.trim();

      rows.push({
        label: t("modifications"),
        value: (
          <>
            <span className="block">{note}</span>
            {previous && <span className="mt-2 block">{previous}</span>}
          </>
        ),
      });

      if (credit.adaptedLicence)
        rows.push({
          label: t("adaptedLicence"),
          value: licenceNode(credit.adaptedLicence, credit.adaptedLicenceUrl),
        });
    }

    return rows;
  }

  /**
   * A shared photograph is listed under every barrio that uses it, so the
   * anchor has to be scoped by section — two elements with the same `id` is
   * invalid HTML, and the browser would always jump to the first one.
   */
  const anchorFor = (credit: Credit, scope: string) =>
    `credit-${scope}-${credit._id}`;

  function Entry({ credit, scope }: { credit: Credit; scope: string }) {
    const rows = rowsFor(credit);
    const thumb = credit.image?.asset
      ? urlFor(credit.image).width(224).height(224).fit("crop").url()
      : null;

    return (
      <article
        id={anchorFor(credit, scope)}
        className="scroll-mt-28 border-t border-line pt-8 first:border-t-0 first:pt-0 sm:flex sm:gap-7"
      >
        {thumb && (
          <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-card bg-cream">
            <Image
              src={thumb}
              // Decorative here: the entry beside it names the photograph.
              alt=""
              fill
              loading="lazy"
              sizes="112px"
              className="object-cover"
            />
          </div>
        )}

        <div className="mt-5 min-w-0 flex-1 sm:mt-0">
          {credit.originalTitle?.trim() && (
            <p className="font-serif text-[20px] italic leading-[1.3] text-brown">
              {credit.originalTitle}
            </p>
          )}

          {rows.length > 0 && (
            <dl
              className={`grid gap-x-8 gap-y-2 sm:grid-cols-[8rem_1fr] ${
                credit.originalTitle?.trim() ? "mt-4" : ""
              }`}
            >
              {rows.map((row, i) => (
                <div key={i} className="contents">
                  <dt className="text-[11px] uppercase tracking-[0.16em] text-clay sm:pt-1">
                    {row.label}
                  </dt>
                  <dd className="text-[15px] font-light leading-[1.7] text-deep/85">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </article>
    );
  }

  return (
    <article>
      {/* Header — same compact dark band as the legal pages, so it clears the
          fixed nav and keeps it legible. */}
      <header className="bg-deep px-6 pt-36 pb-14 text-cream sm:px-10 lg:px-12 lg:pt-40">
        <div className={COLUMN}>
          <SerifHeading as="h1" className="text-[36px] leading-[1.05] sm:text-[48px]">
            {tPage("title")}
          </SerifHeading>
        </div>
      </header>

      <div className="px-6 py-16 sm:px-10 lg:px-12 lg:py-20">
        <div className={COLUMN}>
          <p className="text-[17px] font-light leading-[1.8] text-deep/85">
            {tPage("intro")}
          </p>
          <p className="mt-4 text-[17px] font-light leading-[1.8] text-deep/85">
            {t("introSecond")}
          </p>

          {credits.length === 0 ? (
            <p className="mt-12 border-t border-line pt-12 text-[15px] font-light leading-[1.8] text-deep/70">
              {t("empty")}
            </p>
          ) : (
            <div className="mt-16 flex flex-col gap-16">
              {overview.length > 0 && (
                <section id="overview" className="scroll-mt-24">
                  <Kicker>{t("overviewHeading")}</Kicker>

                  {overviewOnly.length > 0 && (
                    <div className="mt-8 flex flex-col gap-8">
                      {overviewOnly.map((credit) => (
                        <Entry key={credit._id} credit={credit} scope="overview" />
                      ))}
                    </div>
                  )}

                  {overviewShared.length > 0 && (
                    <>
                      <p className="mt-8 text-[15px] font-light leading-[1.7] text-deep/80">
                        {t("overviewNote")}
                      </p>
                      <ul className="mt-5 flex flex-col gap-2">
                        {overviewShared.map((credit) => {
                          const barrio = credit.neighbourhoods?.[0];
                          if (!barrio) return null;
                          return (
                            <li key={credit._id}>
                              <a
                                href={`#${anchorFor(credit, barrio.slug)}`}
                                className="text-[11px] uppercase tracking-[0.16em] text-brown underline-offset-4 transition-opacity duration-300 hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
                              >
                                {t("overviewSeeIn", { barrio: barrio.name })}
                              </a>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                </section>
              )}

              {groups.map(({ barrio, credits: group }) => (
                <section key={barrio.slug} id={barrio.slug} className="scroll-mt-24">
                  <SerifHeading
                    as="h2"
                    className="text-[26px] leading-[1.15] text-brown sm:text-[30px]"
                  >
                    {barrio.name}
                  </SerifHeading>
                  <div className="mt-8 flex flex-col gap-8">
                    {group.map((credit) => (
                      <Entry key={credit._id} credit={credit} scope={barrio.slug} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}

          <div className="mt-16 border-t border-line pt-10">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-brown transition-opacity duration-300 hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
            >
              <span aria-hidden>←</span>
              {t("backHome")}
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
