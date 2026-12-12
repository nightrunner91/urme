# <p align="center">Urme</p>

<p align="center">
  <strong>A personal atlas of Chișinău: mark the places you have visited and the ones you still want to see.</strong>
</p>

<p align="center">
  <img src="docs/screenshots/home.png" alt="Urme catalog map">
</p>

<p align="center">
  <strong><img src="https://flagcdn.com/w20/us.png" width="20"> English</strong> | <a href="README.ru.md"><img src="https://flagcdn.com/w20/ru.png" width="20"> Russian</a>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Version-0.1.0-blue?style=for-the-badge" alt="Version">
  <img src="https://img.shields.io/badge/License-AGPL--3.0-green?style=for-the-badge" alt="License">
  <img src="https://img.shields.io/badge/Node.js-%3E%3D24-6da55f?style=for-the-badge&logo=node.js" alt="Node Version">
  <img src="https://img.shields.io/badge/Next.js-16.5.1-000000?style=for-the-badge&logo=next.js" alt="Next.js">
  <img src="https://img.shields.io/badge/React-19.3.1-61dafb?style=for-the-badge&logo=react" alt="React">
  <img src="https://img.shields.io/badge/PostgreSQL-17-4169e1?style=for-the-badge&logo=postgresql" alt="PostgreSQL">
</p>

## Table of Contents

