#!/usr/bin/env bash
# Deploys the Medusa backend (API + admin) to Azure Container Apps. Create-only and re-runnable:
# existing resources are kept, generated secrets live in the git-ignored deploy/.env.azure and never rotate.
#
#   deploy/azure-deploy.sh            build HEAD, deploy the API, run migrations + seed + admin user
#   SKIP_SETUP=1 deploy/azure-deploy.sh   deploy only (no migration/seed job run)
#   STOREFRONT_URL=https://… deploy/azure-deploy.sh   allow that storefront origin in CORS
#
# Builds from `git archive HEAD`, so commit before deploying.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

say() { printf '\n▸ %s\n' "$*"; }
exists() { "$@" >/dev/null 2>&1; }

RG="${RG:-rg-stella-shop}"
LOCATION="${LOCATION:-westeurope}"
STATE=deploy/.env.azure
touch "$STATE"
# shellcheck disable=SC1090
source "$STATE"
gen() { openssl rand -hex "${1:-24}"; }
keep() { # keep NAME VALUE: persist a generated value once
  if ! grep -q "^$1=" "$STATE"; then printf '%s=%s\n' "$1" "$2" >>"$STATE"; export "$1=$2"; fi
}
keep SUFFIX "$(gen 2)"
keep PG_ADMIN_PASSWORD "$(gen 20)"
keep JWT_SECRET "$(gen 32)"
keep COOKIE_SECRET "$(gen 32)"
keep STOREFRONT_PROXY_SECRET "$(gen 32)"
keep MEDUSA_ADMIN_PASSWORD "$(gen 12)"
# shellcheck disable=SC1090
source "$STATE"

ACR="acrstellashop${SUFFIX}"
PG="${PG_NAME:-psql-stella-shop-we-${SUFFIX}}"
PG_ADMIN=stellaadmin
PG_DB=stella_shop
STORAGE="ststellashop${SUFFIX}"
SHARE=static
ENVIRONMENT=cae-stella-shop
REDIS=ca-stella-redis
API=ca-stella-api
JOB=job-stella-setup
MEDUSA_ADMIN_EMAIL="${MEDUSA_ADMIN_EMAIL:-admin@stella.shop}"
TAG="$(git rev-parse --short HEAD)-$(date +%Y%m%d%H%M%S)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

say "Subscription: $(az account show --query name -o tsv) · $RG · $LOCATION"
exists az group show -n "$RG" || az group create -n "$RG" -l "$LOCATION" -o none

say "Container registry $ACR"
exists az acr show -g "$RG" -n "$ACR" || az acr create -g "$RG" -n "$ACR" --sku Basic --admin-enabled true -o none

say "Postgres $PG"
if ! exists az postgres flexible-server show -g "$RG" -n "$PG"; then
  az postgres flexible-server create -g "$RG" -n "$PG" -l "$LOCATION" \
    --tier "${PG_TIER:-Burstable}" --sku-name "${PG_SKU:-Standard_B1ms}" --storage-size 32 --version "${PG_VERSION:-16}" \
    --admin-user "$PG_ADMIN" --admin-password "$PG_ADMIN_PASSWORD" \
    --public-access 0.0.0.0 --yes -o none
fi
exists az postgres flexible-server db show -g "$RG" -s "$PG" -n "$PG_DB" \
  || az postgres flexible-server db create -g "$RG" -s "$PG" -n "$PG_DB" -o none
PG_HOST="$(az postgres flexible-server show -g "$RG" -n "$PG" --query fullyQualifiedDomainName -o tsv)"
DATABASE_URL="postgres://${PG_ADMIN}:${PG_ADMIN_PASSWORD}@${PG_HOST}:5432/${PG_DB}?sslmode=require"

say "Storage $STORAGE (file share for uploaded product images)"
exists az storage account show -g "$RG" -n "$STORAGE" \
  || az storage account create -g "$RG" -n "$STORAGE" -l "$LOCATION" --sku Standard_LRS --kind StorageV2 \
       --min-tls-version TLS1_2 --allow-blob-public-access false -o none
STORAGE_KEY="$(az storage account keys list -g "$RG" -n "$STORAGE" --query '[0].value' -o tsv)"
exists az storage share-rm show -g "$RG" --storage-account "$STORAGE" -n "$SHARE" \
  || az storage share-rm create -g "$RG" --storage-account "$STORAGE" -n "$SHARE" --quota 5 -o none

