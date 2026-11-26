import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { SiteNav } from "@/components/SiteNav";
import { Footer } from "@/components/Footer";
import { PageHero } from "@/components/ui/PageHero";
import { Barrios } from "@/components/Barrios";
import { pageMetadata } from "@/lib/page-metadata";
import { sanityFetch } from "@/sanity/lib/live";
import {
  NEIGHBOURHOODS_QUERY,
  OVERVIEW_IMAGE_CREDITS_COUNT_QUERY,
} from "@/sanity/lib/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "barrios", "/neighbourhoods");
}

export default async function BarriosPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [{ data: neighbourhoods }, { data: overviewCredits }] = await Promise.all([
    sanityFetch({ query: NEIGHBOURHOODS_QUERY, params: { locale } }),
    sanityFetch({ query: OVERVIEW_IMAGE_CREDITS_COUNT_QUERY }),
  ]);

  return (
    <>
      <SiteNav />
      <main>
        <PageHero pageKey="barrios" />
        <Barrios
          neighbourhoods={neighbourhoods}
          variant="page"
          creditsHref={
            overviewCredits > 0 ? `/${locale}/image-credits#overview` : undefined
          }
        />
      </main>
      <Footer />
    </>
  );
}
