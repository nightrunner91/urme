import { expect, test } from "@playwright/test";

test.describe("access control", () => {
  test("guards the cabinet and the session API", async ({ page }) => {
    const profile = await page.request.get("/profile", {
      maxRedirects: 0,
    });

    expect([302, 307]).toContain(profile.status());
    expect(profile.headers()["location"]).toContain("/login");

    const stats = await page.request.get("/api/me/stats");
    expect(stats.status()).toBe(401);

    const upload = await page.request.post("/api/uploads", {
      data: { contentType: "image/jpeg" },
    });
    expect(upload.status()).toBe(401);
  });

  test("serves the public catalog API with validation", async ({ page }) => {
    const response = await page.request.get("/api/places");
    expect(response.status()).toBe(200);
    expect(response.headers()["cache-control"]).toBe("no-store");

    const body = (await response.json()) as {
      places: unknown[];
      count: number;
    };

    expect(body.count).toBeGreaterThanOrEqual(25);
    expect(body.places).toHaveLength(body.count);

    const invalid = await page.request.get("/api/places?bbox=1,2,3");
    expect(invalid.status()).toBe(400);
  });

  test("renders a 404 page for unknown routes", async ({ page }) => {
    const response = await page.goto("/definitely-not-a-page");

    expect(response?.status()).toBe(404);
    await expect(
      page.getByRole("heading", { name: "Страница не найдена" }),
    ).toBeVisible();
  });
});
