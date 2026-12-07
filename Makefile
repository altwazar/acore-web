# Local development commands. CI does not exist yet; everything runs through this file.
.PHONY: install dev build preview lint typecheck test test-watch test-e2e api-gen record-gifs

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

test-e2e:
	pnpm test:e2e

# Regenerates src/shared/api/schema.d.ts from the acore-api OpenAPI contract.
api-gen:
	pnpm api:gen

# Re-records the README GIFs (docs/img/). Needs the same stack as e2e: seeded
# acore-api plus a running `make dev`, and ffmpeg on PATH.
record-gifs:
	node scripts/record-gifs.ts
