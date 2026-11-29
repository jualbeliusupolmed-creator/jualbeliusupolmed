import { expect, test } from "@playwright/test";

test.describe("LINUSKU Bus Tracker Flow", () => {
  test("loads map, stops, and health endpoint", async ({ page, context }) => {
    await context.grantPermissions(["notifications"]);
    await page.goto("/linusku");
    await expect(page).toHaveURL(/\/linusku/);
    await expect(page.locator(".leaflet-container")).toBeVisible({ timeout: 15_000 });

    const healthRes = await page.request.get("/linusku/api/health");
    expect(healthRes.status()).toBe(200);
  });
});
