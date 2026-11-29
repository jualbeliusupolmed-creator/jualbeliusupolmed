import { expect, test } from "@playwright/test";

test.describe("Admin Moderation Security Gate", () => {
  test("blocks unauthenticated admin API access and renders login gate", async ({ page }) => {
    const res = await page.request.post("/api/admin/action", {
      data: { action: "approve", id: "00000000-0000-0000-0000-000000000000" },
    });
    expect([401, 403]).toContain(res.status());

    await page.goto("/admin");
    await expect(page.locator("body")).not.toContainText("Application error");
  });
});
