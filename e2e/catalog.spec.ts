import { expect, test } from "@playwright/test";

import {
  catalogPlaceId,
  expectFoundCount,
  foundCount,
  waitForPlacesResponse,
} from "./helpers";

test.describe("catalog", () => {
  test("a guest sees the map, filters by category, and searches", async ({
    page,
  }) => {
    const firstLoad = waitForPlacesResponse(page, () => true);
    await page.goto("/");
    await firstLoad;

    await expect(
      page.getByRole("heading", { name: "Следы твоих выходных" }),
    ).toBeVisible();

    const total = await foundCount(page);
    expect(total).toBeGreaterThanOrEqual(25);

    const museumResponse = waitForPlacesResponse(
      page,
      (url) => url.searchParams.get("category") === "museum",
    );
    await page.getByRole("button", { name: "Музеи", exact: true }).click();
    const museums = (await (await museumResponse).json()) as {
      places: { category: string }[];
    };

    expect(museums.places.length).toBeGreaterThan(0);
    expect(museums.places.every((place) => place.category === "museum")).toBe(
      true,
    );
    await expectFoundCount(page, museums.places.length);

    const searchResponse = waitForPlacesResponse(
      page,
      (url) => url.searchParams.get("q") === "Пушкин",
    );
    await page.getByLabel("Поиск").fill("Пушкин");
    const search = (await (await searchResponse).json()) as {
      places: { name: string; nameRu: string | null }[];
    };

    expect(
      search.places.some((place) =>
        (place.nameRu ?? place.name).includes("Дом-музей"),
      ),
    ).toBe(true);
    await expect(
      page.getByRole("button", { name: "Дом-музей А. С. Пушкина" }),
    ).toBeVisible();

    await expect(page.getByText("Статус", { exact: true })).toHaveCount(0);
  });

  test("a catalog card shows the description, source, and login prompt", async ({
    page,
  }) => {
    await page.goto("/");
    await foundCount(page);

    const placeId = await catalogPlaceId(page, "Дом-музей А. С. Пушкина");
    const response = await page.goto(`/places/${placeId}`);

    expect(response?.status()).toBe(200);
    await expect(
      page.getByRole("heading", { name: "Дом-музей А. С. Пушкина" }),
    ).toBeVisible();
    await expect(page.getByText("О месте")).toBeVisible();
    await expect(page.getByText("Источник данных")).toBeVisible();
    await expect(page.getByText("Войдите, чтобы отметить место.")).toBeVisible();
  });
});
