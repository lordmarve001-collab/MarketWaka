// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const css = readFileSync(new URL("./tokens.css", import.meta.url), "utf8");

function tokenValues(name: string): string[] {
  const pattern = new RegExp(`--${name}:\\s*([^;]+);`, "g");
  return [...css.matchAll(pattern)]
    .map((match) => match[1])
    .filter((value): value is string => value !== undefined)
    .map((value) => value.trim());
}

function themeValue(name: string, theme: "light" | "dark"): string {
  const values = tokenValues(name);
  // Occurrence order in tokens.css: :root, [data-theme="light"],
  // [data-theme="dark"], then the prefers-color-scheme dark block.
  const value = theme === "light" ? values.at(0) : values.at(2);
  if (value === undefined) {
    throw new Error(`missing token --${name}`);
  }
  return value;
}

function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((index) => {
    const part = hex.slice(index, index + 2);
    const value = Number.parseInt(part, 16) / 255;
    return value <= 0.04045 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  const [red = 0, green = 0, blue = 0] = channels;
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);
  return (lighter + 0.05) / (darker + 0.05);
}

describe("design tokens", () => {
  it("defines the brand palette, radius and spacing scale", () => {
    expect(themeValue("mw-primary", "light")).toBe("#0f7b5f");
    expect(themeValue("mw-accent", "light")).toBe("#e8a317");
    expect(themeValue("mw-danger", "light")).toBe("#d64545");
    expect(themeValue("mw-surface", "light")).toBe("#faf8f4");
    expect(themeValue("mw-surface", "dark")).toBe("#101412");
    expect(themeValue("mw-radius", "light")).toBe("12px");
    expect(themeValue("mw-spacing", "light")).toBe("4px");
  });

  it("follows data-theme with system preference as the default", () => {
    expect(css).toContain('[data-theme="dark"]');
    expect(css).toContain('[data-theme="light"]');
    expect(css).toContain("@media (prefers-color-scheme: dark)");
    expect(css).toContain(':root:not([data-theme="light"])');
    expect(css).toContain("@theme inline");
    expect(css).toContain("font-variant-numeric: tabular-nums");
  });

  it.each(["light", "dark"] as const)(
    "meets WCAG AA for primary button and body text in the %s theme",
    (theme) => {
      const primaryRatio = contrastRatio(
        themeValue("mw-primary-foreground", theme),
        themeValue("mw-primary", theme),
      );
      const surfaceRatio = contrastRatio(
        themeValue("mw-foreground", theme),
        themeValue("mw-surface", theme),
      );
      const backgroundRatio = contrastRatio(
        themeValue("mw-foreground", theme),
        themeValue("mw-background", theme),
      );

      expect(primaryRatio).toBeGreaterThanOrEqual(4.5);
      expect(surfaceRatio).toBeGreaterThanOrEqual(4.5);
      expect(backgroundRatio).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(["light", "dark"] as const)(
    "meets WCAG AA for accent and danger badge text in the %s theme",
    (theme) => {
      expect(
        contrastRatio(themeValue("mw-accent-foreground", theme), themeValue("mw-accent", theme)),
      ).toBeGreaterThanOrEqual(4.5);
      expect(
        contrastRatio(themeValue("mw-danger-foreground", theme), themeValue("mw-danger", theme)),
      ).toBeGreaterThanOrEqual(4.5);
    },
  );
});