- [Project Overview](#project-overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Installation](#installation)
  - [Quick Start](#quick-start)
- [Usage](#usage)
  - [Profiles and privacy](#profiles-and-privacy)
  - [Photo uploads](#photo-uploads)
  - [Demo data](#demo-data)
- [Configuration](#configuration)
  - [Environment Variables](#environment-variables)
- [How It Works](#how-it-works)
- [API Reference](#api-reference)
- [Data and Licensing](#data-and-licensing)
- [Deployment](#deployment)
  - [Error monitoring](#error-monitoring)
- [Testing](#testing)
- [Development](#development)
  - [Available Scripts](#available-scripts)
- [Contributing](#contributing)
- [License](#license)

## Project Overview

Urme is Romanian for "traces". The app is a personal atlas of Chișinău: the map ships with a curated catalog of 27 museums, parks, monuments, churches and theaters, so there is always somewhere to start. A signed-in visitor marks each place as visited, with a date, a note and photos, or as wanted, and the marks build a private log of weekends in the city.

The log can be shared as a public profile at `/u/<handle>`. Profiles are closed by default, and the public page is rendered on the server from an explicit allow list.

Weeks 0–4 of `PLAN.md` are complete and deployed on Railway. The interface is Russian, with every string in `src/lib/i18n/ru.ts`; code, commits and documentation are English.

The interface is built as a city passport: visited places get a rubber stamp with a date, the catalog is a stack of square photographs, and the map is printed on the same warm paper as the rest of the page. The palette is paper, ink and one stamp red; the type is Literata for place names, Golos Text for the interface and IBM Plex Mono for dates, coordinates and counters.

## Features

- **Curated catalog** — 27 places seeded from Wikidata, OpenStreetMap and Wikimedia Commons, each with a licensed photo and attribution.
- **Visited and wanted** — two independent marks. A visit stores a date, a note and photos; a want is a single bookmark.
- **Visit log** — repeat visits are separate rows with their own dates, so one museum can appear in the log several times.
- **Personal places** — add a place missing from the catalog; it stays visible only in your own profile.
- **Map and filters** — MapLibre GL with clusters, category and status filters, and full-text search over the catalog.
- **Public profile** — an opt-in page that shows marked places, dates, notes and photos without exposing the account.
- **Privacy by default** — a closed profile and an unset handle both return 404, and personal place cards return 404 for everyone except the author.
- **One dictionary** — Russian UI strings live in a single file, ready for Romanian and English locales later.

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router, Server Components, Server Actions) |
| Language | [TypeScript](https://www.typescriptlang.org/) |
| UI | [Tailwind CSS 4](https://tailwindcss.com/), [shadcn/ui](https://ui.shadcn.com/), [Lucide](https://lucide.dev/) |
| Database | [PostgreSQL](https://www.postgresql.org/) on Railway, [Drizzle ORM](https://orm.drizzle.team/) + migrations |
| Auth | [Better Auth](https://www.better-auth.com/) (email + password, Google OAuth when configured) |
| Map | [MapLibre GL JS](https://maplibre.org/), [OpenFreeMap](https://openfreemap.org/) tiles |
| Storage | S3-compatible Railway Bucket, presigned browser uploads |
| Validation | [Zod](https://zod.dev/) |
| Tests | [Vitest](https://vitest.dev/), [Playwright](https://playwright.dev/), [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci) |
| Monitoring | [Sentry](https://sentry.io/) (server, edge, browser, request errors) |
| CI | GitHub Actions |
| Hosting | [Railway](https://railway.com/) |

No separate backend: route handlers and server actions cover the API.

## Project Structure

```text
urme/
├── content/catalog/        # Curated places, one JSON file per place
├── docs/screenshots/       # README screenshots
├── drizzle/                # Generated SQL migrations
├── e2e/                    # Playwright scenarios
├── lighthouse/             # Lighthouse CI login script
├── public/                 # Map style, MapLibre worker, local catalog photos
├── scripts/                # Migration, catalog and demo seed runners
├── src/
│   ├── app/                # App Router routes, route handlers, error boundaries
│   ├── components/         # UI components (shadcn/ui, map explorer)
│   ├── db/                 # Drizzle schema and client
│   └── lib/                # Auth, i18n, catalog, storage, validation
├── .env.example            # Environment template
└── package.json            # Scripts and dependencies
```

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) 24 or newer.
- npm (the project pins `npm@12.2.3` through `packageManager`).
- PostgreSQL 17, locally or through Docker.
- Optional: an S3-compatible bucket or emulator for photo uploads.
- Optional: Google OAuth credentials and a Sentry DSN.

### Installation

```bash
git clone https://github.com/nightrunner91/urme.git
cd urme
npm install
```

### Quick Start

```bash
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

## Usage

1. Register at `/register`, or use Google sign-in when the OAuth credentials are configured.
2. Browse the catalog on `/`, filter by category and status, and search by name or address.
3. Open a place card and mark it as wanted, or add a visit with a date, a note and photos.
4. Add a place missing from the catalog on `/profile`; it stays visible only to you.
5. Set a handle and enable the public profile; `/u/<handle>` then shows the atlas to anyone with the link.
6. Read `/attribution` for the external sources and photo authors.

| Place page | Public atlas |
|---|---|
| ![Place page](docs/screenshots/place.png) | ![Public atlas](docs/screenshots/atlas.png) |

### Profiles and privacy

A profile is closed by default. On `/profile` the owner sees statistics, the map and list of marked places, and a form for adding a personal place that is not in the catalog. Personal places can be edited or deleted by their author only; `/places/[id]` returns 404 for everyone else.

The public page lives at `/u/<handle>` and is served only when `user.is_public` is true and a handle is set. Otherwise the route returns 404, whether the profile is closed or the handle is unknown. The page is rendered on the server from an explicit allowlist: name, handle, marked places, visit dates, notes, and the author's photos. Email, sessions, and the privacy switch itself never reach the response. A visitor cannot open a personal place card; those appear in the public list and on the map without a link.

### Photo uploads

The browser re-encodes each photo through a canvas: the longest side is capped at 1600 px, JPEG quality is 0.85, and EXIF (including GPS) never leaves the device. `POST /api/uploads` returns a presigned PUT URL under `uploads/<user id>/`; the browser uploads the file, then `POST /api/photos` verifies the object's owner prefix, size (10 MB), content type and the owning visit before writing the row.

Railway Buckets are private and browser uploads need CORS. In the bucket's Settings, under **Browser access (CORS)**, allow the app origin (`https://<service>.up.railway.app` in production, `http://localhost:3002` locally) with the default `PUT`, `GET`, `HEAD` and `POST` methods. Each environment has its own bucket and its own rules.

### Demo data

`npm run db:seed:demo` creates a public profile with visits, wants and one personal place. It is deterministic and safe to re-run; it rebuilds the profile's log each time.

```text
email:    demo@urme.md
password: urme-demo-2026
public:   /u/demo
```

The script refuses to run when `RAILWAY_ENVIRONMENT` is set unless `ALLOW_DEMO_SEED=true`.

> [!WARNING]
> Never seed the demo profile into production: the password is public.

## Configuration

All runtime settings come from environment variables. Copy `.env.example` to `.env.local` and fill in the values.

### Environment Variables

| Name | Required | Purpose |
|---|---|---|
| `DATABASE_URL` | Yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | Yes | Session signing secret (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | Yes in production | Public origin of the app |
| `NEXT_PUBLIC_APP_URL` | No | Canonical origin for metadata; falls back to `BETTER_AUTH_URL` |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | No | Enables the Google sign-in button |
| `S3_ENDPOINT`, `S3_REGION`, `S3_BUCKET` | Production | S3-compatible bucket endpoint and name |
| `S3_ACCESS_KEY_ID`, `S3_SECRET_ACCESS_KEY` | Production | Bucket credentials |
| `S3_FORCE_PATH_STYLE` | Local only | `true` for path-style S3 emulators; Railway needs the default virtual-host style |
| `SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN` | No | Enables error reporting; without a DSN Sentry stays disabled |
| `SENTRY_ENVIRONMENT`, `NEXT_PUBLIC_SENTRY_ENVIRONMENT` | No | Environment tag on events; defaults to `NODE_ENV` |
| `SENTRY_TRACES_SAMPLE_RATE`, `NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE` | No | Performance trace sampling, `0.1` by default |
| `SENTRY_ORG`, `SENTRY_PROJECT`, `SENTRY_AUTH_TOKEN` | No | Build-time source map upload |

Generate a secret with `openssl rand -base64 32`.

To exercise photo uploads locally, run any S3-compatible emulator, create a bucket, point `S3_*` at it and set `S3_FORCE_PATH_STYLE=true`. Without storage the visit form still works and reports that photos are temporarily unavailable.

> [!IMPORTANT]
> Never commit `.env.local` or bucket credentials. Railway injects storage values through `${{urme-media.ENDPOINT}}`-style variable references.

## How It Works

```text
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
- **Privacy boundary.** `/u/[handle]` returns 404 unless `is_public` is true and a handle is set. Personal place cards return 404 to everyone except the author.
- **Photos.** The browser strips EXIF and caps the long side at 1600 px before a presigned upload. The server verifies the key prefix, type, size and visit ownership before writing the row. The bucket is never public; `/media/[...key]` streams catalog photos and authorized visit photos.
- **Catalog.** 27 places in `content/catalog/*.json`, seeded idempotently by `slug`. The seed validates each file, re-checks the Commons licence, and writes attribution.

See `PLAN.md` for the product decisions and `CONTENT_POLICY.md` for the content rules.

## API Reference

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/places?bbox&q&category&status` | Catalog points for the map and search |
| `POST` | `/api/uploads` | Presigned PUT URL for a visit photo |
| `POST` | `/api/photos` | Confirms an uploaded object and writes the photo row |
| `GET` | `/api/me/stats` | Counters for the signed-in user; 401 otherwise |
| `GET` | `/media/[...key]` | Streams catalog photos and authorized visit photos |

Place and visit mutations go through server actions rather than route handlers. Better Auth exposes its own handlers under `/api/auth/[...all]`.

## Data and Licensing

The curated catalog is built from Wikidata (CC0), OpenStreetMap (ODbL, © OpenStreetMap contributors), and Wikimedia Commons photos with per-file attribution. Descriptions are written in-house from verifiable facts.

Catalog entries live in `content/catalog/*.json`. Each file carries the place, the source URL, the licence, and the Commons photo with its author and licence. The seed validates the file, checks the Commons licence again, uploads the 1600 px thumbnail to the bucket, and records the attribution in `photos`.

Photos and texts are never taken from visit.chisinau.md; see `CONTENT_POLICY.md`. The public `/attribution` page lists every external source and author. User-uploaded photos belong to their authors.

## Deployment

Railway hosts the Next.js service, the PostgreSQL plugin, and the private `urme-media` storage bucket. Pushes to `main` deploy automatically; the pre-deploy command runs `npm run db:migrate && npm run db:seed:catalog`, so migrations and the idempotent catalog seed run before each release.

GitHub Actions runs four jobs: quality (lint, typecheck, unit tests, production build), migrations against a throwaway PostgreSQL, Playwright against a seeded database, and Lighthouse CI against the demo profile.

### Error monitoring

Sentry is initialized in `src/instrumentation.ts` (Node and edge runtimes), `src/instrumentation-client.ts` (browser) and the two error boundaries. Server request errors go through `onRequestError`; route navigation is traced from the App Router hook. Without a DSN the SDK stays disabled, so local runs and CI need no account.

Production reporting is on: project `urme` in the `nightrunner91` organization (EU region). The DSN lives only in the Railway `web` service variables (`SENTRY_DSN`, `NEXT_PUBLIC_SENTRY_DSN`, `SENTRY_ENVIRONMENT=production`).

Errors are always sent, performance traces are sampled at 10% (`SENTRY_TRACES_SAMPLE_RATE`). Source maps are not uploaded yet: without `SENTRY_AUTH_TOKEN` the build skips the upload, so stack traces show minified frames. Adding `SENTRY_ORG=nightrunner91`, `SENTRY_PROJECT=urme` and a token with the `project:releases` scope turns readable traces on.

## Testing

```bash
npm test                 # Vitest unit tests
npm run typecheck        # next typegen + tsc
npm run lint             # ESLint
npm run test:e2e         # Playwright, builds and serves on :3002
npm run lighthouse       # Lighthouse CI, expects a build and seeded demo data
```

Playwright covers the guest catalog (filters, search, place card), registration and login, want and visit flows, profile statistics, the privacy switch, the public profile in a fresh browser context, personal place ownership, 404s, and the unauthenticated API contract. `npm run test:e2e` reuses a running server on `:3002` locally and builds a fresh one in CI.

The test database comes from `.env.local`. To isolate a local run, create a separate database and pass `DATABASE_URL=... npm run test:e2e` after migrating and seeding it. CI uses a throwaway PostgreSQL service.

Lighthouse audits `/`, `/u/demo` and `/profile` three times each on desktop, signs the demo user in for the cabinet run, asserts all four categories at 90+ and LCP at 2500 ms or less. Reports land in `.lighthouseci/`.

## Development

### Available Scripts

| Command | Description |
|---|---|
| `npm run dev` | Development server on `:3002` |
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

The map theme is generated from the OpenFreeMap Liberty style: `npm run map:style` writes `public/map/urme-style.json`, removes POIs, mutes buildings and parks, translates labels to Russian where OSM has `name:ru`, and leaves the catalog markers as the only colour on the map.

## Contributing

Contributions are welcome. Open an issue first to discuss the change you would like to make.

1. Fork the project.
2. Create a feature branch (`git checkout -b feature/amazing-feature`).
3. Commit your changes.
4. Push to the branch.
5. Open a pull request.

## License

Distributed under the GNU Affero General Public License v3.0. See [`LICENSE`](LICENSE) for more information.

---

<p align="center">
  Built with ❤ by <a href="https://t.me/nightrunner91">nightrunner91</a>
</p>
