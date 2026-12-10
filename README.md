# acore-web

[![CI](https://github.com/altwazar/acore-web/actions/workflows/ci.yml/badge.svg)](https://github.com/altwazar/acore-web/actions/workflows/ci.yml)
[![Security](https://github.com/altwazar/acore-web/actions/workflows/security.yml/badge.svg)](https://github.com/altwazar/acore-web/actions/workflows/security.yml)

Web frontend for [acore-api](https://github.com/altwazar/acore-api) — a
character browser for a WotLK server running
[AzerothCore](https://github.com/azerothcore/azerothcore-wotlk).

Character list with sorting, filters (name, race, class, gender, faction, guild,
bots/players) and pagination, plus per-character cards with Overview, Arena,
Talents, Equipment and Skills tabs. The entire list and card state lives in the
URL: any view is shareable, bookmarkable and survives a reload. UI strings come
from frontend dictionaries (enUS default, ruRU), and the chosen locale is
passed to the API.

The app signs visitors in with their game account: acore-api issues a short
Bearer token from `POST /api/v1/auth/token` (the password is verified against
the SRP6 verifier in `acore_auth`, so it is not stored anywhere), the
frontend keeps the session in localStorage and answers protected addresses
with the login page until the token is live.

Characters list — sorting by level, the faction segment, and the art the race
and gender filters carry:

![Character list](docs/img/characters-list.gif)

Character card — walking through its tabs:

![Character card](docs/img/character-card.gif)

## Requirements

- Node.js ≥ 23 and [pnpm](https://pnpm.io) (the exact pnpm is pinned via
  `packageManager`, `corepack enable` is enough; the release CI installs is in
  `.nvmrc`). The floor is what `scripts/*.ts` need — Node strips their types itself,
  so they run without a build step — not what the bundle needs
- a running acore-api with the seeded database, checked out next to this
  repository as `../acore-api` (clone it from
  [github.com/altwazar/acore-api](https://github.com/altwazar/acore-api)) — see
  its README (`make testdb`, `make seed`)
- for re-recording the GIFs: `ffmpeg` on PATH
- optionally, the client's game art in `static/` — see [Game art](#game-art)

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

acore-api requires authorization by default (`API_AUTH_ENABLED=true` with an
`API_AUTH_SECRET` in its `.env`), so the first thing `make dev` shows is the
login form. The seeded test database ships sign-in fixtures — the pair
`TESTUSER` / `passuser` works in the browser (see
`../acore-api/testdata/seed/README.md` for the rest).

## Game art

The list of characters draws a portrait, a class crest and the banner of a
faction per row, the filters draw the same art one step smaller in their
dropdowns, and the equipment tab draws an icon per item. The API sends only
the file stem (`inv_helmet_130`) or the codes behind the art (`BloodElf`, the
class id), the frontend turns it into a path inside the client's MPQ export.
Those files are not part of this repository — the operator unpacks them once
into a `static/` directory next to the checkout (it is gitignored and ~2 GB):

```
static/images/wow/icons/{tiny,small,medium,large}/<name>.{gif,jpg}
    # items, spells, class_<class>, chr_<race>_<gender>_<class>0N, race_<race>_<gender>
static/images/Icon/flags/flag-{alliance,horde}-{small,medium,large}.png
static/images/icons/{male,female}.png
```

In `tiny` the export stores GIFs, in the other three sizes JPEGs: 15, 18, 36
and 56 pixels. The faction banners and the two gender marks are not part of the
export — they are fixed site art, and only the sizes above exist for them (the
export draws faces per race, so there is nothing to show for a gender that has
no race beside it).

The dev server serves `static/` from the site root, so `make dev` shows real
icons without any setup. `make build` never copies them into `dist/`, and the
container does not ship them: nginx reads `/images/` from a read-only mount
(see below). Everything degrades quietly — without the directory, or for a
value the export has no art for, the page draws a blank frame of the same size
and keeps every number and word of the answer. `make preview` serves `dist/`
only, so there the icons are blank.

## Production

Build the static bundle:

```sh
make build               # tsc -b && vite build -> dist/
```

Serve `dist/` with nginx and proxy the API to acore-api —
[`deploy/nginx.conf`](deploy/nginx.conf) is a ready example: it serves the SPA
with an `index.html` fallback (deep links with filters stay valid after a
reload), caches the fingerprinted assets under `/assets/` forever while keeping
`index.html` revalidated, reads the item icons under `/images/` from the
`static/` directory (`root` there is where the MPQ export lives on that host),
and passes `/api` to `http://127.0.0.1:8090`. To deploy:

1. copy `dist/` to the server and point `root` in the config at it (the example
   says `/srv/acore-web/dist` — the path the container image uses; on a plain
   host `/var/www/acore-web/dist` is just as good);
2. adjust `proxy_pass` if acore-api listens elsewhere, and `listen`/
   `server_name` for your host;
3. unpack the game assets and point `root` of the `location /images/` block at
   that directory (see [Game art](#game-art));
4. drop the config into nginx (`/etc/nginx/conf.d/acore-web.conf`),
   then `nginx -t && systemctl reload nginx`.

Same-origin again: the browser never learns a second host, so there is no CORS
to configure anywhere.

To look at the build without nginx, `make preview` serves `dist/` on
http://127.0.0.1:4173 with the same `/api` proxy as the dev server.

## Run with Docker (or podman)

The same nginx setup packaged as an image: `deploy/docker/Dockerfile` builds
the bundle in a node stage and ships it in an nginx stage, so the container
needs no build step on the target host. The game assets are the one thing the
image does not carry — compose mounts `static/` read-only at
`/srv/acore-web/static`, where the config inside looks for `/images/`:

```sh
ACORE_WEB_STATIC=/srv/mpq/acore-web/static make docker-up
```

The default of `ACORE_WEB_STATIC` is the `static/` of this checkout; point it
wherever the export was unpacked. Without the mount the icons answer 404 and the
card draws blank frames — nothing else changes.

```sh
make docker-up     # build the image + podman compose up -d   (docker works too)
make docker-down
```

The web container listens on 8081 and proxies `/api` to `host.containers.internal:8090`,
i.e. an acore-api running on the docker host (`make run` in ../acore-api). Two
caveats when the API is on the host: it must listen on an interface reachable
from the container — an `API_HOST=127.0.0.1` API is not reachable from a bridge
network, set `API_HOST=0.0.0.0` in `../acore-api/.env` — and if 8081 is taken on
the host, pick another port:

```sh
ACORE_WEB_PORT=9090 make docker-up   # the container still listens on 8081 internally
```

To point the proxy at a different API, rebuild with a different upstream (the
compose file reads `API_UPSTREAM` as a build argument):

```sh
API_UPSTREAM=api:8080 make docker-up # an acore-api service in the same compose network
podman build -f deploy/docker/Dockerfile --build-arg API_UPSTREAM=db.example:8090 -t acore-web .
```

### systemd (quadlet)

For autostart at boot, [`deploy/systemd/`](deploy/systemd/) holds a podman
quadlet unit — a `.container`/`.network` pair that systemd turns into a native
service (`acore-web.service` with podman ≥ 5), no compose runtime involved:

```sh
mkdir -p ~/.config/containers/systemd
cp deploy/systemd/acore-web.container deploy/systemd/acore-web.network ~/.config/containers/systemd/
systemctl --user daemon-reload
systemctl --user start acore-web
loginctl enable-linger $USER   # keep it running without an open session
```

As root, drop the same files into `/etc/containers/systemd/` and use
`systemctl start acore-web.service`. The `[Install]` section makes quadlet
enable the unit itself. It uses the image as built — run `make docker-build`
after every update and restart the unit. Before starting, set the left-hand side
of `Volume=` to the directory your MPQ export lives in — the unit mounts it
read-only at `/srv/acore-web/static`, where the config in the image looks for
`/images/`. Quadlet and the compose file manage the same container; pick one.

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
| `make docker-build` | build the `acore-web` container image (podman)            |
| `make docker-up`    | build + `podman compose up -d` (web container on 8081)     |
| `make docker-down`  | stop the compose stack                                    |

The checks CI runs are the same commands, so a pull request can be rehearsed locally:

| Command                | What it does                                             |
| ---------------------- | -------------------------------------------------------- |
| `make test-coverage`   | the same tests, plus the coverage report (a diagnostic)  |
| `make licenses-check`  | runtime dependencies against GPL-2.0-or-later (a gate)   |
| `make licenses-report` | the whole dependency tree, printed, never a gate         |
| `make ci-deps`         | `pnpm install --frozen-lockfile`                         |
| `make ci-build`        | the bundle, then the checks of its artifacts             |
| `make ci-db`           | a seeded MySQL the way acore-api's CI loads one          |
| `make ci-api`          | acore-api built and started on 127.0.0.1:8090            |
| `make ci-contract`     | regenerate `schema.d.ts`, then fail if git did not match |

## Tests

- `make test` — Vitest + Testing Library + MSW; the API is mocked, no backend
  required.
- `make test-e2e` — Playwright against the real stack: a seeded acore-api on
  127.0.0.1:8090 (`make run` in ../acore-api) and a Playwright browser
  (`pnpm exec playwright install chromium`). The vite server is started by
  Playwright itself. A global setup signs in once as `TESTUSER` and every
  spec starts with that session — the login route throttles to 10 attempts a
  minute, so only `e2e/auth.spec.ts` uses the sign-in form.
- `make record-gifs` — drives the same stack through short demo scenes and
  converts the recordings to GIFs with ffmpeg.

## CI

GitHub Actions runs the same commands the Makefile documents (`.github/workflows/`).
Everything there is informational: `main` is not protected and no check is required, so
a red run is a signal to read, not a wall — which is also why no job swallows a failure
with `continue-on-error`.

| Workflow      | When                             | What it runs                                                                |
| ------------- | -------------------------------- | --------------------------------------------------------------------------- |
| `ci.yml`      | every push and pull request      | lint, `tsc -b`, Vitest (+ its coverage report as an artifact); the bundle and the checks of its artifacts; the container image |
|               |                                  | `make ci-contract` and `make test-e2e` against acore-api and a seeded MySQL 8.4 |
| `security.yml`| push/PR and weekly               | `pnpm audit`, and the dependency-license gate of `AGENTS.md`                |
| `upstream.yml`| weekly, and by hand              | the same E2E recipe against `acore-api@main`                                 |

The E2E job needs no new fixtures of its own: it checks `acore-api` out as
`../acore-api` and loads its `testdata/init`, `db/schema` and `testdata/seed` through the
backend's own `make ci-db`, so the rows the specs count live in one place. The API is
started on 127.0.0.1:8090 with authorization on, which is the setup `make dev` talks to
locally; `make ci-db` and `make ci-api` (see `scripts/ci-stack.sh`) run that same recipe
on a laptop. No secrets are involved — the database and the signing key are fixtures of a
throwaway job — and the ~2 GB of `static/` is not fetched either: the specs that read an
icon path answer `/images/` with a one-pixel PNG (`e2e/art.ts`), because what they assert
is the file a component assembled out of the codes, not the bytes behind it.

`acore_api_ref` in `ci.yml` is the backend the contract check and the fixtures come from,
and it is `main` for now. When a run there goes red over a change that is not in the pull
request, the fix is `make api-gen` (and the seed facts of `e2e/` and `src/test/fixtures/`
if the fixtures moved) in that same pull request. `upstream.yml` exists so such a change
is announced by its own scheduled run rather than by somebody's diff.

## License

GPL-2.0-or-later, the full text is in [`LICENSE`](LICENSE).
Copyright (C) 2026 Denis Zhdanov.

The license follows from the material, not from preference: the fixtures in
`src/test/fixtures/` are answers captured from the seeded AzerothCore database
and the `aowow` reference tables (GPL-2.0), and `src/shared/api/schema.d.ts` is
generated from a contract written against those schemas. So the frontend lives
under one license with [acore-api](https://github.com/altwazar/acore-api), not
two.

Material of Blizzard Entertainment is not licensed under this license: item,
spell and talent names and descriptions, icons and the rest of the game data
(including what the demo GIFs above show) belong to Blizzard. The repository
describes a tool on top of a private server's own database, and unpacking the
game client is the operator's own step — see [Game art](#game-art). Blizzard
Entertainment and the AzerothCore team have nothing to do with this project.
