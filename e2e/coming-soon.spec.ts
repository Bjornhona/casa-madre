import { test, expect } from "@playwright/test";
import esMessages from "../messages/es.json";
import enMessages from "../messages/en.json";

/**
 * The holding page (src/proxy.ts + src/components/ComingSoon.tsx).
 *
 * This spec is the only one that runs with NEXT_PUBLIC_COMING_SOON=true — the
 * "coming-soon" project in playwright.config.ts points it at its own gated
 * server. Everything else runs against the real site. Keep it that way: the
 * gate rewrites *every* route, so running the rest of the suite behind it
 * fails every test for the same uninformative reason.
 */

const LOCALES = ["es", "en"] as const;
const CATALOGS = { es: esMessages, en: enMessages };

for (const locale of LOCALES) {
  test.describe(`holding page (${locale})`, () => {
    test("gates the real site and shows the holding page instead", async ({
      page,
    }) => {
      const t = CATALOGS[locale].comingSoon;

      // A normal route is rewritten, not redirected — the URL must stay put.
      await page.goto(`/${locale}/properties`);
      await expect(page).toHaveURL(new RegExp(`/${locale}/properties$`));

      await expect(page.getByText(t.subtitle)).toBeVisible();

      // None of the real site leaks through: no nav, so no way in.
      await expect(
        page.locator('button[aria-controls="nav-overlay"]'),
      ).toHaveCount(0);
      await expect(page.locator("footer nav")).toHaveCount(0);
    });

    test("keeps the team access route reachable through the gate", async ({
      page,
    }) => {
      // Gating /acceso would lock out the only way past the gate.
      await page.goto(`/${locale}/acceso`);
      await expect(page).toHaveURL(new RegExp(`/${locale}/acceso$`));
      await expect(page.locator('input[type="password"]')).toBeVisible();
    });

    test("stays out of the search index", async ({ page }) => {
      await page.goto(`/${locale}`);
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
        "content",
        /noindex/,
      );
    });

    /**
     * The legal documents are deliberately *not* gated: someone who follows
     * the holding page's contact links has to be able to read what happens to
     * their data. They are the only real pages reachable while the hold is on,
     * so each has to carry its own noindex — the holding page is no longer
     * there to do it for them.
     */
    test("keeps the legal documents readable through the gate", async ({
      page,
    }) => {
      const routes = [
        { path: "legal", heading: CATALOGS[locale].legal.aviso.title },
        { path: "privacy", heading: CATALOGS[locale].legal.privacidad.title },
        { path: "cookies", heading: CATALOGS[locale].legal.cookies.title },
      ];

      for (const route of routes) {
        await page.goto(`/${locale}/${route.path}`);
        await expect(page).toHaveURL(new RegExp(`/${locale}/${route.path}$`));

        // Real content, not the holding page.
        await expect(
          page.getByRole("heading", { level: 1, name: route.heading }),
        ).toBeVisible();
        await expect(page.locator("footer nav")).toBeVisible();

        // ...but still out of the index while the hold is on.
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
          "content",
          /noindex/,
        );
      }
    });

    test("the legal notice renders its full draft text", async ({ page }) => {
      const aviso = CATALOGS[locale].legal.aviso;
      await page.goto(`/${locale}/legal`);

      // All ten sections, in the catalog's order — which is the canonical
      // document's order (asserted in src/lib/legal-text.test.ts).
      const headings = await page
        .getByRole("heading", { level: 2 })
        .allTextContents();
      expect(headings).toEqual(aviso.sections.map((s) => s.heading));

      // The three documents it links to all resolve inside this locale.
      for (const path of ["privacy", "cookies", "image-credits"]) {
        await expect(
          page.locator(`a[href="/${locale}/${path}"]`).first(),
        ).toBeVisible();
      }

      // No placeholder or bold marker survives to the page: an unresolved
      // `[NIF]` or `**` would be a visible hole in a legal disclosure.
      const body = await page.locator("article").innerText();
      expect(body).not.toMatch(/\[[A-Z_]+[:\]]|\*\*/);
    });

    /**
     * The access cookie exists only while the gate is on, so this is the only
     * project that can see it disclosed. The mirror image — absent once the
     * gate is off — is in cookies.spec.ts.
     */
    test("the cookie policy discloses the access cookie while gated", async ({
      page,
    }) => {
      const cookies = CATALOGS[locale].legal.cookies;
      await page.goto(`/${locale}/cookies`);

      const headings = await page
        .getByRole("heading", { level: 2 })
        .allTextContents();
      expect(headings).toEqual(cookies.sections.map((s) => s.heading));

      const bullets = await page.locator("article ul li").allTextContents();
      expect(bullets).toHaveLength(2);
      expect(bullets[0]).toContain("NEXT_LOCALE");
      expect(bullets[1]).toContain("cm_access");
      expect(bullets[1]).toContain(locale === "es" ? "30 días" : "30 days");

      await expect(
        page.locator(`a[href="/${locale}/privacy"]`).first(),
      ).toBeVisible();
      const body = await page.locator("article").innerText();
      expect(body).not.toMatch(/\[[A-Z_]+[:\]]|\*\*/);
    });

    test("the privacy policy renders its full approved text", async ({
      page,
    }) => {
      const privacy = CATALOGS[locale].legal.privacidad;
      await page.goto(`/${locale}/privacy`);

      // Every section, in the catalog's order — which is the canonical
      // document's order (asserted in src/lib/legal-text.test.ts).
      const headings = await page
        .getByRole("heading", { level: 2 })
        .allTextContents();
      expect(headings).toEqual(privacy.sections.map((s) => s.heading));

      // The cookie-policy link in section 7 resolves inside this locale.
      await expect(
        page.locator(`a[href="/${locale}/cookies"]`).first(),
      ).toBeVisible();
    });
  });
}
