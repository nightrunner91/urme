# Urme

A personal atlas of Chișinău: mark the places you have been to and the ones you want to visit, attach photos and notes, and share the result as a public profile link.

*Urme* is Romanian for "traces".

The product is in Russian for now (the UI dictionary lives in `src/lib/i18n/ru.ts`); code, commits and docs are in English.

## Status

Weeks 0-4 of `PLAN.md` are complete. The app has authentication, the curated catalog, the map with filters and search, place pages, wants, visits with notes and photos, personal places, profile statistics, an opt-in public profile, the attribution page, Playwright scenarios, Lighthouse assertions, Sentry wiring, and this README.

The live deployment runs on Railway: Next.js, PostgreSQL, and the private `urme-media` bucket.

## Design

The interface is a city passport. Visited places get a rubber stamp with a date, the catalog is a stack of square photographs, and the map is printed on the same warm paper as the rest of the page. The palette is paper, ink and one stamp red; the type is Literata for place names, Golos Text for the interface and IBM Plex Mono for dates, coordinates and counters. Cards use hairline rules instead of boxes, and every photograph is edge-to-edge.

The map theme is generated from the OpenFreeMap Liberty style: `npm run map:style` writes `public/map/urme-style.json`. It removes POIs, mutes buildings and parks, translates labels to Russian where OSM has `name:ru`, and leaves the catalog markers as the only colour on the map.

![Urme catalog](docs/screenshots/home.png)

| Place | Public atlas |
| --- | --- |
| ![Place page](docs/screenshots/place.png) | ![Public atlas](docs/screenshots/atlas.png) |

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Language | TypeScript |
| UI | Tailwind CSS 4, shadcn/ui, Lucide |
| Database | PostgreSQL on Railway, Drizzle ORM + migrations |
| Auth | Better Auth (email + password, Google OAuth when configured) |
| Map | MapLibre GL JS, OpenFreeMap tiles |
| Storage | S3-compatible Railway Bucket, presigned browser uploads |
| Validation | Zod |
| Tests | Vitest (unit), Playwright (end-to-end), Lighthouse CI |
| Monitoring | Sentry (server, edge, browser, request errors) |
| CI | GitHub Actions |
| Hosting | Railway |

No separate backend: route handlers and server actions cover the API.

## Architecture

```
Browser
  ├─ Server Components ── Drizzle ── PostgreSQL
  ├─ Server Actions ───── Drizzle ── PostgreSQL
  ├─ /api/places ──────── Drizzle ── map points and search
  ├─ /api/uploads ─────── presigned PUT ── Railway Bucket
  ├─ /media/[...key] ──── server-side read ── Railway Bucket
  └─ /api/me/stats ────── session + counters
```

- **Two layers of places.** `places.owner_id IS NULL` is the curated catalog. A row with `owner_id` is a personal place, visible only to its author and to readers of an open public profile.
- **Marks are separate from places.** `visits` records a visit with a date, note and photos; `wants` is a single bookmark row. The displayed status is derived from both tables, never stored.
- **Reads and writes.** Pages are Server Components that query Drizzle directly. Mutations use Server Actions so forms stay progressive. Route handlers exist only where the browser needs JSON: the map, uploads, photo confirmation and statistics.
- **Privacy boundary.** `/u/[handle]` returns 404 unless `is_public` is true and a handle is set. The page is rendered from an explicit allow list, so email, sessions and the privacy switch never reach the response. Personal place cards return 404 to everyone except the author.
- **Photos.** The browser caps the long side at 1600 px and strips EXIF through a canvas, then uploads straight to the private bucket with a presigned PUT. The server verifies the key prefix, type, size and visit ownership before writing the row. The bucket is never public; `/media/[...key]` streams catalog photos and authorized visit photos.
- **Catalog.** 27 places in `content/catalog/*.json`, seeded idempotently by `slug`. The seed validates each file, re-checks the Commons licence, and writes attribution.

See `PLAN.md` for the product decisions and `CONTENT_POLICY.md` for the content rules.

## Local setup

Requirements: Node.js 24+, Docker (for PostgreSQL).

