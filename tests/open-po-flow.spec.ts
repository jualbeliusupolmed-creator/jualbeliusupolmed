import { expect, test } from "@playwright/test";

test.describe("Open PO & Menfess & Blog Smoke Flow", () => {
  test("open-po, menfess, and blog pages render without errors", async ({ page }) => {
    await page.goto("/open-po");
    await expect(page).toHaveURL(/\/open-po/);
    await expect(page.locator("main")).toBeVisible();

    await page.goto("/menfess");
    await expect(page).toHaveURL(/\/menfess/);
    await expect(page.getByRole("heading", { name: /Menfess Kampus/i })).toBeVisible();

    await page.goto("/blog");
    await expect(page).toHaveURL(/\/blog/);
    await expect(page.getByRole("heading", { name: /Berita/i })).toBeVisible();
  });
});
