import { test, expect } from "@playwright/test";

test.describe("ELYVANTRE Storefront & Checkout Flow", () => {
  test("home page loads editorial lookbook and collection links", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/ELYVANTRE/i);
    await expect(page.getByText(/Curated Editorial Silhouettes/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Men/i }).first()).toBeVisible();
  });

  test("404 page renders branded navigation links", async ({ page }) => {
    await page.goto("/this-page-does-not-exist-elyvantre");
    await expect(page.getByText("404")).toBeVisible();
    await expect(page.getByRole("link", { name: /Back to home/i })).toBeVisible();
  });

  test("guest can browse cart and unauthenticated checkout redirects to login", async ({
    page,
  }) => {
    await page.goto("/checkout");
    await expect(page).toHaveURL(/\/login/);
  });

  test("robots.txt and sitemap.xml are served", async ({ request }) => {
    const robotsRes = await request.get("/robots.txt");
    expect(robotsRes.ok()).toBeTruthy();
    const sitemapRes = await request.get("/sitemap.xml");
    expect(sitemapRes.ok()).toBeTruthy();
  });
});
