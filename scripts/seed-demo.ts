import { randomUUID } from "node:crypto";

import { and, eq, inArray } from "drizzle-orm";
import { hashPassword } from "better-auth/crypto";

import { db, sql } from "@/db";
import { account, places, user, visits, wants } from "@/db/schema";

/**
 * Seeds a public demo profile for README screenshots, Lighthouse runs and
 * manual QA. Never run it against production data: the password is public.
 */

const DEMO_EMAIL = process.env.DEMO_EMAIL ?? "demo@urme.md";
const DEMO_PASSWORD = process.env.DEMO_PASSWORD ?? "urme-demo-2026";
const DEMO_HANDLE = process.env.DEMO_HANDLE ?? "demo";
const DEMO_NAME = process.env.DEMO_NAME ?? "Demo";

const VISITS: { slug: string; visitedOn: string; note: string | null }[] = [
  {
    slug: "casa-muzeu-puskin",
    visitedOn: "2026-11-22",
    note: "Дом небольшой, но по залам понятно, как Пушкин жил в ссылке. Лучше приходить утром, пока нет групп.",
  },
  {
    slug: "parcul-stefan-cel-mare",
    visitedOn: "2026-11-29",
    note: "Прошёл парк насквозь от Арки до фонтана. Осенью здесь тихо даже в выходные.",
  },
  {
    slug: "muzeul-national-de-istorie",
    visitedOn: "2026-12-06",
    note: "Отдельный зал про Бессарабию стоит времени. Фотографировать внутри нельзя.",
  },
  {
    slug: "turnul-de-apa",
    visitedOn: "2026-12-07",
    note: "Смотровая площадка закрыта, но сам зал с выставкой современного искусства неожиданно хорош.",
  },
];

const WANTS = [
  "gradina-botanica",
  "sala-cu-orga",
  "teatrul-de-opera-si-balet",
];

const OWN_PLACE = {
  name: "Дворик на Пушкина",
  category: "other" as const,
  lat: 47.0219,
  lng: 28.8296,
  address: "ул. Пушкина, 20",
  description:
    "Тихий двор с виноградом над аркой. Хорошее место, чтобы выпить кофе в стороне от центральной улицы.",
};

function assertSafeEnvironment() {
  if (process.env.RAILWAY_ENVIRONMENT && process.env.ALLOW_DEMO_SEED !== "true") {
    throw new Error(
      "Refusing to seed demo data on Railway. Set ALLOW_DEMO_SEED=true only for a disposable environment.",
    );
  }
}

async function upsertDemoUser(): Promise<string> {
  const [existing] = await db
    .select({ id: user.id })
    .from(user)
    .where(eq(user.email, DEMO_EMAIL))
    .limit(1);

  if (existing) {
    await db
      .update(user)
      .set({
        name: DEMO_NAME,
        handle: DEMO_HANDLE,
        isPublic: true,
        emailVerified: true,
      })
      .where(eq(user.id, existing.id));

    return existing.id;
  }

  const userId = randomUUID();

  await db.insert(user).values({
    id: userId,
    name: DEMO_NAME,
    email: DEMO_EMAIL,
    emailVerified: true,
    handle: DEMO_HANDLE,
    isPublic: true,
    locale: "ru",
  });

  return userId;
}

async function upsertPassword(userId: string) {
  const password = await hashPassword(DEMO_PASSWORD);
  const [existing] = await db
    .select({ id: account.id })
    .from(account)
    .where(
      and(eq(account.userId, userId), eq(account.providerId, "credential")),
    )
    .limit(1);

  if (existing) {
    await db
      .update(account)
      .set({ password })
      .where(eq(account.id, existing.id));
    return;
  }

  await db.insert(account).values({
    id: randomUUID(),
    accountId: userId,
    providerId: "credential",
    userId,
    password,
  });
}

async function main() {
  assertSafeEnvironment();

  const userId = await upsertDemoUser();
  await upsertPassword(userId);

  // Rebuild the demo log from scratch so repeated runs stay deterministic.
  await db.delete(visits).where(eq(visits.userId, userId));
  await db.delete(wants).where(eq(wants.userId, userId));
  await db.delete(places).where(eq(places.ownerId, userId));

  const slugs = [...VISITS.map((visit) => visit.slug), ...WANTS];
  const catalogRows = await db
    .select({ id: places.id, slug: places.slug })
    .from(places)
    .where(inArray(places.slug, slugs));

  const bySlug = new Map(
    catalogRows.map((row) => [row.slug as string, row.id]),
  );
  const missing = slugs.filter((slug) => !bySlug.has(slug));

  if (missing.length > 0) {
    throw new Error(
      `Catalog is not seeded yet (missing: ${missing.join(", ")}). Run npm run db:seed:catalog:local first.`,
    );
  }

  await db.insert(visits).values(
    VISITS.map((visit) => ({
      userId,
      placeId: bySlug.get(visit.slug) as string,
      visitedOn: visit.visitedOn,
      note: visit.note,
    })),
  );

  await db.insert(wants).values(
    WANTS.map((slug) => ({
      userId,
      placeId: bySlug.get(slug) as string,
    })),
  );

  const [ownPlace] = await db
    .insert(places)
    .values({
      ownerId: userId,
      ...OWN_PLACE,
      source: "own",
      license: "proprietary",
    })
    .returning({ id: places.id });

  await db.insert(visits).values({
    userId,
    placeId: ownPlace.id,
    visitedOn: "2026-12-08",
    note: "Зашёл проверить, работает ли кофейня во дворе. Работает.",
  });

  console.log(
    `Demo profile seeded: ${DEMO_EMAIL} / ${DEMO_PASSWORD}, public page /u/${DEMO_HANDLE}.`,
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await sql.end();
  });
