import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Skeleton } from "./skeleton.js";

describe("Skeleton", () => {
  it("renders a decorative pulsing placeholder", () => {
    const { container } = render(<Skeleton className="h-4 w-24" />);

    const skeleton = container.querySelector('[data-slot="skeleton"]');
    expect(skeleton).not.toBeNull();
    expect(skeleton).toHaveAttribute("aria-hidden", "true");
    expect(skeleton?.className).toContain("animate-pulse");
    expect(skeleton?.className).toContain("bg-muted");
    expect(skeleton?.className).toContain("h-4");
  });
});
