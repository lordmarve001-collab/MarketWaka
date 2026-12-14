import { setRequestLocale } from "next-intl/server";

import type { Locale } from "../../i18n/config";
import { defaultLocale, isLocale } from "../../i18n/config";
import { redirect } from "../../i18n/navigation";

export default async function LocalePage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: requested } = await params;
  const locale: Locale = isLocale(requested) ? requested : defaultLocale;
  setRequestLocale(locale);
  redirect({ href: "/today", locale });
}
