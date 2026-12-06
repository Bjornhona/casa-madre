"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import type { PortableTextBlock } from "@portabletext/react";
import { Kicker } from "@/components/ui/Kicker";
import { SerifHeading } from "@/components/ui/SerifHeading";
import { CTALink } from "@/components/ui/CTALink";
import { JournalPortableText } from "@/components/JournalPortableText";
import {
  EASE,
  fadeUp,
  restrainedAnimation,
  staggerContainer,
} from "@/lib/motion";
import { contactoHref } from "@/lib/contacto-href";
import { paragraphs } from "@/lib/first-paragraph";
import { filled } from "@/lib/content";
import { cn } from "@/lib/cn";
import { creditAnchor } from "@/lib/image-credits";
import { focalObjectPosition } from "@/lib/image-focus";
import { urlFor } from "@/sanity/lib/image";
import type { NEIGHBOURHOOD_BY_SLUG_QUERY_RESULT } from "@/sanity/types.gen";
import { PageHero } from "./ui/PageHero";

type Neighbourhood = NonNullable<NEIGHBOURHOOD_BY_SLUG_QUERY_RESULT>;
export type HeroImage = {
  heroSrc: string;
  heroAlt: string;
  heroName: string;
  heroTagline?: string[];
  heroPosition?: string;
};

// Public env — safe in the client bundle. Stripped to digits for the wa.me link.
const WHATSAPP = (process.env.NEXT_PUBLIC_WHATSAPP ?? "").replace(/\D/g, "");

/**
 * Width requested from the Sanity CDN for the map. The originals are ~1288px
 * and ~1.5 MB; this is ample for a column that never exceeds 24rem (plus
 * retina) and cuts the payload by an order of magnitude. Paired with
 * `fit("max")` so a smaller map is never upscaled and nothing is ever cropped.
 */
const MAP_WIDTH = 1000;

/**
 * Widths requested from the Sanity CDN for the two cropped-by-CSS surfaces.
 *
 * Deliberately a width with NO height. Asking for both would make
 * @sanity/image-url bake one aspect ratio into the file — and since both
 * containers below change ratio with the viewport, `object-cover` would then
 * re-crop that file from the centre and throw the editor's hotspot away. With
 * width alone the builder still applies the editor's *crop* (it emits the
 * `rect`), the delivered image keeps that crop's own ratio, and
 * `focalObjectPosition` does the final framing in CSS, correctly at every
 * width. See src/lib/image-focus.ts.
 */
const HERO_WIDTH = 2000;
const GALLERY_WIDTH = 1400;

