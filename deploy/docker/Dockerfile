# acore-web: the character browser frontend as a self-contained nginx image.
# Multi-stage: the bundle is built here, so the image needs no volumes and no
# build step on the target host. nginx serves dist/ and proxies /api to
# API_UPSTREAM — override it per deployment with --build-arg:
#
#   podman build -f deploy/docker/Dockerfile -t acore-web .
#   podman build -f deploy/docker/Dockerfile --build-arg API_UPSTREAM=api:8080 -t acore-web .
#   (upstream forms: host.containers.internal:8090 for an API on the docker
#    host, <compose-service>:<port> for an API inside the same compose network)

FROM docker.io/library/node:24-alpine AS build
WORKDIR /app

# Install dependencies from the lockfile first to keep this layer cached.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile

COPY tsconfig.json tsconfig.app.json tsconfig.node.json ./
COPY vite.config.ts eslint.config.js playwright.config.ts index.html ./
COPY e2e ./e2e
COPY scripts ./scripts
COPY src ./src
# tsc -b && vite build (same as `make build`); tsc also typechecks the bundle,
# so the files tsconfig.node.json includes (e2e/, scripts/) must be present.
RUN pnpm build

FROM docker.io/library/nginx:1.29-alpine

# The API acore-web is deployed next to. The default points at the docker
# host's 8090 (podman resolves host.containers.internal natively, docker via
# extra_hosts in docker-compose.yml). The literal below is also the sed anchor
# of the next RUN, so it must match nginx.conf exactly.
ARG API_UPSTREAM=host.containers.internal:8090

COPY deploy/docker/nginx.conf /etc/nginx/conf.d/default.conf
RUN sed -i "s|proxy_pass http://127\\.0\\.0\\.1:8090;|proxy_pass http://${API_UPSTREAM};|" \
    /etc/nginx/conf.d/default.conf

COPY --from=build /app/dist /srv/acore-web/dist

EXPOSE 8081