say "Container Apps environment $ENVIRONMENT"
exists az containerapp env show -g "$RG" -n "$ENVIRONMENT" \
  || az containerapp env create -g "$RG" -n "$ENVIRONMENT" -l "$LOCATION" -o none
ENV_ID="$(az containerapp env show -g "$RG" -n "$ENVIRONMENT" --query id -o tsv)"
DOMAIN="$(az containerapp env show -g "$RG" -n "$ENVIRONMENT" --query properties.defaultDomain -o tsv)"
az containerapp env storage set -g "$RG" -n "$ENVIRONMENT" --storage-name static \
  --azure-file-account-name "$STORAGE" --azure-file-account-key "$STORAGE_KEY" \
  --azure-file-share-name "$SHARE" --access-mode ReadWrite -o none

say "Redis $REDIS"
exists az containerapp show -g "$RG" -n "$REDIS" \
  || az containerapp create -g "$RG" -n "$REDIS" --environment "$ENVIRONMENT" \
       --image docker.io/library/redis:7-alpine --ingress internal --transport tcp \
       --target-port 6379 --exposed-port 6379 --min-replicas 1 --max-replicas 1 \
       --cpu 0.25 --memory 0.5Gi -o none
REDIS_URL="redis://${REDIS}:6379"

API_URL="https://${API}.${DOMAIN}"
ORIGINS="${API_URL}${STOREFRONT_URL:+,${STOREFRONT_URL}}"

say "Building stella-api:$TAG (MEDUSA_BACKEND_URL=$API_URL)"
git archive HEAD | tar -x -C "$WORK"
az acr build -r "$ACR" -t "stella-api:$TAG" -f "$WORK/deploy/backend.Dockerfile" \
  --build-arg "MEDUSA_BACKEND_URL=$API_URL" "$WORK" -o none
ACR_SERVER="$(az acr show -g "$RG" -n "$ACR" --query loginServer -o tsv)"
ACR_PASSWORD="$(az acr credential show -n "$ACR" --query 'passwords[0].value' -o tsv)"
IMAGE="$ACR_SERVER/stella-api:$TAG"

# Shared pieces of the app and job specs (YAML is the only way to mount the Azure Files volume).
secrets_yaml() {
  cat <<YAML
    - { name: acr-password, value: "$ACR_PASSWORD" }
    - { name: database-url, value: "$DATABASE_URL" }
    - { name: jwt-secret, value: "$JWT_SECRET" }
    - { name: cookie-secret, value: "$COOKIE_SECRET" }
    - { name: proxy-secret, value: "$STOREFRONT_PROXY_SECRET" }
    - { name: admin-password, value: "$MEDUSA_ADMIN_PASSWORD" }
YAML
  # Optional card payments: only when STRIPE_API_KEY is in deploy/.env.azure (Azure rejects empty secrets).
  [ -n "${STRIPE_API_KEY:-}" ] && echo "    - { name: stripe-api-key, value: \"$STRIPE_API_KEY\" }"
  [ -n "${STRIPE_WEBHOOK_SECRET:-}" ] && echo "    - { name: stripe-webhook-secret, value: \"$STRIPE_WEBHOOK_SECRET\" }"
  return 0
}
env_yaml() {
  cat <<YAML
        - { name: NODE_ENV, value: production }
        - { name: PORT, value: "9000" }
        - { name: DATABASE_URL, secretRef: database-url }
        - { name: REDIS_URL, value: "$REDIS_URL" }
        - { name: LOCKING_REDIS_URL, value: "$REDIS_URL" }
        - { name: JWT_SECRET, secretRef: jwt-secret }
        - { name: JWT_EXPIRES_IN, value: 7d }
        - { name: COOKIE_SECRET, secretRef: cookie-secret }
        - { name: STORE_CORS, value: "$ORIGINS" }
        - { name: ADMIN_CORS, value: "$API_URL" }
        - { name: AUTH_CORS, value: "$ORIGINS" }
        - { name: MEDUSA_BACKEND_URL, value: "$API_URL" }
        - { name: MEDIA_BASE_URL, value: "$API_URL/static" }
        - { name: STOREFRONT_PROXY_SECRET, secretRef: proxy-secret }
        - { name: AUTH_RATE_LIMIT_MAX, value: "10" }
        - { name: AUTH_RATE_LIMIT_WINDOW_SECONDS, value: "600" }
        - { name: MEDUSA_WORKER_MODE, value: shared }
        - { name: SEED_MODE, value: full }
        - { name: MEDUSA_ADMIN_EMAIL, value: "$MEDUSA_ADMIN_EMAIL" }
        - { name: MEDUSA_ADMIN_PASSWORD, secretRef: admin-password }
YAML
  [ -n "${STRIPE_API_KEY:-}" ] && echo "        - { name: STRIPE_API_KEY, secretRef: stripe-api-key }"
  [ -n "${STRIPE_WEBHOOK_SECRET:-}" ] && echo "        - { name: STRIPE_WEBHOOK_SECRET, secretRef: stripe-webhook-secret }"
  return 0
}

