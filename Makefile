# Local development commands. The CI jobs of .github/workflows call the same targets
# (the ci-* ones), so a recipe that works in a workflow works on a laptop too.
# Secrets never appear in this file: the passwords below are the fixtures of the
# throwaway test database of acore-api, not credentials.
.PHONY: install dev build preview lint typecheck test test-watch test-coverage test-e2e \
	api-gen record-gifs licenses-check licenses-report \
	ci-deps ci-build ci-db ci-api ci-stack-down ci-contract \
	docker-build docker-up docker-down

install:
	pnpm install

dev:
	pnpm dev

build:
	pnpm build

preview:
	pnpm preview

lint:
	pnpm lint

typecheck:
	pnpm typecheck

test:
	pnpm test

test-watch:
	pnpm test:watch

# The coverage report is a diagnostic, not a gate: it shows where the tests do not
# reach. The thresholds are absent on purpose (see the coverage block of vite.config.ts).
test-coverage:
	pnpm test:coverage

test-e2e:
	pnpm test:e2e

# Regenerates src/shared/api/schema.d.ts from the acore-api OpenAPI contract.
api-gen:
	pnpm api:gen

# Re-records the README GIFs (docs/img/). Needs the same stack as e2e: seeded
# acore-api plus a running `make dev`, and ffmpeg on PATH.
record-gifs:
	node scripts/record-gifs.ts

# The license rule of AGENTS.md (GPL-2.0-or-later, no GPL-incompatible dependencies)
# checked against what is actually installed. licenses-check gates the runtime tree,
# which is the one banded into dist/; licenses-report prints the whole tree and stays
# advisory, because the dev side carries licenses nobody can remove (eslint is Apache-2.0).
licenses-check:
	pnpm licenses:check

licenses-report:
	pnpm licenses:report

# Docker/podman deployment. podman works out of the box; with docker installed, set
# CONTAINER_TOOL=docker. The image proxies /api to API_UPSTREAM (build arg, default
# host.containers.internal:8090 — the acore-api on the docker host).
CONTAINER_TOOL ?= podman
IMAGE_NAME     ?= acore-web

docker-build:
	@grep -qF 'proxy_pass http://127.0.0.1:8090;' deploy/nginx.conf \
		|| { echo "the sed anchor of deploy/docker/Dockerfile is gone from deploy/nginx.conf - the image would ship the wrong upstream"; exit 1; }
	$(CONTAINER_TOOL) build -f deploy/docker/Dockerfile -t $(IMAGE_NAME) .

docker-up: docker-build
	$(CONTAINER_TOOL) compose -f deploy/docker/docker-compose.yml up -d

docker-down:
	$(CONTAINER_TOOL) compose -f deploy/docker/docker-compose.yml down

# ---------------------------------------------------------------------------
# CI targets (.github/workflows/). They are the plain commands a developer can
# run as well; nothing here needs anything but pnpm, git, curl and make.
# ---------------------------------------------------------------------------

# CI runs the whole build once more and then looks at what came out, so a mistake in
# a generated or forbidden artifact is a failing step instead of a surprise in prod:
#   - src/routeTree.gen.ts is a committed artifact of the router plugin, so the
#     generated file has to be the committed one;
#   - dist/ must not carry the game art (vite is told publicDir=false on build) nor a
#     .env: neither belongs in a bundle that is distributed;
#   - the JS chunk is printed, and a warning marks a jump in size - a tripwire for a
#     dependency pulled into the bundle by accident, not a budget to defend.
BUNDLE_WARN_KB ?= 700

ci-deps:
	pnpm install --frozen-lockfile

ci-build: build
	@if ! git diff --exit-code --quiet src/routeTree.gen.ts; then \
		echo "src/routeTree.gen.ts is not the committed one - run make build and commit it"; \
		git diff --stat src/routeTree.gen.ts; \
		exit 1; \
	fi
	@stray=$$(find dist -name '*.env' -o -path '*images*' -print); \
	if [ -n "$$stray" ]; then \
		echo "dist/ carries files that must not be shipped:"; echo "$$stray"; exit 1; \
	fi
	@size=$$(du -k dist/assets/*.js | sort -n | tail -1 | cut -f1); \
	echo "largest JS asset: $${size} KB"; \
	if [ "$$size" -gt $(BUNDLE_WARN_KB) ]; then \
		echo "warning: the chunk is over $(BUNDLE_WARN_KB) KB - check whether a dependency came into the bundle"; \
	fi

# The backend the E2E specs and make api-gen need, brought up the way the backend's own
# CI does it: see scripts/ci-stack.sh for the variables and what each step loads.
ci-db:
	./scripts/ci-stack.sh db

ci-api:
	./scripts/ci-stack.sh api

ci-stack-down:
	./scripts/ci-stack.sh down

# Drift of the committed contract against ../acore-api/openapi.yaml: schema.d.ts is a
# generated file, so what is in git has to be what the generator produces. This is the
# only check that catches a contract change in the backend - the zod schemas are compared
# with the generated types by type-level tests, which cannot see the yaml itself.
ci-contract: api-gen
	@if ! git diff --exit-code --quiet src/shared/api/schema.d.ts; then \
		echo "src/shared/api/schema.d.ts is behind ../acore-api/openapi.yaml - run make api-gen and commit it"; \
		git diff --stat src/shared/api/schema.d.ts; \
		exit 1; \
	fi
