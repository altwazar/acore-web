# Local development commands. CI does not exist yet; everything runs through this file.
.PHONY: install dev build preview lint typecheck test test-watch test-e2e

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
