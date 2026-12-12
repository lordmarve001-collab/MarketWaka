import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "./card.js";

describe("Card", () => {
  it("renders header, title, description, content and footer", () => {
    const { container } = render(
      <Card>
        <CardHeader>
          <CardTitle>Today’s sales</CardTitle>
          <CardDescription>Updated just now</CardDescription>
        </CardHeader>
        <CardContent>
          <p data-numeric="true">₦12,500</p>
        </CardContent>
        <CardFooter>View all</CardFooter>
      </Card>,
    );

    expect(screen.getByText("Today’s sales")).toBeInTheDocument();
    expect(screen.getByText("Updated just now")).toBeInTheDocument();
    expect(screen.getByText("₦12,500")).toBeInTheDocument();
    expect(screen.getByText("View all")).toBeInTheDocument();

    const card = container.querySelector('[data-slot="card"]');
    expect(card?.className).toContain("rounded-base");
    expect(card?.className).toContain("border-border");
    expect(card?.className).toContain("bg-card");
    expect(card?.className).toContain("text-card-foreground");
  });
});
