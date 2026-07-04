#!/usr/bin/env bash
# INF-TERRA-02/03 — populate AWS SM values for terra-os staging ESO (no values in git).
set -euo pipefail

AWS_REGION="${AWS_REGION:-af-south-1}"
PREFIX="terraos/staging"
GH_USER="${GH_USER:-$(gh api user -q .login 2>/dev/null || true)}"

if [[ -z "${GH_USER}" ]]; then
  echo "ERROR: gh CLI login required for GHCR token"
  exit 1
fi

put_json() {
  local name="$1"
  local json="$2"
  if aws secretsmanager describe-secret --secret-id "${name}" --region "${AWS_REGION}" &>/dev/null; then
    aws secretsmanager put-secret-value \
      --secret-id "${name}" \
      --region "${AWS_REGION}" \
      --secret-string "${json}" >/dev/null
    echo "OK put-secret-value ${name}"
  else
    aws secretsmanager create-secret \
      --name "${name}" \
      --region "${AWS_REGION}" \
      --secret-string "${json}" >/dev/null
    echo "OK create-secret ${name}"
  fi
}

echo "==> GHCR pull token"
TOKEN="$(gh auth token)"
AUTH="$(printf '%s:%s' "${GH_USER}" "${TOKEN}" | base64 | tr -d '\n')"
DOCKER_CFG="$(jq -nc --arg auth "${AUTH}" '{"auths":{"ghcr.io":{"auth":$auth}}}')"
GHCR_JSON="$(jq -nc --argjson cfg "${DOCKER_CFG}" '{dockerconfigjson: $cfg}')"
put_json "${PREFIX}/ghcr-pull-token" "${GHCR_JSON}"

DB_ID="${TERRAOS_DB_ID:-gtcx-staging-operational}"
RDS_DB="${TERRAOS_RDS_DB:-terraos}"
REDIS_HOST="${TERRAOS_REDIS_HOST:-redis-staging.gtcx-staging.svc.cluster.local}"
REDIS_PASS="${TERRAOS_REDIS_PASSWORD:-}"

RDS_JSON="$(aws rds describe-db-instances \
  --db-instance-identifier "${DB_ID}" \
  --region "${AWS_REGION}" \
  --query 'DBInstances[0].{host:Endpoint.Address,port:Endpoint.Port,secret:MasterUserSecret.SecretArn}' \
  --output json)"
RDS_HOST="$(echo "${RDS_JSON}" | jq -r '.host')"
RDS_PORT="$(echo "${RDS_JSON}" | jq -r '.port')"
SM_ARN="$(echo "${RDS_JSON}" | jq -r '.secret')"
CREDS="$(aws secretsmanager get-secret-value \
  --secret-id "${SM_ARN}" \
  --region "${AWS_REGION}" \
  --query SecretString \
  --output text)"
RDS_USER="$(echo "${CREDS}" | jq -r '.username')"
RDS_PASS="$(echo "${CREDS}" | jq -r '.password')"
DATABASE_URL="$(RDS_USER="${RDS_USER}" RDS_PASS="${RDS_PASS}" RDS_HOST="${RDS_HOST}" RDS_PORT="${RDS_PORT}" RDS_DB="${RDS_DB}" python3 - <<'PY'
import os, urllib.parse
user = os.environ["RDS_USER"]
password = urllib.parse.quote(os.environ["RDS_PASS"], safe="")
host = os.environ["RDS_HOST"]
port = os.environ["RDS_PORT"]
db = os.environ["RDS_DB"]
print(f"postgresql://{user}:{password}@{host}:{port}/{db}?sslmode=require")
PY
)"

echo "==> RDS bundle (source: ${DB_ID}; override DB via TERRAOS_RDS_DB)"
put_json "${PREFIX}/rds" "$(jq -nc \
  --arg url "${DATABASE_URL}" \
  --arg password "${RDS_PASS}" \
  '{url: $url, password: $password}')"

echo "==> Redis bundle (override via TERRAOS_REDIS_HOST / TERRAOS_REDIS_PASSWORD)"
put_json "${PREFIX}/redis" "$(jq -nc \
  --arg url "redis://:${REDIS_PASS}@${REDIS_HOST}:6379/0" \
  --arg password "${REDIS_PASS}" \
  '{url: $url, password: $password}')"

echo "Done. Apply ESO manifests: kubectl apply -f deploy/infra/k8s/external-secrets/ (terra-os repo)"
