import { render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import type { Locale } from "../../i18n/config";
import enMessages from "../../messages/en.json";
import pcmMessages from "../../messages/pcm.json";

import { AppShell } from "./app-shell";

const { replaceMock } = vi.hoisted(() => ({
  replaceMock: vi.fn<(pathname: string, options?: { locale: string }) => void>(),
}));

vi.mock("../../i18n/navigation", () => ({
  Link: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: React.ReactNode;
    [key: string]: unknown;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
  usePathname: () => "/today",
  useRouter: () => ({ replace: replaceMock }),
}));

function renderShell(locale: Locale) {
  const messages = locale === "pcm" ? pcmMessages : enMessages;
  return render(
    <NextIntlClientProvider locale={locale} messages={messages}>
      <AppShell locale={locale}>
        <p>Page body</p>
      </AppShell>
    </NextIntlClientProvider>,
  );
}

const DESTINATION_LABELS: Record<Locale, string[]> = {
  en: ["Today", "Ledger", "Stock", "Debtors", "Reports", "Settings"],
  pcm: ["Dis Day", "Leda", "Stock", "People Wey Owe", "Ripots", "Settin"],
};

describe("AppShell", () => {
  it("renders all six destinations in English", () => {
    renderShell("en");

    for (const label of DESTINATION_LABELS.en) {
      expect(screen.getAllByRole("link", { name: label }).length).toBeGreaterThan(0);
    }
    expect(screen.getByText("My Business")).toBeInTheDocument();
  });

  it("shows Pidgin destination labels when the pcm locale is selected", () => {
    renderShell("pcm");

    for (const label of DESTINATION_LABELS.pcm) {
      expect(screen.getAllByRole("link", { name: label }).length).toBeGreaterThan(0);
    }
    expect(screen.getByText("My Biznes")).toBeInTheDocument();
  });

  it("marks the current destination for both navigation layouts", () => {
    renderShell("en");

    const todayLinks = screen.getAllByRole("link", { name: "Today" });
    expect(todayLinks).toHaveLength(2);
    for (const link of todayLinks) {
      expect(link).toHaveAttribute("aria-current", "page");
      expect(link).toHaveAttribute("href", "/today");
    }
  });
});
