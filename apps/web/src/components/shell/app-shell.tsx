"use client";

import { useTranslations } from "next-intl";
import type { ChangeEvent, ReactNode, SVGProps } from "react";

import type { Locale } from "../../i18n/config";
import { localeNames, locales } from "../../i18n/config";
import { Link, usePathname, useRouter } from "../../i18n/navigation";

import { ThemeToggle } from "./theme-toggle";

type DestinationKey = "today" | "ledger" | "stock" | "debtors" | "reports" | "settings";

interface Destination {
  key: DestinationKey;
  href: string;
  Icon: (props: SVGProps<SVGSVGElement>) => ReactNode;
}

function baseIconProps(props: SVGProps<SVGSVGElement>): SVGProps<SVGSVGElement> {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round",
    strokeLinejoin: "round",
    "aria-hidden": true,
    focusable: false,
    ...props,
  };
}

function TodayIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseIconProps(props)}>
      <path d="m3 11.5 9-7.5 9 7.5" />
      <path d="M5.5 9.5V20h13V9.5" />
    </svg>
  );
}

function LedgerIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseIconProps(props)}>
      <path d="M5 3h14v18H5z" />
      <path d="M9 3v18" />
    </svg>
  );
}

function StockIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseIconProps(props)}>
      <path d="m12 3 8 4v10l-8 4-8-4V7z" />
      <path d="m4 7 8 4 8-4" />
      <path d="M12 11v10" />
    </svg>
  );
}

function DebtorsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseIconProps(props)}>
      <circle cx="9" cy="8" r="3.5" />
      <path d="M3.5 20c1-3.2 3.4-4.5 5.5-4.5s4.5 1.3 5.5 4.5" />
      <path d="M16 5.2a3.5 3.5 0 0 1 0 6.1M17.5 15.9c1.8.7 3 2 3.5 4.1" />
    </svg>
  );
}

function ReportsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseIconProps(props)}>
      <path d="M4 4v16h16" />
      <path d="M8 16v-5M12 16V8M16 16v-8" />
    </svg>
  );
}

function SettingsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...baseIconProps(props)}>
      <path d="M4 7h16M4 17h16" />
      <circle cx="9" cy="7" r="2.2" />
      <circle cx="15" cy="17" r="2.2" />
    </svg>
  );
}

const DESTINATIONS: Destination[] = [
  { key: "today", href: "/today", Icon: TodayIcon },
  { key: "ledger", href: "/ledger", Icon: LedgerIcon },
  { key: "stock", href: "/stock", Icon: StockIcon },
  { key: "debtors", href: "/debtors", Icon: DebtorsIcon },
  { key: "reports", href: "/reports", Icon: ReportsIcon },
  { key: "settings", href: "/settings", Icon: SettingsIcon },
];

interface AppShellProps {
  locale: Locale;
  children: ReactNode;
}

export function AppShell({ locale, children }: AppShellProps) {
  const t = useTranslations("shell");
  const pathname = usePathname();
  const router = useRouter();

  const handleLanguageChange = (event: ChangeEvent<HTMLSelectElement>): void => {
    const nextLocale = event.target.value as Locale;
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <div className="min-h-dvh bg-surface text-surface-foreground">
      <header className="fixed inset-x-0 top-0 z-40 flex h-16 items-center justify-between border-b border-border bg-surface px-4">
        <p className="truncate font-semibold">{t("businessName")}</p>
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="language-select">
            {t("language")}
          </label>
          <select
            id="language-select"
            value={locale}
            onChange={handleLanguageChange}
            className="min-h-12 rounded-base border border-border bg-surface-raised px-3 text-surface-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            {locales.map((value) => (
              <option key={value} value={value}>
                {localeNames[value]}
              </option>
            ))}
          </select>
          <ThemeToggle label={t("themeToggle")} />
        </div>
      </header>

      <aside className="fixed bottom-0 left-0 top-16 z-30 hidden w-64 border-r border-border bg-surface lg:block">
        <nav aria-label={t("primaryNavigation")} className="p-3">
          <ul className="flex flex-col gap-1">
            {DESTINATIONS.map(({ key, href, Icon }) => {
              const active = pathname === href;
              return (
                <li key={key}>
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={`flex min-h-12 items-center gap-3 rounded-base px-3 font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active ? "bg-muted text-primary" : "text-surface-foreground"
                    }`}
                  >
                    <Icon className="size-5 shrink-0" />
                    {t(`nav.${key}`)}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      <main className="mx-auto w-full max-w-5xl px-4 pb-28 pt-20 lg:pl-72 lg:pr-8 lg:pt-24">
        {children}
      </main>

      <nav
        aria-label={t("primaryNavigation")}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface lg:hidden"
      >
        <ul className="grid grid-cols-6 pb-[env(safe-area-inset-bottom)]">
          {DESTINATIONS.map(({ key, href, Icon }) => {
            const active = pathname === href;
            return (
              <li key={key}>
                <Link
                  href={href}
                  aria-current={active ? "page" : undefined}
                  className={`flex min-h-12 flex-col items-center justify-center gap-1 px-0.5 py-2 text-[11px] leading-tight transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring ${
                    active ? "text-primary" : "text-surface-foreground"
                  }`}
                >
                  <Icon className="size-6 shrink-0" />
                  <span className="max-w-full truncate">{t(`nav.${key}`)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
