#!/usr/bin/env bash
# cost-orphan-sweep — read-only FinOps waste + ephemeral-TTL reporter.
# Reports (and, only with --delete, removes) billable waste:
#   - unattached EBS volumes (status=available)
#   - unassociated Elastic IPs
#   - ephemeral resources past their gtcx:ttl-delete-after tag (the DR-drill fix:
#     tag temp resources at creation; this sweep tears them down independently of
#     the caller staying alive — no inline trap that can be interrupted).
# Default is REPORT-ONLY. Deletion requires explicit --delete AND confirmation.
#
# Usage: cost-orphan-sweep.sh [--region af-south-1] [--delete]
set -uo pipefail
REGION="${REGION:-af-south-1}"
DELETE=0
while [ $# -gt 0 ]; do case "$1" in --region) REGION="$2"; shift 2;; --delete) DELETE=1; shift;; *) shift;; esac; done

echo "== cost-orphan-sweep ($REGION) — $([ $DELETE = 1 ] && echo DELETE || echo report-only) =="

echo "-- unattached EBS volumes --"
aws ec2 describe-volumes --region "$REGION" --filters Name=status,Values=available \
  --query 'Volumes[].{id:VolumeId,gb:Size,created:CreateTime}' --output text 2>/dev/null | sed 's/^/  /'

echo "-- unassociated Elastic IPs --"
aws ec2 describe-addresses --region "$REGION" \
  --query 'Addresses[?AssociationId==`null`].{ip:PublicIp,alloc:AllocationId}' --output text 2>/dev/null | sed 's/^/  /'

echo "-- ephemeral RDS past TTL (tag gtcx:ttl-delete-after < now) --"
NOW=$(date -u +%s)
for id in $(aws rds describe-db-instances --region "$REGION" --query 'DBInstances[].DBInstanceIdentifier' --output text 2>/dev/null); do
  ttl=$(aws rds list-tags-for-resource --region "$REGION" \
    --resource-name "$(aws rds describe-db-instances --region "$REGION" --db-instance-identifier "$id" --query 'DBInstances[0].DBInstanceArn' --output text 2>/dev/null)" \
    --query "TagList[?Key=='gtcx:ttl-delete-after'].Value | [0]" --output text 2>/dev/null)
  [ "$ttl" = "None" ] || [ -z "$ttl" ] && continue
  exp=$(date -u -d "$ttl" +%s 2>/dev/null || date -u -j -f "%Y-%m-%dT%H:%M:%SZ" "$ttl" +%s 2>/dev/null || echo 0)
  if [ "$exp" -gt 0 ] && [ "$NOW" -gt "$exp" ]; then
    echo "  EXPIRED: $id (ttl $ttl)"
    if [ $DELETE = 1 ]; then
      read -r -p "  delete $id? [y/N] " a; [ "$a" = "y" ] && aws rds delete-db-instance --db-instance-identifier "$id" --skip-final-snapshot --region "$REGION" >/dev/null && echo "  deleted $id"
    fi
  fi
done

echo "== done (report-only default; deletion needs --delete + confirmation) =="
