import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import { Button } from "./button.js";

describe("Button", () => {
  it("renders a native button with the primary default variant", () => {
    render(<Button>Save changes</Button>);

    const button = screen.getByRole("button", { name: "Save changes" });
    expect(button.tagName).toBe("BUTTON");
    expect(button).toHaveAttribute("type", "button");
    expect(button.className).toContain("bg-primary");
    expect(button.className).toContain("text-primary-foreground");
    expect(button.className).toContain("min-h-12");
  });

  it.each([
    ["primary", "bg-primary"],
    ["secondary", "bg-surface-raised"],
    ["ghost", "hover:bg-muted"],
    ["danger", "bg-danger"],
  ] as const)("applies the %s variant", (variant, className) => {
    render(<Button variant={variant}>{variant}</Button>);

    expect(screen.getByRole("button", { name: variant }).className).toContain(className);
  });

  it.each(["sm", "default", "lg", "icon"] as const)(
    "applies the %s size with a 48px minimum touch target",
    (size) => {
      render(<Button size={size}>Size {size}</Button>);

      const button = screen.getByRole("button", { name: `Size ${size}` });
      expect(button.className).toContain("min-h-12");
      expect(button.className).toContain("min-w-12");
    },
  );

  it("is focusable and fires on Enter and Space", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Activate</Button>);

    const button = screen.getByRole("button", { name: "Activate" });
    button.focus();
    expect(button).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(onClick).toHaveBeenCalledTimes(1);

    button.focus();
    await user.keyboard(" ");
    expect(onClick).toHaveBeenCalledTimes(2);
  });

  it("renders a disabled native button that does not fire clicks", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <Button disabled onClick={onClick}>
        Disabled
      </Button>,
    );

    const button = screen.getByRole("button", { name: "Disabled" });
    expect(button).toBeDisabled();
    await user.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("renders its child as the button with asChild", () => {
    render(
      <Button asChild>
        <a href="/records">View records</a>
      </Button>,
    );

    const link = screen.getByRole("link", { name: "View records" });
    expect(link).toHaveAttribute("href", "/records");
    expect(link.className).toContain("bg-primary");
    expect(link.className).toContain("min-h-12");
  });
});