say "Setup job $JOB (migrate, seed, admin user)"
cat >"$WORK/job.yaml" <<YAML
location: $LOCATION
properties:
  environmentId: $ENV_ID
  configuration:
    triggerType: Manual
    replicaTimeout: 1800
    replicaRetryLimit: 0
    manualTriggerConfig: { parallelism: 1, replicaCompletionCount: 1 }
    registries:
    - { server: $ACR_SERVER, username: $ACR, passwordSecretRef: acr-password }
    secrets:
$(secrets_yaml)
  template:
    containers:
    - name: setup
      image: $IMAGE
      command: ["sh", "-c"]
      args: ["/repo/apps/backend/node_modules/.bin/medusa db:migrate && /repo/apps/backend/node_modules/.bin/medusa exec ./src/scripts/seed.js && (/repo/apps/backend/node_modules/.bin/medusa user -e \"\$MEDUSA_ADMIN_EMAIL\" -p \"\$MEDUSA_ADMIN_PASSWORD\" || echo 'admin user exists')"]
      resources: { cpu: 1.0, memory: 2Gi }
      env:
$(env_yaml)
      volumeMounts:
      - { volumeName: static, mountPath: /repo/apps/backend/.medusa/server/static }
    volumes:
    - { name: static, storageType: AzureFile, storageName: static }
YAML
if exists az containerapp job show -g "$RG" -n "$JOB"; then
  az containerapp job update -g "$RG" -n "$JOB" --yaml "$WORK/job.yaml" -o none
else
  az containerapp job create -g "$RG" -n "$JOB" --yaml "$WORK/job.yaml" -o none
fi
if [ "${SKIP_SETUP:-0}" != 1 ]; then
  EXEC="$(az containerapp job start -g "$RG" -n "$JOB" --query name -o tsv)"
  say "Waiting for $EXEC"
  for _ in $(seq 1 120); do
    STATUS="$(az containerapp job execution show -g "$RG" -n "$JOB" --job-execution-name "$EXEC" --query properties.status -o tsv)"
    case "$STATUS" in Succeeded) break ;; Failed|Stopped) echo "setup job $STATUS; see: az containerapp job logs show -g $RG -n $JOB --execution $EXEC --container setup" >&2; exit 1 ;; esac
    sleep 10
  done
  [ "$STATUS" = Succeeded ] || { echo "setup job still $STATUS after 20 min" >&2; exit 1; }
fi

say "API $API"
cat >"$WORK/api.yaml" <<YAML
location: $LOCATION
properties:
  managedEnvironmentId: $ENV_ID
  configuration:
    activeRevisionsMode: Single
    ingress: { external: true, targetPort: 9000, transport: auto, allowInsecure: false }
    registries:
    - { server: $ACR_SERVER, username: $ACR, passwordSecretRef: acr-password }
    secrets:
$(secrets_yaml)
  template:
    containers:
    - name: api
      image: $IMAGE
      resources: { cpu: 0.5, memory: 1Gi }
      env:
$(env_yaml)
      volumeMounts:
      - { volumeName: static, mountPath: /repo/apps/backend/.medusa/server/static }
      probes:
      - { type: Startup, httpGet: { path: /health, port: 9000 }, initialDelaySeconds: 10, periodSeconds: 10, failureThreshold: 30 }
      - { type: Liveness, httpGet: { path: /health, port: 9000 }, periodSeconds: 30 }
    scale: { minReplicas: 1, maxReplicas: 1 }
    volumes:
    - { name: static, storageType: AzureFile, storageName: static }
YAML
if exists az containerapp show -g "$RG" -n "$API"; then
  az containerapp update -g "$RG" -n "$API" --yaml "$WORK/api.yaml" -o none
else
  az containerapp create -g "$RG" -n "$API" --yaml "$WORK/api.yaml" -o none
fi

say "Done"
echo "API      $API_URL   (health: $API_URL/health)"
echo "Admin    $API_URL/app   ($MEDUSA_ADMIN_EMAIL, password in $STATE)"
echo "Media    $API_URL/static"