```bash
npm install
cp .env.example .env.local      # fill in the values
docker run -d --name urme_db \
  -e POSTGRES_USER=urme -e POSTGRES_PASSWORD=urme -e POSTGRES_DB=urme \
  -p 5434:5432 postgres:17-alpine
npm run db:migrate
npm run db:seed:catalog:local   # catalog without photos
npm run dev
```

Open <http://localhost:3002> and register at `/register`.

`db:seed:catalog:local` skips the photo upload, so local cards show placeholders. To see the catalog with its Commons photographs and no object storage, run `npm run db:seed:catalog -- --local-photos` instead: it downloads the same licensed images into `public/catalog-photos/` (gitignored), and `/media` serves them from disk while `S3_*` is unset. On Railway the seed runs with storage credentials and uploads the files into the bucket.

### Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | yes | Session signing secret (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | yes in production | Public origin of the app |
| `NEXT_PUBLIC_APP_URL` | no | Canonical origin for metadata; falls back to `BETTER_AUTH_URL` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Enables the Google sign-in button |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` | production | S3-compatible bucket endpoint and name |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | production | Bucket credentials |
| `S3_FORCE_PATH_STYLE` | local only | `true` for path-style S3 emulators; Railway needs the default virtual-host style |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | no | Enables error reporting; without a DSN Sentry stays disabled |
| `SENTRY_ENVIRONMENT`, `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | no | Environment tag on events; defaults to `NODE_ENV` |
| `SENTRY_TRACES_SAMPLE_RATE`, `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` | no | Performance trace sampling, `0.1` by default |
| `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | no | Build-time source map upload |

Generate a secret with `openssl rand -base64 32`.

To exercise photo uploads locally, run any S3-compatible emulator, create a bucket, point `S3_*` at it and set `S3_FORCE_PATH_STYLE=true`. Without storage the visit form still works and reports that photos are temporarily unavailable.

## Demo data

`npm run db:seed:demo` creates a public profile with visits, wants and one personal place. It is deterministic and safe to re-run; it rebuilds the profile's log each time.

```
email:    demo@urme.md
password: urme-demo-2026
public:   /u/demo
```

The script refuses to run when `RAILWAY_ENVIRONMENT` is set unless `ALLOW_DEMO_SEED=true`. Never seed the demo profile into production: the password is public.

## Testing

```bash
npm test                 # Vitest unit tests
npm run typecheck        # next typegen + tsc
npm run lint             # ESLint
npm run test:e2e         # Playwright, builds and serves on :3002
npm run lighthouse       # Lighthouse CI, expects a build and seeded demo data
```

Playwright covers the guest catalog (filters, search, place card), registration and login, want and visit flows, profile statistics, the privacy switch, the public profile in a fresh browser context, personal place ownership, 404s, and the unauthenticated API contract. `npm run test:e2e` reuses a running server on `:3002` locally and builds a fresh one in CI.

The test database comes from `.env.local`. To isolate a local run, create a separate database and pass `DATABASE_URL=... npm run test:e2e` after migrating and seeding it. CI uses a throwaway Postgres service.

Lighthouse audits `/`, `/u/demo` and `/profile` three times each on desktop, signs the demo user in for the cabinet run, asserts all four categories at 90+ and LCP at 2500 ms or less. The visual renovation kept every category at 90+ (performance 94-100 across the three pages on a local desktop run; the map is the heaviest element). Reports land in `.lighthouseci/`.

## Profiles and privacy

A profile is closed by default. On `/profile` the owner sees statistics, the map and list of marked places, and a form for adding a personal place that is not in the catalog. Personal places can be edited or deleted by their author only; `/places/[id]` returns 404 for everyone else.

The public page lives at `/u/<handle>` and is served only when `user.is_public` is true and a handle is set. Otherwise the route returns 404, whether the profile is closed or the handle is unknown. The page is rendered on the server from an explicit allowlist: name, handle, marked places, visit dates, notes, and the author's photos. Email, sessions, and the privacy switch itself never reach the response. A visitor cannot open a personal place card; those appear in the public list and on the map without a link.

`GET /api/me/stats` returns the same counters as the profile page for the signed-in user and answers 401 otherwise. Place mutations use server actions rather than route handlers, as decided in `PLAN.md` §8.

## Photo uploads

The browser re-encodes each photo through a canvas: the longest side is capped at 1600 px, JPEG quality is 0.85, and EXIF (including GPS) never leaves the device. `POST /api/uploads` returns a presigned PUT URL under `uploads/<user id>/`; the browser uploads the file, then `POST /api/photos` verifies the object's owner prefix, size (10 MB), content type and the owning visit before writing the row.

Railway Buckets are private and browser uploads need CORS. In the bucket's Settings, under **Browser access (CORS)**, allow the app origin (`https://<service>.up.railway.app` in production, `http://localhost:3002` locally) with the default `PUT`, `GET`, `HEAD`, `POST` methods. Each environment has its own bucket and its own rules.

