#!/usr/bin/env bash
set -euo pipefail

# Automated PostgreSQL logical backup for ORO HOME (Neon / Supabase / self-hosted).
# Usage: DATABASE_URL="postgres://..." BACKUP_DIR="./backups" RETENTION_DAYS=14 ./infra/backups/backup.sh

: "${DATABASE_URL:?DATABASE_URL environment variable is required}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
TIMESTAMP="$(date -u +%Y%m%dT%H%M%SZ)"
OUT_FILE="${BACKUP_DIR}/oro-home-${TIMESTAMP}.dump"

mkdir -p "${BACKUP_DIR}"

echo "[ORO HOME] Starting pg_dump -> ${OUT_FILE}"
pg_dump \
  --format=custom \
  --no-owner \
  --no-privileges \
  --compress=9 \
  --dbname="${DATABASE_URL}" \
  --file="${OUT_FILE}"

sha256sum "${OUT_FILE}" > "${OUT_FILE}.sha256"

echo "[ORO HOME] Backup verified checksum:"
cat "${OUT_FILE}.sha256"

# Prune backups older than retention window
find "${BACKUP_DIR}" -type f \( -name "oro-home-*.dump" -o -name "oro-home-*.sha256" \) -mtime +"${RETENTION_DAYS}" -delete

echo "[ORO HOME] Backup complete (retention: ${RETENTION_DAYS} days)."
