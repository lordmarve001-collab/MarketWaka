import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Badge } from "./badge.js";

describe("Badge", () => {
  it("renders with the default variant", () => {
    render(<Badge>New</Badge>);

    const badge = screen.getByText("New");
    expect(badge.className).toContain("bg-primary");
    expect(badge.className).toContain("text-primary-foreground");
  });

  it.each([
    ["primary", "bg-primary"],
    ["secondary", "bg-muted"],
    ["accent", "bg-accent"],
    ["danger", "bg-danger"],
    ["outline", "bg-transparent"],
  ] as const)("applies the %s variant", (variant, className) => {
    render(<Badge variant={variant}>{variant}</Badge>);

    expect(screen.getByText(variant).className).toContain(className);
  });
});
