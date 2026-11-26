/**
 * The licences a neighbourhood photograph can arrive under.
 *
 * One table, two consumers: the `imageCredit` Studio dropdown (which is why
 * `studioTitle` is Spanish, like every other label in the Studio) and the
 * public credits page. Keeping the canonical deed URLs here rather than in a
 * Sanity field is what makes the licence link "automatic" — the editor picks
 * CC BY-SA 4.0 and the right deed is linked, with no chance of a typo in a URL
 * that is legally load-bearing. `licenceUrl` on the document exists only as an
 * override, for the licences below that have no canonical deed of their own.
 *
 * Imported by `src/sanity/schemaTypes/imageCredit.ts` with a *relative* path:
 * `sanity schema extract` (the `typegen` script) runs outside Next and does not
 * resolve the `@/` alias.
 */

export type LicenceCode =
  | "cc-by-2.0"
  | "cc-by-2.5"
  | "cc-by-3.0"
  | "cc-by-4.0"
  | "cc-by-sa-2.0"
  | "cc-by-sa-2.5"
  | "cc-by-sa-3.0"
  | "cc-by-sa-4.0"
  | "cc0-1.0"
  | "public-domain"
  | "unsplash"
  | "pexels"
  | "custom"
  | "unknown";

type Licence = {
  /** Studio dropdown label. */
  studioTitle: string;
  /**
   * Public display name. `null` where the licence has no proper name of its
   * own — the credits page falls back to a localized label from the
   * `imageCredits.licences.*` catalog instead of inventing one.
   */
  name: string | null;
  /** Canonical licence deed. `null` where there is none to link to. */
  url: string | null;
  /** ShareAlike: an adaptation must itself carry a compatible SA licence. */
  shareAlike: boolean;
  /** Version number, for ordering ShareAlike compatibility. 0 = unversioned. */
  version: number;
};

export const LICENCES: Record<LicenceCode, Licence> = {
  "cc-by-2.0": {
    studioTitle: "CC BY 2.0",
    name: "CC BY 2.0",
    url: "https://creativecommons.org/licenses/by/2.0/",
    shareAlike: false,
    version: 2,
  },
  "cc-by-2.5": {
    studioTitle: "CC BY 2.5",
    name: "CC BY 2.5",
    url: "https://creativecommons.org/licenses/by/2.5/",
    shareAlike: false,
    version: 2.5,
  },
  "cc-by-3.0": {
    studioTitle: "CC BY 3.0",
    name: "CC BY 3.0",
    url: "https://creativecommons.org/licenses/by/3.0/",
    shareAlike: false,
    version: 3,
  },
  "cc-by-4.0": {
    studioTitle: "CC BY 4.0",
    name: "CC BY 4.0",
    url: "https://creativecommons.org/licenses/by/4.0/",
    shareAlike: false,
    version: 4,
  },
  "cc-by-sa-2.0": {
    studioTitle: "CC BY-SA 2.0",
    name: "CC BY-SA 2.0",
    url: "https://creativecommons.org/licenses/by-sa/2.0/",
    shareAlike: true,
    version: 2,
  },
  "cc-by-sa-2.5": {
    studioTitle: "CC BY-SA 2.5",
    name: "CC BY-SA 2.5",
    url: "https://creativecommons.org/licenses/by-sa/2.5/",
    shareAlike: true,
    version: 2.5,
  },
  "cc-by-sa-3.0": {
    studioTitle: "CC BY-SA 3.0",
    name: "CC BY-SA 3.0",
    url: "https://creativecommons.org/licenses/by-sa/3.0/",
    shareAlike: true,
    version: 3,
  },
  "cc-by-sa-4.0": {
    studioTitle: "CC BY-SA 4.0",
    name: "CC BY-SA 4.0",
    url: "https://creativecommons.org/licenses/by-sa/4.0/",
    shareAlike: true,
    version: 4,
  },
  "cc0-1.0": {
    studioTitle: "CC0 1.0 (dominio público)",
    name: "CC0 1.0",
    url: "https://creativecommons.org/publicdomain/zero/1.0/",
    shareAlike: false,
    version: 1,
  },
  "public-domain": {
    studioTitle: "Dominio público",
    // No single deed: public-domain status comes from age or from the author's
    // own declaration, so the editor supplies the reference URL if there is one.
    name: null,
    url: null,
    shareAlike: false,
    version: 0,
  },
  unsplash: {
    studioTitle: "Licencia Unsplash",
    name: "Unsplash License",
    url: "https://unsplash.com/license",
    shareAlike: false,
    version: 0,
  },
  pexels: {
    studioTitle: "Licencia Pexels",
    name: "Pexels License",
    url: "https://www.pexels.com/license/",
    shareAlike: false,
    version: 0,
  },
  custom: {
    studioTitle: "Otra licencia / personalizada",
    name: null,
    url: null,
    shareAlike: false,
    version: 0,
  },
  unknown: {
    studioTitle: "Desconocida / pendiente de verificar",
    name: null,
    url: null,
    shareAlike: false,
    version: 0,
  },
};

export const LICENCE_CODES = Object.keys(LICENCES) as LicenceCode[];

/** `options.list` for the Studio dropdowns, in table order. */
export const LICENCE_OPTIONS = LICENCE_CODES.map((value) => ({
  value,
  title: LICENCES[value].studioTitle,
}));

export const isLicenceCode = (value: unknown): value is LicenceCode =>
  typeof value === "string" && value in LICENCES;

/** The licence record for a stored code, or `undefined` if it isn't one. */
export const licenceFor = (code: unknown): Licence | undefined =>
  isLicenceCode(code) ? LICENCES[code] : undefined;

/**
 * The deed to link. A stored override wins — it is the only way to point at a
 * custom licence or at the page establishing public-domain status.
 */
export function licenceHref(
  code: unknown,
  override?: string | null,
): string | null {
  if (override?.trim()) return override.trim();
  return licenceFor(code)?.url ?? null;
}

/**
 * Which licences an *adaptation* of this photograph may carry.
 *
 * ShareAlike is the only condition that constrains it: an adaptation of a
 * CC BY-SA image must be released under the same licence or a later version of
 * it (CC's one-way compatibility), never under a non-SA licence. Everything
 * else returns `null` — no constraint to check.
 *
 * Note this binds the adapted *image*, not the rest of the site.
 */
export function compatibleAdaptedLicences(code: unknown): LicenceCode[] | null {
  const original = licenceFor(code);
  if (!original?.shareAlike) return null;
  return LICENCE_CODES.filter(
    (candidate) =>
      LICENCES[candidate].shareAlike &&
      LICENCES[candidate].version >= original.version,
  );
}
