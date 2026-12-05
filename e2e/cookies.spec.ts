import { test, expect } from "@playwright/test";
import esMessages from "../messages/es.json";
import enMessages from "../messages/en.json";

/**
 * The cookie policy, and the one cookie the site actually sets to visitors.
 *
 * This spec runs against the ungated server, which is the state the published
 * site will be in: no access cookie exists, so the policy must not disclose
 * one (the gated half of that pair lives in coming-soon.spec.ts).
 *
 * The language-cookie tests are the regression guard for `src/proxy.ts`. The
 * cookie is exempt from consent only because the visitor chooses the language
 * (AEPD cookie guide), and next-intl's middleware will set it from pure
 * browser-language comparison unless it is stopped — which is exactly the
 * "Solo se guarda si cambias de idioma" sentence on the page. If these fail,
 * the published policy has become untrue.
 */

const LOCALES = ["es", "en"] as const;
const CATALOGS = { es: esMessages, en: enMessages };

for (const locale of LOCALES) {
  test.describe(`cookie policy (${locale})`, () => {
    test("renders its full draft text, without the access cookie", async ({
      page,
    }) => {
      const cookies = CATALOGS[locale].legal.cookies;
      await page.goto(`/${locale}/cookies`);

      await expect(
        page.getByRole("heading", { level: 1, name: cookies.title }),
      ).toBeVisible();

      // Every section, in the catalog's order — which is the canonical
      // document's order (asserted in src/lib/legal-text.test.ts).
      const headings = await page
        .getByRole("heading", { level: 2 })
        .allTextContents();
      expect(headings).toEqual(cookies.sections.map((s) => s.heading));

      // Section 2 lists the language cookie and nothing else: with the gate
      // off there is no access cookie to name, so that bullet goes whole
      // rather than printing an empty name.
      const bullets = await page.locator("article ul li").allTextContents();
      expect(bullets).toHaveLength(1);
      expect(bullets[0]).toContain("NEXT_LOCALE");
      expect(bullets.join(" ")).not.toContain("cm_access");

      await expect(
        page.locator(`a[href="/${locale}/privacy"]`).first(),
      ).toBeVisible();

      // No marker survives to the reader.
      const body = await page.locator("article").innerText();
      expect(body).not.toMatch(/\[[A-Z_]+[:\]]|\*\*/);
    });
  });
}

test.describe("the language cookie", () => {
  test("is not set by browsing, in either language", async ({ browser }) => {
    const context = await browser.newContext({
      locale: "es-ES",
      extraHTTPHeaders: { "Accept-Language": "es-ES,es;q=0.9" },
    });
    const page = await context.newPage();

    for (const path of ["/es", "/es/services", "/en", "/en/services"]) {
      await page.goto(path);
    }
    expect(await context.cookies()).toEqual([]);
    await context.close();
  });

  test("is not set by browser-language detection on an unprefixed path", async ({
    browser,
  }) => {
    const context = await browser.newContext({
      locale: "en-US",
      extraHTTPHeaders: { "Accept-Language": "en-US,en;q=0.9" },
    });
    const page = await context.newPage();

    // Detection still has to work — it just must not leave a cookie behind.
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
    expect(await context.cookies()).toEqual([]);
    await context.close();
  });

  test("is not set when a shared link's locale contradicts the browser's", async ({
    browser,
  }) => {
    // The case that used to set it: next-intl's middleware compares the served
    // locale with the Accept-Language one and writes the cookie when they
    // differ. A Spanish browser opening a shared /en link is enough.
    const context = await browser.newContext({
      locale: "es-ES",
      extraHTTPHeaders: { "Accept-Language": "es-ES,es;q=0.9" },
    });
    const page = await context.newPage();

    await page.goto("/en");
    await page.goto("/en/services");
    expect(await context.cookies()).toEqual([]);
    await context.close();
  });

  test("is set by the menu switch, and then remembered", async ({ browser }) => {
    const context = await browser.newContext({
      locale: "es-ES",
      extraHTTPHeaders: { "Accept-Language": "es-ES,es;q=0.9" },
    });
    const page = await context.newPage();
    await page.goto("/es");

    await page.getByRole("link", { name: "EN", exact: true }).first().click();
    await expect(page).toHaveURL(/\/en$/);

    const [cookie, ...rest] = await context.cookies();
    expect(rest).toEqual([]);
    expect(cookie.name).toBe("NEXT_LOCALE");
    expect(cookie.value).toBe("en");
    // Session cookie: no expiry. /cookies says "sesión" / "session".
    expect(cookie.expires).toBe(-1);

    // The choice has to outrank the Spanish Accept-Language afterwards.
    await page.goto("/");
    await expect(page).toHaveURL(/\/en$/);
    await context.close();
  });
});
