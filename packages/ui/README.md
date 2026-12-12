# @marketwaka/ui

Shared design tokens and base components for MarketWaka.

## Usage

Import the compiled tokens once in the web app's global stylesheet, after
Tailwind's own entry import:

```css
@import "tailwindcss";
@import "@marketwaka/ui/tokens.css";
```

Dark mode follows the `data-theme` attribute on the root element
(`data-theme="light"` or `data-theme="dark"`). When the attribute is absent,
the operating system's `prefers-color-scheme` setting is the default.

Numeric text (amounts, totals, quantities) should use tabular figures via
the `mw-tabular-nums` class or `data-numeric="true"` attribute.

## Tokens

- Primary: `#0F7B5F` (deep emerald)
- Accent: `#E8A317` (debts, pending)
- Danger: `#D64545`
- Surface (light): `#FAF8F4` warm off-white; (dark): `#101412`
- Base radius: `12px`; spacing scale base: `4px`

## Contrast (WCAG AA, normal text requires ≥ 4.5:1)

| Pair                                         | Light | Dark  |
| -------------------------------------------- | ----- | ----- |
| Primary-foreground on primary (buttons)      | 5.23  | 5.23  |
| Body foreground on surface                   | 15.76 | 16.18 |
| Body foreground on background                | 15.76 | 16.18 |
| Accent-foreground on accent (badges)         | 7.71  | 7.71  |
| Danger-foreground on danger (buttons/badges) | 4.80  | 4.80  |

Ratios are locked in by `src/tokens.test.ts`, which parses `src/tokens.css`
and fails if any required pair drops below 4.5:1.
