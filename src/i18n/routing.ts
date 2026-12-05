import { defineRouting } from "next-intl/routing";
import { LOCALE_COOKIE } from "./locale-cookie";

export const routing = defineRouting({
  locales: ["en", "es"],
  defaultLocale: "es",
  // localeDetection: false
  // Reading it is what makes detection remember the visitor's choice; the
  // automatic *write* is suppressed in src/proxy.ts.
  localeCookie: LOCALE_COOKIE,
});
