# Urme

A personal atlas of Chișinău: mark the places you have been to and the ones you want to visit, attach photos and notes, and share the result as a public profile link.

*Urme* is Romanian for "traces".

The product is in Russian for now (the UI dictionary lives in `src/lib/i18n/ru.ts`); code, commits and docs are in English.

## Status

Week 0 of the plan in `PLAN.md`: authentication, database schema, and the deployment pipeline. The catalog, map, visits and public profiles follow.

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions) |
| Language | TypeScript |
| UI | Tailwind CSS 4, shadcn/ui, Lucide |
| Database | PostgreSQL on Railway, Drizzle ORM + migrations |
| Auth | Better Auth (email + password, Google OAuth when configured) |
| Validation | Zod |
| Tests | Vitest (unit), Playwright later |
| CI | GitHub Actions |
| Hosting | Railway |

No separate backend: route handlers and server actions cover the API.

## Local setup

Requirements: Node.js 24+, Docker (for PostgreSQL).

```bash
npm install
cp .env.example .env.local      # fill in the values
docker run -d --name urme_db \
  -e POSTGRES_USER=urme -e POSTGRES_PASSWORD=urme -e POSTGRES_DB=urme \
  -p 5434:5432 postgres:17-alpine
npm run db:migrate
npm run dev
```

Open <http://localhost:3000> and register at `/register`.

### Environment variables

| Name | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | yes | PostgreSQL connection string |
| `BETTER_AUTH_SECRET` | yes | Session signing secret (`openssl rand -base64 32`) |
| `BETTER_AUTH_URL` | yes in production | Public origin of the app |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | no | Enables the Google sign-in button |

Generate a secret with `openssl rand -base64 32`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Vitest unit tests |
| `npm run db:generate` | Generate a Drizzle migration from the schema |
| `npm run db:migrate` | Apply pending migrations |
| `npm run db:studio` | Drizzle Studio |

Schema changes go through migrations only: edit `src/db/schema.ts`, run `npm run db:generate`, commit the generated SQL, then `npm run db:migrate`. Railway runs the same command as a pre-deploy step.

## Data and licensing

The curated catalog is built from Wikidata (CC0), OpenStreetMap (ODbL, © OpenStreetMap contributors), and Wikimedia Commons photos with per-file attribution. Descriptions are written in-house from verifiable facts.

Photos and texts are never taken from visit.chisinau.md; see `CONTENT_POLICY.md`. The public `/attribution` page lists every external source and author and is updated in the same commit as the data. User-uploaded photos belong to their authors.

## Deployment

Railway hosts the Next.js service and the PostgreSQL plugin. Pushes to `main` deploy automatically; the service is configured with the pre-deploy command `npm run db:migrate`, so migrations run before each release. GitHub Actions runs lint, typecheck, unit tests, a production build, and applies migrations against a throwaway Postgres.

## Repository layout

```
src/app          routes (App Router)
src/components   UI components (shadcn/ui in components/ui)
src/db           Drizzle schema and client
src/lib          auth, i18n, validation, domain helpers
drizzle          generated SQL migrations
scripts          migration runner
```
