# Next.js storefront image for Azure Container Apps. Build context: the repo root (`git archive HEAD`).
# Needs the live backend at build time (pages fetch catalog data) and a token that can read @hire-stella/ui.

FROM node:24-bookworm-slim AS build
WORKDIR /repo
RUN corepack enable
COPY . .
ARG NPM_TOKEN
# pnpm 11 ignores env placeholders in a project .npmrc, so the token goes into a user-level .npmrc that is
# deleted in the same layer. Only the final stage is pushed; it never contains the token.
RUN printf '@hire-stella:registry=https://npm.pkg.github.com\n//npm.pkg.github.com/:_authToken=%s\n' "$NPM_TOKEN" > /root/.npmrc \
 && CI=true pnpm install --frozen-lockfile --filter "@stella-shop/storefront..." \
 && rm -f /root/.npmrc
RUN pnpm --filter @stella-shop/contracts build

ARG MEDUSA_BACKEND_URL
ARG MEDUSA_PUBLISHABLE_KEY
ARG STOREFRONT_URL
ARG MEDIA_HOSTS
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 \
    MEDUSA_BACKEND_URL=${MEDUSA_BACKEND_URL} MEDUSA_PUBLISHABLE_KEY=${MEDUSA_PUBLISHABLE_KEY} \
    STOREFRONT_URL=${STOREFRONT_URL} MEDIA_HOSTS=${MEDIA_HOSTS}
RUN cd apps/storefront && pnpm exec next build

FROM node:24-bookworm-slim
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=3000
COPY --from=build /repo /repo
WORKDIR /repo/apps/storefront
EXPOSE 3000
CMD ["sh", "-c", "exec node_modules/.bin/next start -p ${PORT}"]
