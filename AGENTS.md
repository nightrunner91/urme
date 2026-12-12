# AGENTS.md

Проект: Urme — личный атлас Кишинёва (`urme.md`). Полный план и контекст — в `PLAN.md`, он главный источник правды.

## Что делать в новой сессии

1. Прочитай `PLAN.md` целиком.
2. Прочитай `CONTENT_POLICY.md` — правила работы с текстами и фото.
3. Проверь §13 «Открытые вопросы» и §14 «Первый коммит».
4. Работай по фазам из §9, не перескакивая.

## Guardrails

- Next.js App Router + route handlers + Postgres на Railway, без отдельного бэкенда и без Vercel.
- Два слоя мест: каталог (`places.owner_id IS NULL`, курируется владельцем) и свои места пользователя (`owner_id = user.id`, видны только в его профиле).
- Отметки живут отдельно: `visits` (был) и `wants` (хочу). Статус выводится из них, в БД не хранится.
- В MVP нет списков, планировщика маршрутов, дайджестов, фоновых задач, модерации и AI.
- Схема меняется только миграциями Drizzle.
- Google Maps не скрейпить. OSM — с атрибуцией (ODbL).
- visit.chisinau.md — только справочник фактов. Тексты переписываются своими словами, фото оттуда не берутся никогда, WP API не выгружается. Детали — `CONTENT_POLICY.md`.
- Новые фото появляются только после загрузки пользователем или с проверенной лицензией; до этого — заглушка.
- Интерфейс пока только русский, но строки только в `src/lib/i18n/ru.ts`, литералов в коде нет.
- Каждая фаза заканчивается деплоем.
- Код, коммиты и README — на английском. Обсуждение — на русском.

## Соседний проект

`/home/nikita/Projects/wayli` — другой продукт (междугородние маршрутки). Код не переиспользовать.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
