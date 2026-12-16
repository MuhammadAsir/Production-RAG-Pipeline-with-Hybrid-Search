#!/usr/bin/env bash
# Back up the database, uploaded files, vector index and models' folder choice.
# Embedded Qdrant must not be written to while it is copied, so the API stops for
# a few seconds. Run from the repository root, e.g. nightly from cron:
#   0 3 * * * cd /opt/ragflow && ./infrastructure/backup.sh >> backup.log 2>&1
set -euo pipefail

COMPOSE="docker compose -f infrastructure/docker-compose.prod.yml"
KEEP=${KEEP:-7}
DEST=${DEST:-./backups}
STAMP=$(date -u +%Y%m%dT%H%M%SZ)
mkdir -p "$DEST"

$COMPOSE stop backend
trap '$COMPOSE start backend' EXIT

# --exclude=models: they are downloaded again by `python -m app.download_model`.
docker run --rm -v ragflow-prod_ragflow_data:/data:ro -v "$(cd "$DEST" && pwd)":/out alpine \
  tar czf "/out/ragflow-$STAMP.tar.gz" --exclude=models -C /data .

ls -1t "$DEST"/ragflow-*.tar.gz | tail -n +$((KEEP + 1)) | xargs -r rm --
echo "backup written: $DEST/ragflow-$STAMP.tar.gz"
# Copy it off this machine too (object storage, another server). A backup on the
# same disk does not survive the disk.
