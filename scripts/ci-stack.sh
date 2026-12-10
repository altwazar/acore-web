#!/usr/bin/env bash
# Brings up the backend the E2E suite talks to: a seeded MySQL, then acore-api on
# 127.0.0.1:8090. This is the recipe of .github/workflows/_e2e-stack.yml, kept in a
# script so the workflow stays short and the same steps run on a developer machine.
#
# Nothing here reimplements the backend's CI plumbing: the schemas, db/schema and the
# seed fixtures are loaded by `make ci-db` of acore-api itself, so the fixtures stay in
# one place (its testdata/seed, the source of the numbers our specs assert).
#
#   scripts/ci-stack.sh prepare   # clone acore-api next to this repo when it is missing
#   scripts/ci-stack.sh db        # init + db/schema + testdata/seed into a fresh database
#   scripts/ci-stack.sh api       # build the API, start it on API_PORT, wait for /readyz
#   scripts/ci-stack.sh up        # prepare + db + api
#   scripts/ci-stack.sh down      # stop the API this script started
#   scripts/ci-stack.sh logs      # the API log (CI cats it when a step failed)
#
# Variables (all optional except CI_DB_ROOT_PASSWORD for a run that loads the database):
#   ACORE_API_URL/ACORE_API_REF/ACORE_API_DIR   where to get the backend and where it lives
#   CI_DB_HOST/CI_DB_PORT                       address of the MySQL (3306 = the CI service)
#   CI_DB_USER/CI_DB_PASSWORD/CI_DB_ROOT_PASSWORD
#                                               the fixture pair of acore-api's testdata/init;
#                                               a throwaway database, never a real one
#   DB_HOST/DB_PORT/DB_USER/DB_PASSWORD         what the API connects with (default: CI_DB_*)
#   API_HOST/API_PORT                           listen address (8090 = what vite proxies to)
#   API_AUTH_SECRET                             a fixture signing key, see the note below
#
# Authorization stays on: without it half of the specs would test an app that is not the
# deployed one, and global-setup.ts signs in through the real token route. The key signs
# tokens in a throwaway process, so it is a test value, not a secret - a production key is
# generated (openssl rand -base64 32) and lives in the .env of that deployment.
#
# The database is expected to be empty: the seed fixtures pin their own ids, so loading
# them twice reports a duplicate key (see acore-api/scripts/seed.sh).
set -euo pipefail

API_URL=${ACORE_API_URL:-https://github.com/altwazar/acore-api.git}
API_REF=${ACORE_API_REF:-main}
API_DIR=${ACORE_API_DIR:-../acore-api}

DB_HOST=${CI_DB_HOST:-127.0.0.1}
DB_PORT=${CI_DB_PORT:-3306}
DB_USER=${CI_DB_USER:-acore}
DB_PASSWORD=${CI_DB_PASSWORD:-acore}
CI_DB_ROOT_PASSWORD=${CI_DB_ROOT_PASSWORD:-acore}

API_HOST=${API_HOST:-127.0.0.1}
API_PORT=${API_PORT:-8090}
API_AUTH_SECRET=${API_AUTH_SECRET:-ci-only-signing-key-of-at-least-32-bytes-0123456789}

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
# Not under test-results/: Playwright empties that directory when a run starts, and the
# log of the process it is testing would disappear from under the failure step that wants
# to print it.
STATE_DIR=${CI_STACK_STATE:-$ROOT/.ci-stack}
API_LOG=${API_LOG:-$STATE_DIR/api.log}
API_PID=${API_PID:-$STATE_DIR/api.pid}

log() { echo "ci-stack: $*" >&2; }

# The backend checkout the local commands of this repository expect as ../acore-api
# (make api-gen reads its openapi.yaml). CI clones it explicitly; locally it is usually
# already there, and then its own working tree is left exactly as it is.
prepare() {
  if [ -d "$API_DIR/.git" ]; then
    log "acore-api is already at $(CDPATH= cd -- "$API_DIR" && pwd) - a working copy, its checkout is left alone"
    return
  fi
  log "cloning $API_URL ($API_REF) into $API_DIR"
  git clone --depth 1 --branch "$API_REF" "$API_URL" "$API_DIR"
}

# The whole load is acore-api's own target: testdata/init, db/schema, testdata/seed, and
# its checks that every table of the snapshot arrived and that the SELECT-only user reads
# the fixtures. It waits for MySQL itself, so a service container that is still running
# its entrypoint is not a race.
db() {
  log "loading the database $DB_HOST:$DB_PORT (make -C $API_DIR ci-db)"
  CI_DB_HOST=$DB_HOST CI_DB_PORT=$DB_PORT CI_DB_USER=$DB_USER CI_DB_PASSWORD=$DB_PASSWORD \
    CI_DB_ROOT_PASSWORD="$CI_DB_ROOT_PASSWORD" \
    make -C "$API_DIR" ci-db
}

# The API is started detached and stays up for the steps that follow: Playwright drives
# the vite dev server, whose /api proxy points at this port.
api() {
  log "building the API (make -C $API_DIR build)"
  make -C "$API_DIR" build

  mkdir -p "$STATE_DIR"
  log "starting $API_DIR/bin/api on $API_HOST:$API_PORT, log at $API_LOG"
  API_HOST=$API_HOST API_PORT=$API_PORT API_DEV=false API_LOG_FORMAT=text \
    API_AUTH_ENABLED=true API_AUTH_SECRET="$API_AUTH_SECRET" \
    DB_HOST=$DB_HOST DB_PORT=$DB_PORT DB_USER=$DB_USER DB_PASSWORD=$DB_PASSWORD \
    nohup "$API_DIR/bin/api" >"$API_LOG" 2>&1 &
  echo $! >"$API_PID"

  # /readyz PINGs the database and checks the five schemas, so a 200 here means the whole
  # wire is up and the specs are not racing a process that cannot answer yet.
  local left=120
  while [ $left -gt 0 ]; do
    if curl -fsS -m 2 "http://$API_HOST:$API_PORT/readyz" >/dev/null 2>&1; then
      log "API is ready: http://$API_HOST:$API_PORT"
      return 0
    fi
    sleep 2
    left=$((left - 2))
  done
  log "the API never answered /readyz within 120s:"
  tail -40 "$API_LOG" >&2 || true
  return 1
}

down() {
  if [ -f "$API_PID" ] && kill "$(cat "$API_PID")" 2>/dev/null; then
    log "the API stopped"
  else
    log "no API of this script is running"
  fi
  rm -f "$API_PID"
}

case ${1:-up} in
  prepare) prepare ;;
  db)      prepare; db ;;
  api)     api ;;
  up)      prepare; db; api ;;
  down)    down ;;
  logs)    if [ -f "$API_LOG" ]; then cat "$API_LOG"; else
             echo "no API log at $API_LOG - the API of this script never started" >&2
             exit 1
           fi ;;
  *)       echo "usage: $0 {prepare|db|api|up|down|logs}" >&2; exit 2 ;;
esac
