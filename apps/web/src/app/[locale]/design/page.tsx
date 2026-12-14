import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Skeleton } from "@marketwaka/ui";
import { notFound } from "next/navigation";
import { getTranslations, setRequestLocale } from "next-intl/server";
import type { ReactNode } from "react";

import type { Locale } from "../../../i18n/config";

export const dynamic = "force-dynamic";

const TOKEN_SWATCHES = [
  { name: "Primary", hex: "#0F7B5F", className: "bg-primary text-primary-foreground" },
  { name: "Accent", hex: "#E8A317", className: "bg-accent text-accent-foreground" },
  { name: "Danger", hex: "#D64545", className: "bg-danger text-danger-foreground" },
  {
    name: "Surface",
    hex: "var(--mw-surface)",
    className: "border border-border bg-surface text-surface-foreground",
  },
  { name: "Muted", hex: "var(--mw-muted)", className: "bg-muted text-muted-foreground" },
] as const;

const TYPE_SCALE = [
  { label: "text-xs", className: "text-xs" },
  { label: "text-sm", className: "text-sm" },
  { label: "text-base", className: "text-base" },
  { label: "text-lg", className: "text-lg" },
  { label: "text-xl", className: "text-xl" },
  { label: "text-2xl", className: "text-2xl" },
  { label: "text-4xl", className: "text-4xl" },
] as const;

function ThemeShowcase({
  theme,
  label,
  tokenLabel,
  typeLabel,
  componentLabel,
}: {
  theme: "light" | "dark";
  label: string;
  tokenLabel: string;
  typeLabel: string;
  componentLabel: string;
}) {
  return (
    <section
      data-theme={theme}
      className="flex flex-col gap-6 rounded-base border border-border p-4"
      style={{
        backgroundColor: "var(--mw-surface)",
        color: "var(--mw-surface-foreground)",
      }}
    >
      <h2 className="text-xl font-bold">{label}</h2>

      <div className="flex flex-col gap-3">
        <h3 className="font-semibold">{tokenLabel}</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TOKEN_SWATCHES.map((swatch) => (
            <div
              key={swatch.name}
              className={`flex h-20 flex-col justify-end rounded-base p-3 ${swatch.className}`}
            >
              <span className="font-semibold">{swatch.name}</span>
              <span className="text-xs">{swatch.hex}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="font-semibold">{typeLabel}</h3>
        <div className="flex flex-col gap-1">
          {TYPE_SCALE.map((step) => (
            <p key={step.label} className={step.className}>
              MarketWaka — {step.label}
            </p>
          ))}
          <p data-numeric="true" className="text-base">
            ₦12,500 · 1,250 items · 98.6%
          </p>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h3 className="font-semibold">{componentLabel}</h3>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="primary">Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Danger</Button>
          <Button variant="primary" disabled>
            Disabled
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">Primary</Badge>
          <Badge variant="secondary">Secondary</Badge>
          <Badge variant="accent">Pending</Badge>
          <Badge variant="danger">Overdue</Badge>
          <Badge variant="outline">Outline</Badge>
        </div>
        <Card>
          <CardHeader>
            <CardTitle>Example card</CardTitle>
          </CardHeader>
          <CardContent>
            <p>Cards, buttons, badges and skeletons in both themes.</p>
          </CardContent>
        </Card>
        <Skeleton className="h-10 w-full" />
      </div>
    </section>
  );
}

export default async function DesignPage({ params }: { params: Promise<{ locale: string }> }) {
  if (process.env.APP_ENV !== "local" && process.env.APP_ENV !== "staging") {
    notFound();
  }

  const { locale } = (await params) as { locale: Locale };
  setRequestLocale(locale);
  const t = await getTranslations("design");

  const showcase = (theme: "light" | "dark", label: string): ReactNode => (
    <ThemeShowcase
      theme={theme}
      label={label}
      tokenLabel={t("tokens")}
      typeLabel={t("typeScale")}
      componentLabel={t("components")}
    />
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-3xl font-bold">{t("title")}</h1>
        <p className="text-muted-foreground">{t("description")}</p>
      </div>
      {showcase("light", t("lightTheme"))}
      {showcase("dark", t("darkTheme"))}
    </div>
  );
}
