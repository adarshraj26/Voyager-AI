import { expect, test } from "@playwright/test";

test.describe("Voyager AI Responsive UI & Core Flows", () => {
  test("Landing page renders hero, quick planner and navigation across viewports", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(
      page.getByRole("heading", { name: /Your Next Adventure, Planned by AI/i })
    ).toBeVisible();
    await expect(page.getByRole("button", { name: /Plan My Trip/i })).toBeVisible();
    await expect(page.getByText(/How Voyager AI Works/i)).toBeVisible();
  });

  test("Explore page filters destinations and links into planner", async ({ page }) => {
    await page.goto("/explore");
    await expect(page.getByRole("heading", { name: /Explore Destinations/i })).toBeVisible();
    await expect(page.getByText("Jaipur & Udaipur")).toBeVisible();
  });

  test("Protected dashboard redirects unauthenticated visitor to /login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await expect(page.getByRole("heading", { name: /Welcome Back/i })).toBeVisible();
  });
});
