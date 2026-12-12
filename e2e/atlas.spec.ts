import { expect, test } from "@playwright/test";

import {
  catalogPlaceId,
  newViewer,
  register,
  uniqueHandle,
} from "./helpers";

test.describe("personal atlas", () => {
  test("records a want and a visit, then shares the profile", async ({
    page,
    browser,
  }) => {
    const viewer = newViewer();
    await register(page, viewer);

    await expect(page.getByText("Профиль закрыт: отметки видите только вы.").first()).toBeVisible();

    const closed = await page.request.get(`/u/${viewer.handle}`);
    expect(closed.status()).toBe(404);

    const placeId = await catalogPlaceId(page, "Дом-музей А. С. Пушкина");
    await page.goto(`/places/${placeId}`);

    await page.getByRole("button", { name: "Хочу", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Убрать из «хочу»" }),
    ).toBeVisible();

    const note = `Тестовый визит ${viewer.handle}`;
    await page.getByLabel("Впечатление").fill(note);
    await page.getByRole("button", { name: "Сохранить визит" }).click();

    await expect(page.getByText("Визит сохранён.")).toBeVisible();
    await expect(
      page.getByRole("paragraph").filter({ hasText: note }).first(),
    ).toBeVisible();
    await expect(page.getByText("Был", { exact: true }).last()).toBeVisible();

    await page.goto("/profile");
    await expect(
      page.getByRole("button", { name: "Дом-музей А. С. Пушкина" }),
    ).toBeVisible();

    const visitedCard = page
      .getByText("Мест пройдено", { exact: true })
      .locator("..");
    await expect(visitedCard.getByText("1", { exact: true })).toBeVisible();

    await page.getByRole("button", { name: "Открыть профиль" }).click();
    await expect(page.getByText("Профиль открыт: ссылку можно отправлять друзьям.").first()).toBeVisible();

    const context = await browser.newContext();
    const publicPage = await context.newPage();
    const response = await publicPage.goto(`/u/${viewer.handle}`);

    expect(response?.status()).toBe(200);
    await expect(
      publicPage.getByRole("heading", { name: viewer.name }),
    ).toBeVisible();
    await expect(publicPage.getByText(note)).toBeVisible();
    await expect(publicPage.getByText(viewer.email)).toHaveCount(0);

    const html = await publicPage.content();
    expect(html).not.toContain(viewer.email);

    await context.close();
  });

  test("a personal place is visible to the author only", async ({
    page,
    browser,
  }) => {
    const viewer = newViewer();
    await register(page, viewer);

    await page.getByText("Добавить своё место", { exact: true }).click();

    const name = `Дворик ${uniqueHandle()}`;
    await page.getByLabel("Название").fill(name);
    await page.getByLabel("Категория").selectOption("other");
    await page.getByLabel("Адрес").fill("ул. Тестовая, 1");
    await page.getByLabel("Описание").fill("Место для проверки личных мест.");
    await page.getByRole("button", { name: "Сохранить место" }).click();

    await page.waitForURL("**/places/**");
    const placeUrl = new URL(page.url());
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByText("Своё место").first()).toBeVisible();

    const guestContext = await browser.newContext();
    const guestPage = await guestContext.newPage();
    const guestResponse = await guestPage.goto(placeUrl.pathname);

    expect(guestResponse?.status()).toBe(404);
    await expect(guestPage.getByText("Страница не найдена")).toBeVisible();
    await guestContext.close();

    await page.goto("/profile");
    await page.getByRole("button", { name: "Открыть профиль" }).click();
    await expect(page.getByText("Профиль открыт: ссылку можно отправлять друзьям.").first()).toBeVisible();

    const publicContext = await browser.newContext();
    const publicPage = await publicContext.newPage();
    await publicPage.goto(`/u/${viewer.handle}`);

    await expect(publicPage.getByText(name)).toBeVisible();
    await expect(publicPage.getByRole("link", { name })).toHaveCount(0);

    await publicContext.close();
  });
});
