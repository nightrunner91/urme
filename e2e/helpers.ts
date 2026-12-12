import { expect, type Page } from "@playwright/test";

let sequence = 0;

function uniqueSuffix() {
  sequence += 1;
  return `${Date.now().toString(36)}${sequence}`;
}

export function uniqueEmail() {
  return `e2e-${uniqueSuffix()}@example.com`;
}

export function uniqueHandle() {
  return `e2e-${uniqueSuffix()}`;
}

export type Viewer = {
  name: string;
  handle: string;
  email: string;
  password: string;
};

export function newViewer(): Viewer {
  const suffix = uniqueSuffix();

  return {
    name: `Тест ${suffix}`,
    handle: `e2e-${suffix}`,
    email: `e2e-${suffix}@example.com`,
    password: "e2e-password-2026",
  };
}

export async function register(page: Page, viewer: Viewer) {
  await page.goto("/register");
  await page.getByLabel("Имя").fill(viewer.name);
  await page.getByLabel("Ник").fill(viewer.handle);
  await page.getByLabel("Email").fill(viewer.email);
  await page.getByLabel("Пароль").fill(viewer.password);
  await page.getByRole("button", { name: "Создать аккаунт" }).click();
  await page.waitForURL("**/profile");
  await expect(page.getByRole("heading", { name: viewer.name })).toBeVisible();
}

export async function foundCount(page: Page): Promise<number> {
  const counter = page.getByText(/Найдено: \d+/);
  await expect(counter).toBeVisible({ timeout: 15_000 });

  const text = await counter.textContent();
  return Number(text?.match(/\d+/)?.[0] ?? 0);
}

export async function expectFoundCount(page: Page, expected: number) {
  await expect(page.getByText(`Найдено: ${expected}`, { exact: true })).toBeVisible({
    timeout: 15_000,
  });
}

export async function waitForPlacesResponse(
  page: Page,
  predicate: (url: URL) => boolean,
) {
  return page.waitForResponse((response) => {
    if (!response.url().includes("/api/places")) return false;
    if (response.request().method() !== "GET" || !response.ok()) return false;

    return predicate(new URL(response.url()));
  });
}

export async function catalogPlaceId(page: Page, query: string) {
  const response = await page.request.get(
    `/api/places?q=${encodeURIComponent(query)}`,
  );
  expect(response.ok()).toBeTruthy();

  const body = (await response.json()) as {
    places: { id: string; name: string; nameRu: string | null }[];
  };

  expect(body.places.length).toBeGreaterThan(0);

  return body.places[0].id;
}
