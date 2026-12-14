import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it } from "vitest";

import { ThemeToggle } from "./theme-toggle";

describe("ThemeToggle", () => {
  afterEach(() => {
    delete document.documentElement.dataset.theme;
  });

  it("sets the data-theme attribute on the root element when toggled", async () => {
    const user = userEvent.setup();
    document.documentElement.dataset.theme = "light";
    render(<ThemeToggle label="Toggle theme" />);

    const button = screen.getByRole("button", { name: "Toggle theme" });
    await user.click(button);
    expect(document.documentElement.dataset.theme).toBe("dark");

    await user.click(button);
    expect(document.documentElement.dataset.theme).toBe("light");
  });
});
