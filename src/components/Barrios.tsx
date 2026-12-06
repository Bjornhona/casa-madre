"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Section } from "@/components/ui/Section";
import { Kicker } from "@/components/ui/Kicker";
import { SerifHeading } from "@/components/ui/SerifHeading";
import { CTALink } from "@/components/ui/CTALink";
import { fadeUp, staggerContainer } from "@/lib/motion";
import { urlFor } from "@/sanity/lib/image";
import type { NEIGHBOURHOODS_QUERY_RESULT } from "@/sanity/types.gen";

// Tasteful Barcelona placeholders, keyed by slug so they stay correct
// regardless of the editor's ordering. Used only until a neighbourhood has a
// real image in Sanity (brief §9 allows interim imagery).
const FALLBACK_IMAGES: Record<string, string> = {
  sarria: "https://images.unsplash.com/photo-1607706189992-eae578626c86?auto=format&fit=crop&w=900&q=85",
  "sant-gervasi": "https://images.unsplash.com/photo-1554995207-c18c203602cb?auto=format&fit=crop&w=900&q=85",
  "turo-park": "https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=900&q=85",
  eixample: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85",
  gracia: "https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=900&q=85",
  pedralbes: "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=900&q=85",
};

const GENERIC_FALLBACK =
  "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=85";

export function Barrios({
  neighbourhoods,
  variant = "page",
  creditsHref,
}: {
  neighbourhoods: NEIGHBOURHOODS_QUERY_RESULT;
  variant?: "home" | "page";
  /**
   * Target for the discreet image-attribution link under the grid. Passed only
   * when a credited photograph actually appears on this page, so the link and
   * the section it points at come and go together. Omitted on the home page.
   */
  creditsHref?: string;
}) {
  const t = useTranslations("barrios");
  const locale = useLocale();
  const reduce = useReducedMotion();
  const container = staggerContainer(reduce, 0.1);
  const item = fadeUp(reduce);
  const isHome = variant === "home";

  return (
    <Section id="barrios" aria-labelledby="barrios-kicker" className="border-line border-b">
      <Kicker id="barrios-kicker">{t("label")}</Kicker>
      <p className="mt-6 max-w-184 font-serif text-[24px] leading-[1.2] text-deep sm:text-[29px]">
        {t("intro")}
      </p>

      <motion.ul
        variants={container}
        initial="hidden"
        whileInView="show"
        viewport={{ once: true, amount: 0.15 }}
        className="mt-14 grid grid-cols-1 sm:grid-cols-2 gap-5 lg:grid-cols-4"
      >
        {neighbourhoods.map((barrio) => {
          // Width AND height on purpose, unlike the hero and the gallery: this
          // card is 4:3 at every breakpoint, so asking the CDN for 4:3 lets
          // @sanity/image-url apply the hotspot and crop itself (it emits the
          // `rect`) and leaves `object-cover` nothing to trim. No
          // `object-position` belongs here: that rect has already framed the
          // focal point, so panning on top of it would move the image off it.
          // If this card ever stops being 4:3, drop the height and add
          // focalObjectPosition(), the way NeighbourhoodView does.
          const src = barrio.image?.asset
            ? urlFor(barrio.image).width(900).height(675).fit("crop").url()
            : (FALLBACK_IMAGES[barrio.slug] ?? GENERIC_FALLBACK);

          return (
            <motion.li
              key={barrio._id}
              variants={item}
              className="overflow-hidden rounded-card border border-line bg-cream"
            >
              <a
                href={`/${locale}/neighbourhoods/${barrio.slug}`}
                className="group block h-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brown"
              >
                <div className="relative aspect-4/3 w-full overflow-hidden">
                  <Image
                    src={src}
                    alt={barrio.image?.alt ?? ""}
                    fill
                    sizes="(min-width: 1024px) 25vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
                  />
                </div>
                <div className="p-6">
                  <SerifHeading as="h3" className="text-[26px] text-brown">
                    {barrio.name}
                  </SerifHeading>
                  {barrio.blurb && (
                    <p className="mt-3 text-[14px] leading-[1.55] text-deep/80">
                      {barrio.blurb}
                    </p>
                  )}
                  <span className="mt-5 inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-brown">
                    {t("discover")}
                    <ArrowRight
                      className="h-3.5 w-3.5 transition-transform duration-500 ease-out group-hover:translate-x-1"
                      strokeWidth={1.5}
                      aria-hidden
                    />
                  </span>
                </div>
              </a>
            </motion.li>
          );
        })}
      </motion.ul>

      {isHome && (
        <div className="mt-12">
          <CTALink href={`/${locale}/neighbourhoods`}>{t("viewAll")}</CTALink>
        </div>
      )}

      {!isHome && creditsHref && (
        <div className="mt-12">
          <a
            href={creditsHref}
            className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.16em] text-clay transition-colors duration-300 hover:text-brown focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brown focus-visible:ring-offset-2 focus-visible:ring-offset-ivory"
          >
            {t("detail.creditsLink")}
            <span aria-hidden>→</span>
          </a>
        </div>
      )}
    </Section>
  );
}
