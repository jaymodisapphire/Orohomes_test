# ORO HOME — Database Backup & Restore Runbook

## 1. Automated Backup Strategy
- **Logical backups:** Custom-format compressed `pg_dump` via [`backup.sh`](./backup.sh) (Linux/CI) or [`backup.ps1`](./backup.ps1) (Windows), accompanied by a SHA-256 checksum sidecar (`.sha256`).
- **Schedule:** Run daily at `02:00 IST` (`20:30 UTC`) via GitHub Actions cron or managed host cron; retain 14 daily dumps in private encrypted object storage (Cloudflare R2 / S3 private bucket).
- **Managed PITR (Neon / Supabase):** Keep built-in Point-in-Time Recovery enabled for the window offered by your plan tier.

## 2. Verify Backup Integrity Before Restoring
```bash
sha256sum -c oro-home-YYYYMMDDTHHMMSSZ.dump.sha256
pg_restore --list oro-home-YYYYMMDDTHHMMSSZ.dump | head -n 40
```

## 3. Restore Into a Clean Staging/Recovery Database
> Never overwrite production in-place without first validating the restore on a scratch database.

```bash
export TARGET_DATABASE_URL="postgresql://user:pass@recovery-host:5432/orohome_recovery"

pg_restore \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  --dbname="$TARGET_DATABASE_URL" \
  oro-home-YYYYMMDDTHHMMSSZ.dump
```

## 4. Post-Restore Smoke Checks
```sql
SELECT count(*) AS localities FROM ahmedabad_localities;
SELECT count(*) AS non_ahmedabad FROM pg_properties WHERE city <> 'Ahmedabad'; -- MUST be 0
SELECT count(*) AS active_bookings FROM bookings WHERE status IN ('pending_payment','reserved','checked_in');
SELECT max(created_at) AS latest_audit FROM audit_logs;
```

## 5. RPO / RTO Targets (v1 Free-Tier Launch)
- **RPO:** 24 hours (logical dump) or plan-level PITR window when enabled.
- **RTO:** < 30 minutes (provision fresh Postgres, `pg_restore`, verify smoke checks, swap `DATABASE_URL`).
