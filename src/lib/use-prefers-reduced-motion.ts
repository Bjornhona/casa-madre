"use client";

import { useSyncExternalStore } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

const subscribe = (onChange: () => void): (() => void) => {
  const query = window.matchMedia(QUERY);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};

const getSnapshot = (): boolean => window.matchMedia(QUERY).matches;

/** The server has no media query, and neither does React's hydration pass. */
const getServerSnapshot = (): boolean => false;

/**
 * `prefers-reduced-motion`, safe to branch *markup* on.
 *
 * motion/react's `useReducedMotion()` reads the media query during the first
 * render, which is fine for choosing animation values but not for choosing what
 * to render: the server has no media query, so a visitor with Reduced Motion on
 * got server HTML and first-render output that disagreed, and React threw
 * "Hydration failed because the server rendered HTML didn't match the client"
 * on every page carrying the services marquee.
 *
 * `useSyncExternalStore` is the fix rather than a `useEffect` + `useState`
 * dance: its separate server snapshot is exactly the "render what the server
 * rendered, then correct" behaviour hydration needs, and it keeps listening —
 * which motion's hook explicitly does not — so turning Reduced Motion on
 * mid-session is applied straight away.
 *
 * Use this when the preference changes the DOM. For animation values alone,
 * motion's own hook is still the right tool.
 */
export function usePrefersReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
