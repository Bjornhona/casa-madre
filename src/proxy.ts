import createMiddleware from "next-intl/middleware";
import { NextResponse, type NextRequest } from "next/server";
import { routing } from "./i18n/routing";
import { LOCALE_COOKIE } from "./i18n/locale-cookie";
import { ACCESS_COOKIE, verifyAccessToken } from "./lib/preview-auth";

const intlMiddleware = createMiddleware(routing);

/**
 * Drop next-intl's *automatic* write of the language cookie, keeping everything
 * else the middleware set.
 *
 * next-intl's `syncCookie` writes NEXT_LOCALE whenever the locale it is about
 * to serve differs from the one `Accept-Language` would have negotiated. No
 * choice by the visitor is involved: opening a shared /en link in a Spanish
 * browser was enough to get the cookie set server-side on the first request.
 *
 * Under the AEPD cookie guide the language cookie is exempt from consent only
 * because the visitor *chooses* the language, so that write cannot stay — it is
 * also what /cookies now tells readers ("solo se guarda si cambias de idioma").
 * Reading the cookie is untouched, so locale detection and the redirects off
 * unprefixed paths still work; and the ES/EN switch still sets it, client-side,
 * through next-intl's own `syncLocaleCookie` (BaseLink), which fires only when
 * the locale actually changes.
 *
 * Rebuilt rather than patched in place. `response.cookies.delete()` is not it:
 * that emits a Max-Age=0 Set-Cookie, actively clearing a choice the visitor had
 * already made. And clearing the `set-cookie` header alone is not enough —
 * NextResponse proxies `cookies.set` and mirrors every cookie into
 * `x-middleware-set-cookie`, which the adapter replays onto the real response,
 * so the cookie came back. Both headers have to go; any *other* cookie the
 * middleware set is then re-applied through the normal API, which keeps the two
 * headers in step.
 */
function dropAutomaticLocaleCookie(response: NextResponse): NextResponse {
  const cookies = response.cookies.getAll();
  if (!cookies.some((cookie) => cookie.name === LOCALE_COOKIE.name)) {
    return response;
  }

  const headers = new Headers(response.headers);
  headers.delete("set-cookie");
  headers.delete("x-middleware-set-cookie");

  // No `request` in the init, so NextResponse leaves the x-middleware-* headers
  // copied above untouched — the rewrite target, the overridden request headers
  // and `x-next-intl-locale` all survive, and so does a redirect's status.
  const clean = new NextResponse(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
  for (const cookie of cookies) {
    if (cookie.name !== LOCALE_COOKIE.name) clean.cookies.set(cookie);
  }
  return clean;
}

// Holding-page toggle. When "true", every public route is rewritten to the
// on-brand coming-soon page unless the visitor carries a valid team-access
// cookie. /studio, /api and static assets are already excluded by
// `config.matcher` below, so the CMS and forms stay reachable either way.
const COMING_SOON = process.env.NEXT_PUBLIC_COMING_SOON === "true";

// First path segment (after the optional locale) of the routes that must stay
// reachable while the gate is on: the holding page itself; the login page —
// gating the login would lock out the only way through the gate; and the three
// legal documents, which have to be readable by anyone who asks, hold or no
// hold (the holding page's own contact links collect personal data, so the
// privacy policy behind them cannot be a dead end).
//
// This is the right place for it rather than `config.matcher` below: the
// matcher governs next-intl's locale routing too, so excluding these paths
// there would also stop /privacy redirecting to /es/privacy. Matched after the
// locale is stripped, so one entry covers both languages.
//
// They stay out of the search index while the hold is on — see legalMetadata()
// in src/lib/page-metadata.ts, which is what applies `noindex` to them. Until
// now that was free, because every route rendered the holding page.
const UNGATED = new Set([
  "acceso",
  "coming-soon",
  "legal",
  "privacy",
  "cookies",
]);

function segmentsAfterLocale(pathname: string): string[] {
  const segments = pathname.split("/").filter(Boolean);
  const isLocale = routing.locales.includes(
    segments[0] as (typeof routing.locales)[number],
  );
  return isLocale ? segments.slice(1) : segments;
}

function localeOf(pathname: string): string {
  const segment = pathname.split("/")[1];
  return routing.locales.includes(segment as (typeof routing.locales)[number])
    ? segment
    : routing.defaultLocale;
}

export default async function proxy(request: NextRequest) {
  if (COMING_SOON) {
    const { pathname } = request.nextUrl;
    const [first] = segmentsAfterLocale(pathname);

    if (!UNGATED.has(first ?? "")) {
      const token = request.cookies.get(ACCESS_COOKIE)?.value;

      // Any failure — no cookie, tampered cookie, expired token, or a rotated
      // PREVIEW_SECRET that no longer verifies old ones — falls through to the
      // holding page. Rewrite, not redirect, so the URL stays put.
      if (!(await verifyAccessToken(token))) {
        const url = request.nextUrl.clone();
        url.pathname = `/${localeOf(pathname)}/coming-soon`;
        return NextResponse.rewrite(url);
      }
    }
  }

  // Valid cookie, ungated route, or gate off: normal locale routing.
  return dropAutomaticLocaleCookie(intlMiddleware(request));
}

// Exclude API, Next internals, root metadata routes (apple-icon, icon,
// opengraph-image, sitemap, robots, manifest), the embedded Studio and any
// file with an extension so they are not redirected through the locale prefix
// (and stay reachable while the holding page is on).
export const config = {
  matcher: [
    "/((?!api|_next|_vercel|apple-icon|icon|opengraph-image|sitemap|robots|manifest|studio|.*\\..*).*)",
  ],
};
