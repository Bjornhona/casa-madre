import type { Metadata } from "next";
import { setRequestLocale } from "next-intl/server";
import { SiteNav } from "@/components/SiteNav";
import { Footer } from "@/components/Footer";
import { ImageCredits } from "@/components/ImageCredits";
import { pageMetadata } from "@/lib/page-metadata";
import { sanityFetch } from "@/sanity/lib/live";
import { NEIGHBOURHOOD_IMAGE_CREDITS_QUERY } from "@/sanity/lib/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return pageMetadata(locale, "imageCredits", "/image-credits");
}

export default async function ImageCreditsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const { data: credits } = await sanityFetch({
    query: NEIGHBOURHOOD_IMAGE_CREDITS_QUERY,
    params: { locale },
  });

  return (
    <>
      <SiteNav />
      <main>
        <ImageCredits locale={locale} credits={credits} />
      </main>
      <Footer />
    </>
  );
}