## Error monitoring

Sentry is initialized in `src/instrumentation.ts` (Node and edge runtimes), `src/instrumentation-client.ts` (browser) and the two error boundaries. Server request errors go through `onRequestError`; route navigation is traced from the App Router hook. Without a DSN the SDK stays disabled, so local runs and CI need no account.

Production reporting is on: project `urme` in the `nightrunner91` organization (EU region). The DSN lives only in the Railway `web` service variables (`SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ENVIRONMENT=production`). Delivery was verified with a temporary server route and a browser-thrown error; both events arrived.

Errors are always sent, performance traces are sampled at 10% (`SENTRY_TRACES_SAMPLE_RATE`). Source maps are not uploaded yet: without `SENTRY_AUTH_TOKEN` the build skips the upload, so stack traces show minified frames. Adding `SENTRY_ORG=nightrunner91`, `SENTRY_PROJECT=urme` and a token with the `project:releases` scope turns readable traces on.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server on :3002 |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `next typegen` + `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run test:e2e` | Playwright end-to-end tests |
| `npm run lighthouse` | Lighthouse CI assertions |
| `npm run db:generate` | Generate a Drizzle migration from the schema |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:seed:catalog` | Upsert the catalog and upload its photos to storage |
| `npm run db:seed:catalog:local` | Same, without photos (local UI work) |
| `npm run db:seed:catalog -- --local-photos` | Seed photos into `public/catalog-photos/` instead of storage |
| `npm run db:seed:demo` | Create or reset the demo profile |
| `npm run db:studio` | Drizzle Studio |
| `npm run map:style` | Regenerate the paper map theme from the OpenFreeMap Liberty style |

Schema changes go through migrations only: edit `src/db/schema.ts`, run `npm run db:generate`, commit the generated SQL, then `npm run db:migrate`. Railway runs the same command as a pre-deploy step.

## Data and licensing

The curated catalog is built from Wikidata (CC0), OpenStreetMap (ODbL, © OpenStreetMap contributors), and Wikimedia Commons photos with per-file attribution. Descriptions are written in-house from verifiable facts.

Catalog entries live in `content/catalog/*.json`. Each file carries the place, the source URL, the licence, and the Commons photo with its author and licence. The seed validates the file, checks the Commons licence again, uploads the 1600 px thumbnail to the bucket, and records the attribution in `photos`.

Photos and texts are never taken from visit.chisinau.md; see `CONTENT_POLICY.md`. The public `/attribution` page lists every external source and author. User-uploaded photos belong to their authors.

## Deployment

Railway hosts the Next.js service, the PostgreSQL plugin, and the `urme-media` storage bucket. Pushes to `main` deploy automatically; the pre-deploy command runs `npm run db:migrate && npm run db:seed:catalog`, so migrations and the idempotent catalog seed run before each release. Bucket credentials reach the service through `${{urme-media.ENDPOINT}}`-style variable references, not committed secrets.

GitHub Actions runs four jobs: quality (lint, typecheck, unit tests, production build), migrations against a throwaway Postgres, Playwright against a seeded database, and Lighthouse CI against the demo profile.

## Repository layout

```
src/app          routes (App Router), error boundaries, metadata
src/components   UI components (shadcn/ui, map explorer)
src/db           Drizzle schema and client
src/lib          auth, i18n, catalog, storage, validation
content/catalog  curated places, one JSON file per place
drizzle          generated SQL migrations
e2e              Playwright scenarios
lighthouse       Lighthouse CI login script for the cabinet
scripts          migration, catalog and demo seed runners
```
