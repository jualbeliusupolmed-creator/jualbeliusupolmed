import { expect, test } from "@playwright/test";

test.describe("Marketplace Listing Flow", () => {
  test("marketplace browse and jual page load cleanly", async ({ page }) => {
    await page.goto("/jual-beli");
    await expect(page).toHaveURL(/\/jual-beli/);
    await expect(page.locator("main")).toBeVisible();

    await page.goto("/jual");
    await expect(page).toHaveURL(/\/jual/);
    await expect(page.locator("body")).not.toContainText("Application error");
  });
});
