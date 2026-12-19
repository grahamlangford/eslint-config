import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test.skip("logs in", async ({ page }) => {
  await expect(page.getByTitle("Log in")).toBeVisible();
});
