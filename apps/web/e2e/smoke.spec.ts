import { expect, test } from "@playwright/test";

test("navigation works and locale switching changes visible text", async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") {
      consoleErrors.push(message.text());
    }
  });
  page.on("pageerror", (error) => {
    consoleErrors.push(error.message);
  });

  await page.goto("/");
  await expect(page).toHaveURL(/\/en\/today$/);
  await expect(page.getByRole("heading", { name: "Today" })).toBeVisible();

  await page.getByRole("link", { name: "Ledger" }).click();
  await expect(page).toHaveURL(/\/en\/ledger$/);
  await expect(page.getByRole("heading", { name: "Ledger" })).toBeVisible();

  await page.getByLabel("Language").selectOption("pcm");
  await expect(page).toHaveURL(/\/pcm\/ledger$/);
  await expect(page.getByRole("heading", { name: "Leda" })).toBeVisible();

  await page.getByRole("link", { name: "Stock" }).click();
  await expect(page).toHaveURL(/\/pcm\/stock$/);
  await expect(page.getByRole("heading", { name: "Stock" })).toBeVisible();

  const health = await page.request.get("/api/health");
  expect(health.ok()).toBe(true);
  const healthBody = (await health.json()) as { status?: unknown };
  expect(healthBody.status).toBe("ok");

  expect(consoleErrors).toEqual([]);
});
