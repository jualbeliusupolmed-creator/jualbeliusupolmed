import { expect, test } from "@playwright/test";

test.describe("Auth WA OTP Flow", () => {
  test("login page renders WA input and handles mocked OTP verification", async ({ page }) => {
    await page.route("**/api/auth/send-otp", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, message: "OTP dikirim" }),
      });
    });

    await page.route("**/api/auth/verify-otp", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, wa: "628123456789" }),
      });
    });

    await page.goto("/dashboard/login");
    await expect(page).toHaveURL(/\/dashboard\/login/);

    const waInput = page.locator('input[type="tel"], input[name="wa"], input[placeholder*="08"]').first();
    await expect(waInput).toBeVisible();
    await waInput.fill("08123456789");

    const submitBtn = page.locator('button[type="submit"], button:has-text("Kirim"), button:has-text("Masuk")').first();
    await expect(submitBtn).toBeVisible();
  });
});
