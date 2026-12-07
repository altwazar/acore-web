# acore-web

Web frontend for [acore-api](../acore-api) — a character browser for a WotLK
server running [AzerothCore](https://github.com/azerothcore/azerothcore-wotlk).

Character list with sorting, filters (name, race, class, gender, guild,
bots/players) and pagination, plus per-character cards with Overview, Arena,
Talents and Skills tabs. The entire list and card state lives in the URL:
any view is shareable, bookmarkable and survives a reload. UI strings come
from frontend dictionaries (enUS default, ruRU), and the chosen locale is
passed to the API.

Characters list — typing a name, sorting by level, combining the race and
guild filters:

![Character list](docs/img/characters-list.gif)

Character card — walking through its tabs:

![Character card](docs/img/character-card.gif)

## Requirements

- Node.js ≥ 20 and [pnpm](https://pnpm.io) (the exact version is pinned via
  `packageManager`; `corepack enable` is enough)
- a running acore-api with the seeded database, checked out next to this
  repository as `../acore-api` — see its README (`make testdb`, `make seed`)
- for re-recording the GIFs: `ffmpeg` on PATH

## Development

```sh
make install           # pnpm install
cp .env.example .env   # API_PROXY_TARGET: where the dev server proxies /api
make dev               # vite on http://127.0.0.1:5173
```

In another terminal, start the backend:

```sh
cd ../acore-api
make testdb && make seed   # once, if the seeded test database is not up yet
make run                   # listens on 127.0.0.1:8090 (see ../acore-api/.env)
```

`API_PROXY_TARGET` in `.env` must match `API_HOST`/`API_PORT` of the running
acore-api; the dev server proxies `/api` there. The frontend itself always
calls relative `/api/v1/...` paths, so there is no CORS and no API address
anywhere in the bundle.

## Production

Build the static bundle:

```sh
make build               # tsc -b && vite build -> dist/
```

Serve `dist/` with nginx and proxy the API to acore-api —
[`deploy/nginx.conf`](deploy/nginx.conf) is a ready example: it serves the SPA
with an `index.html` fallback (deep links with filters stay valid after a
reload), caches the fingerprinted assets under `/assets/` forever while keeping
`index.html` revalidated, and passes `/api` to `http://127.0.0.1:8090`. To
deploy:

1. copy `dist/` to the server and point `root` in the config at it
   (e.g. `/var/www/acore-web/dist`);
2. adjust `proxy_pass` if acore-api listens elsewhere, and `listen`/
   `server_name` for your host;
3. drop the config into nginx (`/etc/nginx/conf.d/acore-web.conf`),
   then `nginx -t && systemctl reload nginx`.

Same-origin again: the browser never learns a second host, so there is no CORS
to configure anywhere.

To look at the build without nginx, `make preview` serves `dist/` on
http://127.0.0.1:4173 with the same `/api` proxy as the dev server.

## Commands

Everything runs through the Makefile (or `pnpm` directly):

| Command             | What it does                                            |
| ------------------- | ------------------------------------------------------- |
| `make install`      | install dependencies                                    |
| `make dev`          | vite dev server with the `/api` proxy                    |
| `make build`        | typecheck + production build into `dist/`                |
| `make preview`      | serve the built `dist/` locally                          |
| `make lint`         | eslint                                                 |
| `make typecheck`    | `tsc -b`                                               |
| `make test`         | unit/component tests (Vitest + MSW, no backend needed)   |
| `make test-e2e`     | Playwright E2E                                          |
| `make api-gen`      | regenerate `src/shared/api/schema.d.ts` from openapi.yaml |
| `make record-gifs`  | re-record the GIFs above into `docs/img/`                 |

## Tests

- `make test` — Vitest + Testing Library + MSW; the API is mocked, no backend
  required.
- `make test-e2e` — Playwright against the real stack: a seeded acore-api on
  127.0.0.1:8090 (`make run` in ../acore-api) and a Playwright browser
  (`pnpm exec playwright install chromium`). The vite server is started by
  Playwright itself.
- `make record-gifs` — drives the same stack through short demo scenes and
  converts the recordings to GIFs with ffmpeg.
