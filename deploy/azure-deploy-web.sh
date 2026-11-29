#!/usr/bin/env bash
# Deploys the Next.js storefront to Azure Container Apps next to the backend from deploy/azure-deploy.sh
# (run that first). Re-runnable. Builds from `git archive HEAD`, so commit before deploying.
#
#   NPM_TOKEN=<token with read:packages> deploy/azure-deploy-web.sh
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
say() { printf '\n▸ %s\n' "$*"; }
exists() { "$@" >/dev/null 2>&1; }

: "${NPM_TOKEN:?set NPM_TOKEN to a GitHub token that can read @hire-stella/ui}"
STATE=deploy/.env.azure
# shellcheck disable=SC1090
source "$STATE"
RG="${RG:-rg-stella-shop}"
LOCATION="${LOCATION:-westeurope}"
ACR="acrstellashop${SUFFIX}"
ENVIRONMENT=cae-stella-shop
API=ca-stella-api
WEB=ca-stella-web
MEDUSA_ADMIN_EMAIL="${MEDUSA_ADMIN_EMAIL:-admin@stella.shop}"
TAG="$(git rev-parse --short HEAD)-$(date +%Y%m%d%H%M%S)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

DOMAIN="$(az containerapp env show -g "$RG" -n "$ENVIRONMENT" --query properties.defaultDomain -o tsv)"
API_URL="https://${API}.${DOMAIN}"
WEB_URL="https://${WEB}.${DOMAIN}"

say "Checking the API at $API_URL"
curl -fsS "$API_URL/health" >/dev/null || { echo "API is not healthy; run deploy/azure-deploy.sh first" >&2; exit 1; }

say "Reading the publishable key through the Admin API"
ADMIN_TOKEN="$(curl -fsS -X POST "$API_URL/auth/user/emailpass" -H 'content-type: application/json' \
  -d "{\"email\":\"$MEDUSA_ADMIN_EMAIL\",\"password\":\"$MEDUSA_ADMIN_PASSWORD\"}" | jq -r .token)"
# Medusa also creates a "Default Publishable API Key" bound to the empty default sales channel; the seed's key is
# the one linked to the "Stella Storefront" channel, so pick it by title.
PUBLISHABLE_KEY="$(curl -fsS "$API_URL/admin/api-keys?type=publishable&limit=50" \
  -H "authorization: Bearer $ADMIN_TOKEN" \
  | jq -r '[.api_keys[] | select(.title == "Stella Storefront" and .revoked_at == null)][0].token')"
[ -n "$PUBLISHABLE_KEY" ] && [ "$PUBLISHABLE_KEY" != null ] || { echo "no publishable key found" >&2; exit 1; }

say "Building stella-web:$TAG"
git archive HEAD | tar -x -C "$WORK"
az acr build -r "$ACR" -t "stella-web:$TAG" -f "$WORK/deploy/storefront.Dockerfile" \
  --secret-build-arg "NPM_TOKEN=$NPM_TOKEN" \
  --build-arg "MEDUSA_BACKEND_URL=$API_URL" \
  --build-arg "MEDUSA_PUBLISHABLE_KEY=$PUBLISHABLE_KEY" \
  --build-arg "STOREFRONT_URL=$WEB_URL" \
  --build-arg "MEDIA_HOSTS=${API}.${DOMAIN}" \
  "$WORK" -o none
ACR_SERVER="$(az acr show -g "$RG" -n "$ACR" --query loginServer -o tsv)"
ACR_PASSWORD="$(az acr credential show -n "$ACR" --query 'passwords[0].value' -o tsv)"
IMAGE="$ACR_SERVER/stella-web:$TAG"

SECRETS=("proxy-secret=$STOREFRONT_PROXY_SECRET" "publishable-key=$PUBLISHABLE_KEY")
ENV_VARS=(
  "NODE_ENV=production" "PORT=3000"
  "MEDUSA_BACKEND_URL=$API_URL" "MEDUSA_PUBLISHABLE_KEY=secretref:publishable-key"
  "STOREFRONT_URL=$WEB_URL" "MEDIA_HOSTS=${API}.${DOMAIN}"
  "STOREFRONT_PROXY_SECRET=secretref:proxy-secret"
)
# Optional card payments: the publishable key is public by design, so a plain env var is fine.
[ -n "${STRIPE_PUBLISHABLE_KEY:-}" ] && ENV_VARS+=("STRIPE_PUBLISHABLE_KEY=$STRIPE_PUBLISHABLE_KEY")
say "Storefront $WEB"
if exists az containerapp show -g "$RG" -n "$WEB"; then
  az containerapp secret set -g "$RG" -n "$WEB" --secrets "${SECRETS[@]}" -o none
  az containerapp update -g "$RG" -n "$WEB" --image "$IMAGE" --set-env-vars "${ENV_VARS[@]}" -o none
else
  az containerapp create -g "$RG" -n "$WEB" --environment "$ENVIRONMENT" --image "$IMAGE" \
    --registry-server "$ACR_SERVER" --registry-username "$ACR" --registry-password "$ACR_PASSWORD" \
    --ingress external --target-port 3000 --min-replicas 1 --max-replicas 2 --cpu 0.5 --memory 1Gi \
    --secrets "${SECRETS[@]}" --env-vars "${ENV_VARS[@]}" -o none
fi

say "Allowing the storefront origin on the API"
az containerapp update -g "$RG" -n "$API" \
  --set-env-vars "STORE_CORS=${API_URL},${WEB_URL}" "AUTH_CORS=${API_URL},${WEB_URL}" -o none

say "Done"
echo "Storefront  $WEB_URL"
echo "API         $API_URL"
echo "Admin       $API_URL/app"
