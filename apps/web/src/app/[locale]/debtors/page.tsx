import { getTranslations, setRequestLocale } from "next-intl/server";

import { PlaceholderPage } from "../../../components/shell/placeholder-page";
import type { Locale } from "../../../i18n/config";

export default async function DebtorsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("pages.debtors");

  return (
    <PlaceholderPage
      title={t("title")}
      description={t("description")}
      emptyState={t("emptyState")}
    />
  );
}
