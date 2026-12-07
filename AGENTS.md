# AGENTS.md

## Описание проекта

Frontend поверх acore-api (../acore-api). Список персонажей: сортировка,
фильтры, поиск по имени, пагинация; состояние целиком живёт в URL.

## Требования

Код в бэкэнде ../acore-api не править. Если чего-то не хватает, то надо
остановиться и уточнить.

Коментарии и коммиты должны быть на английском языке. Изменения должны
комититься в git. plan.md — рабочая заметка, в репозиторий не попадает
(в .gitignore).

## Стек

- Vite + React 19 + TypeScript (strict, project references: app + node)
- TanStack Router (file-based routes, search-параметры валидируются zod) и
  TanStack Query
- zod — единая схема и для URL, и для DTO ответов API
- Tailwind CSS v4
- Vitest + Testing Library + MSW (unit/component), Playwright (E2E)
- pnpm

## Команды

Все команды через Makefile (или pnpm напрямую):

- `make install` — установка зависимостей
- `make dev` — dev-сервер на http://127.0.0.1:5173, проксирует `/api` на
  `http://127.0.0.1:8090` (acore-api)
- `make lint` / `make typecheck` / `make test` / `make test-watch`
- `make test-e2e` — Playwright (требования ниже)
- `make api-gen` — перегенерировать `src/shared/api/schema.d.ts` из
  `../acore-api/openapi.yaml` (openapi-typescript). Коммитить вместе с
  изменением контракта.

## Структура

- `src/routes/` — тонкий слой роутера: валидация search-параметров и проброс
  их в компоненты фич; никакой логики
- `src/features/<feature>/` — `model.ts` (чистые функции без React: URL <->
  параметры API, сортировка, фильтры), `dto.ts` (zod-схемы ответов, прибинчены
  к типам контракта через `expectTypeOf`), `api.ts`, хуки Query,
  `components/` (презентационные компоненты, всё через props)
- `src/shared/` — `api/` (сгенерированный контракт, клиент `apiGet`,
  обработка RFC 9457 problem+json), `i18n/`
- `src/test/` — MSW-сервер и фикстуры, снятые с живого API
- `e2e/` — Playwright-спеки

Принципы:

- Единственный источник состояния списка — URL. Дефолты в URL не пишутся,
  мусор из URL падает в дефолты через `.catch()`, а не в ошибку.
- Логика (модель, DTO, клиент) отделена от представления: React-компоненты не
  знают ни про fetch, ни про роутер напрямую.
- Типы API не дублируются руками: `schema.d.ts` генерируется, zod-схемы
  сверяются с ним тестами на типы — дрейф openapi.yaml ломает typecheck.

## Локали

Словари сообщений на фронте (`src/shared/i18n`), enUS по умолчанию; ruRU
`implements` форму enUS через `satisfies` — пропущенный ключ ломает typecheck.
Локаль переключается в шапке, хранится в localStorage и передаётся бэку
параметром `?locale=`. Для новой локали — добавить словарь, ключ переключателя
и тип `Locale`.

В словарь идут только те подписи, которых бэк не отдаёт вовсе (заголовки,
колонки, кнопки, плейсхолдеры, `gender`/`race`/`class` как названия колонок).
Значения, которые приходят в ответах (`genderName`, `raceName`, `className`,
`guild.name`, элементы `/catalog/*`), выводим как есть — даже если seed их не
локализует, своих переводов поверх не заводим.

## Тесты

- unit/component: `make test`, MSW перехватывает относительные `/api/...`
  запросы в jsdom; фикстуры в `src/test/fixtures/` — реальные ответы seed-БД,
  при смене seed их стоит обновить с живого API
- E2E: `make test-e2e`. Требования: запущенный бэк с seed-БД
  (`make run` в ../acore-api, слушает 127.0.0.1:8090) и установленный
  браузер Playwright (`pnpm exec playwright install chromium`). Vite-сервер
  speки поднимают сами (webServer в playwright.config.ts).
- Ожидаемые факты seed-БД, на которые опираются E2E: 51 персонаж, 44 бота,
  23 мужских и 28 женских, имя `Adnin` ищется по `?name=adnin`, гильдия
  `Sturgeon Empire` — 2 члена. Если seed поменяется — поправить спеки и фикстуры.
