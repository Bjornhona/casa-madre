/**
 * Name and attributes of the language cookie.
 *
 * Declared here rather than left to next-intl's defaults so that one constant
 * is shared by everything with an opinion about it: the routing config, the
 * proxy (which suppresses next-intl's *automatic* write of it — see
 * `src/proxy.ts`), and /cookies, which has to name it and state its lifetime
 * exactly.
 *
 * These ARE next-intl 4.13's defaults — `{ name: "NEXT_LOCALE", sameSite: "lax" }`
 * with no `maxAge`, hence a session cookie, which is what a real browser check
 * showed. Spelled out so an upstream change to them cannot silently make the
 * published cookie policy untrue; `legal-text.test.ts` pins the absence of
 * `maxAge` to the "sesión" / "session" wording.
 *
 * Its own module, with no next-intl import, so the unit tests can read it
 * without pulling the routing stack in.
 */
export const LOCALE_COOKIE = {
  name: "NEXT_LOCALE",
  sameSite: "lax",
} as const;