export function NeighbourhoodView({ barrio }: { barrio: Neighbourhood }) {
  const t = useTranslations("barrios.detail");
  const locale = useLocale();
  const reduce = useReducedMotion();

  // Hero falls back to the card image, so the focal point has to follow
  // whichever one is actually being shown.
  const heroImageSource = barrio.heroImage?.asset
    ? barrio.heroImage
    : barrio.image?.asset
      ? barrio.image
      : null;
  const heroSrc = heroImageSource
    ? urlFor(heroImageSource).width(HERO_WIDTH).url()
    : null;
  const heroAlt = heroImageSource?.alt ?? "";
  const heroPosition = focalObjectPosition(heroImageSource);

  const gallery = (barrio.gallery ?? []).filter((g) => g?.asset);
  const highlights = (barrio.highlights ?? []).filter((h) => h?.label || h?.value);
  const body = barrio.body ?? [];

  // Transit copy is one field with blank lines between paragraphs, like every
  // other long text in the Studio. `filled` then drops anything whitespace-only
  // so a field an editor opened and left blank renders nothing at all — no
  // heading, no rule, no spacing.
  const mobility = filled(paragraphs(barrio.mobility));

  // An image field an editor opened and cleared leaves `{}` behind, so the
  // asset — not the field — decides whether there is a map.
  const map = barrio.map?.asset ? barrio.map : null;

  // Only when the map's asset has a credit record that also names this barrio;
  // the query returns null otherwise, and the link disappears with it.
  const mapCreditHref = barrio.mapCreditId
    ? `/${locale}/image-credits#${creditAnchor(barrio.mapCreditId, barrio.slug)}`
    : null;

  const restrained = restrainedAnimation(reduce);
  const container = staggerContainer(reduce, 0.1);
  const galleryItem = fadeUp(reduce, { y: 24, duration: 0.7 });

  // The CMS blurb is a single line; PageHero takes one entry per paragraph.
  // Left undefined when absent so the hero falls back to the catalog intro.
  const tagline = barrio.blurb ? [barrio.blurb] : undefined;

  const heroImage: HeroImage | undefined = heroSrc
    ? { heroSrc, heroAlt, heroName: barrio.name, heroTagline: tagline, heroPosition }
    : undefined;

  return (
    <article>
      {/* PAGE HERO — heroImage full-bleed with the name + lifestyle line, or a dark
          band fallback when no image is set yet. */}
      <PageHero pageKey="barrios" item={{ image: heroImage, kicker: t("kicker"), title: barrio.name, tagline }} />

      {/* BODY */}
      <section className="px-6 pt-12 pb-4 sm:px-10 sm:pt-16 lg:px-12">
        <div className="mx-auto w-full max-w-[1240px]">
          <a
            href={`/${locale}/neighbourhoods`}
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-brown transition-opacity duration-300 hover:opacity-70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
          >
            <span aria-hidden>←</span>
            {t("backLink")}
          </a>

          {/* Intro paragraph — the editorial "feel" of the barrio. */}
          {barrio.intro && (
            <motion.p
              variants={restrained}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.4 }}
              className="mt-10 max-w-[60ch] font-serif text-[24px] italic leading-[1.4] text-brown sm:text-[29px]"
            >
              {barrio.intro}
            </motion.p>
          )}

          {/* Rich body — same editorial treatment as the journal article. */}
          {body.length > 0 && (
            <motion.div
              variants={restrained}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.05 }}
              className="mt-10 max-w-[65ch]"
            >
              <JournalPortableText value={body as unknown as PortableTextBlock[]} />
            </motion.div>
          )}

          {/* Conexiones y movilidad — prose, so it sits with the editorial
              text it continues rather than after the gallery, which reads as a
              visual break. Same secondary-section treatment as Highlights
              below: top rule, Kicker, then the copy.

              The map belongs to this section rather than the gallery: it
              answers the same question the transit copy does. Side by side at
              desktop, stacked below it, and whichever of the two exists alone
              carries the section on its own. */}
          {(mobility.length > 0 || map) && (
            <motion.div
              variants={restrained}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              className="mt-16 border-t border-line pt-10"
            >
              <Kicker>{t("mobilityLabel")}</Kicker>

              <div
                className={cn(
                  "mt-8",
                  mobility.length > 0 &&
                    map &&
                    "grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)] lg:gap-14",
                )}
              >
                {mobility.length > 0 && (
                  <div>
                    {mobility.map((paragraph, i) => (
                      <p
                        key={i}
                        className={`max-w-[65ch] text-[17px] font-light leading-[1.7] text-deep/85 ${
                          i === 0 ? "" : "mt-4"
                        }`}
                      >
                        {paragraph}
                      </p>
                    ))}
                  </div>
                )}

                {map && (
                  // A map has to be legible as a whole, so it is never cropped:
                  // no hotspot, no `fill`, no fixed-height box. Intrinsic
                  // width/height reserve the right aspect before load, and
                  // `h-auto` then lets the real image set its own height.
                  <figure className={mobility.length > 0 ? "" : "max-w-[30rem]"}>
                    <Image
                      src={urlFor(map).width(MAP_WIDTH).fit("max").url()}
                      alt={map.alt ?? ""}
                      width={map.width ?? MAP_WIDTH}
                      height={map.height ?? MAP_WIDTH}
                      loading="lazy"
                      sizes={
                        mobility.length > 0
                          ? "(min-width: 1024px) 24rem, 100vw"
                          : "(min-width: 640px) 30rem, 100vw"
                      }
                      className="h-auto w-full rounded-card bg-cream object-contain"
                    />

                    {mapCreditHref && (
                      <figcaption className="mt-3">
                        <a
                          href={mapCreditHref}
                          className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-clay transition-colors duration-300 hover:text-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
                        >
                          {t("mapCreditLink")}
                          <span aria-hidden>→</span>
                        </a>
                      </figcaption>
                    )}
                  </figure>
                )}
              </div>
            </motion.div>
          )}

          {/* Editorial gallery */}
          {gallery.length > 0 && (
            <motion.div
              variants={container}
              initial="hidden"
              whileInView="show"
              viewport={{ once: true, amount: 0.1 }}
              className="mt-16 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5"
            >
              {gallery.map((img, i) => (
                <motion.div
                  key={img._key ?? `g-${i}`}
                  variants={galleryItem}
                  className={`relative aspect-[4/3] overflow-hidden rounded-card bg-cream ${
                    gallery.length % 2 === 1 && i === 0 ? "sm:col-span-2 sm:aspect-[16/7]" : ""
                  }`}
                >
                  <Image
                    src={urlFor(img).width(GALLERY_WIDTH).url()}
                    alt={img.alt ?? ""}
                    fill
                    loading="lazy"
                    sizes="(min-width: 640px) 50vw, 100vw"
                    className="object-cover"
                    // The feature tile is 4:3 on a phone and 16:7 from sm up,
                    // so this container's ratio changes under the same image —
                    // the hotspot has to be applied in CSS, like the hero's.
                    style={{ objectPosition: focalObjectPosition(img) }}
                  />
                </motion.div>
              ))}
            </motion.div>
          )}

          {/* Highlights — warm editorial details, not a spec table. */}
          {highlights.length > 0 && (
            <div className="mt-16 border-t border-line pt-10">
              <Kicker>{t("highlightsLabel")}</Kicker>
              <dl className="mt-8 grid gap-x-12 gap-y-9 sm:grid-cols-2">
                {highlights.map((h, i) => (
                  <div key={i} className="border-t border-line pt-5">
                    {h.label && (
                      <dt className="text-[11px] uppercase tracking-[0.18em] text-clay">
                        {h.label}
                      </dt>
                    )}
                    {h.value && (
                      <dd className="mt-2 text-[17px] font-light leading-[1.6] text-deep/85">
                        {h.value}
                      </dd>
                    )}
                  </div>
                ))}
              </dl>
            </div>
          )}

          {/* Attribution for the licensed photographs above. Deliberately a
              single quiet link rather than captions on the images: the licences
              are satisfied on the credits page, and the gallery stays editorial.
              Hidden when this barrio has no credited photograph — the anchor it
              targets wouldn't exist. */}
          {barrio.imageCreditCount > 0 && (
            <div className="mt-14 border-t border-line pt-8">
              <a
                href={`/${locale}/image-credits#${barrio.slug}`}
                className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-clay transition-colors duration-300 hover:text-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
              >
                {t("creditsLink")}
                <span aria-hidden>→</span>
              </a>
            </div>
          )}
        </div>
      </section>

      {/* CONTACT CTA — dark band, carrying the zona pre-fill into the form. */}
      <section className="px-6 pb-20 pt-10 sm:px-10 lg:px-12">
        <motion.div
          initial={reduce ? { opacity: 1 } : { opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.7, ease: EASE }}
          className="mx-auto w-full max-w-[1240px] rounded-card bg-deep px-6 py-16 text-cream sm:px-12 lg:px-16"
        >
          <Kicker tone="sand">{t("ctaKicker")}</Kicker>
          <SerifHeading
            as="h2"
            className="mt-5 max-w-[20ch] text-[30px] leading-[1.08] sm:text-[40px]"
          >
            {t("ctaHeadline")}
          </SerifHeading>
          <p className="mt-5 max-w-[48ch] text-[15px] font-light leading-[1.6] text-cream/75">
            {t("ctaBody")}
          </p>
          <div className="mt-9 flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:gap-8">
            <CTALink
              href={contactoHref(locale, { zona: barrio.name })}
              variant="onDark"
            >
              {t("ctaPrimary")}
            </CTALink>
            {WHATSAPP && (
              <a
                href={`https://wa.me/${WHATSAPP}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[11px] uppercase tracking-[0.16em] text-cream/75 underline-offset-4 transition-colors duration-300 hover:text-cream hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cream focus-visible:ring-offset-2 focus-visible:ring-offset-transparent"
              >
                {t("ctaWhatsapp")}
              </a>
            )}
          </div>
        </motion.div>
      </section>
    </article>
  );
}
