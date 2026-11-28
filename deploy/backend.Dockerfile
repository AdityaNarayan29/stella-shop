# Medusa backend + admin image for Azure Container Apps.
# Build context: the repo root (deploy/azure-deploy.sh sends `git archive HEAD`).
# Only the backend and contracts are installed, so the private @hire-stella/ui package is never fetched.

FROM node:24-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
# .npmrc interpolates NPM_TOKEN; the backend graph never touches npm.pkg.github.com, so a placeholder is enough.
ENV NPM_TOKEN=unused CI=true
COPY . .
# The storefront depends on the private @hire-stella/ui; the backend image never needs it.
RUN rm -rf apps/storefront
RUN pnpm install --frozen-lockfile --trust-lockfile --filter "@stella-shop/backend..."
RUN pnpm --filter @stella-shop/contracts build

# medusa-config.ts reads env at build time. MEDUSA_BACKEND_URL is baked into the admin bundle;
# the rest are placeholders that the running container overrides.
ARG MEDUSA_BACKEND_URL
ENV MEDUSA_BACKEND_URL=${MEDUSA_BACKEND_URL} \
    DATABASE_URL=postgres://build:build@localhost:5432/build \
    REDIS_URL=redis://localhost:6379 LOCKING_REDIS_URL=redis://localhost:6379 \
    STORE_CORS=x ADMIN_CORS=x AUTH_CORS=x JWT_SECRET=x COOKIE_SECRET=x JWT_EXPIRES_IN=7d \
    MEDIA_BASE_URL=${MEDUSA_BACKEND_URL}/static
RUN cd apps/backend && pnpm exec medusa build

FROM node:24-bookworm-slim
ENV NODE_ENV=production PORT=9000
# The built server lives inside apps/backend, so Node resolves dependencies from the workspace node_modules
# above it, and src/lib/repo-root.ts finds /repo/pnpm-workspace.yaml as in development.
COPY --from=build /repo /repo
WORKDIR /repo/apps/backend/.medusa/server
RUN mkdir -p static
EXPOSE 9000
CMD ["/repo/apps/backend/node_modules/.bin/medusa", "start"]
