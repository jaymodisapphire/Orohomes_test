# Automated PostgreSQL logical backup for ORO HOME on Windows PowerShell.
# Usage: $env:DATABASE_URL="postgres://..."; .\infra\backups\backup.ps1

param(
  [string]$BackupDir = ".\backups",
  [int]$RetentionDays = 14
)

$ErrorActionPreference = "Stop"

if (-not $env:DATABASE_URL) {
  throw "DATABASE_URL environment variable is required."
}
if (-not (Get-Command pg_dump -ErrorAction SilentlyContinue)) {
  throw "pg_dump not found on PATH. Install PostgreSQL client tools."
}

New-Item -ItemType Directory -Force -Path $BackupDir | Out-Null
$timestamp = (Get-Date).ToUniversalTime().ToString("yyyyMMddTHHmmssZ")
$outFile = Join-Path $BackupDir "oro-home-$timestamp.dump"

Write-Host "[ORO HOME] Starting pg_dump -> $outFile"
pg_dump --format=custom --no-owner --no-privileges --compress=9 --dbname="$env:DATABASE_URL" --file="$outFile"
if ($LASTEXITCODE -ne 0) {
  throw "pg_dump failed with exit code $LASTEXITCODE"
}

$hash = (Get-FileHash -Algorithm SHA256 -Path $outFile).Hash.ToLowerInvariant()
"$hash  $(Split-Path -Leaf $outFile)" | Set-Content -Path "$outFile.sha256" -Encoding ASCII

$cutoff = (Get-Date).AddDays(-$RetentionDays)
Get-ChildItem -Path $BackupDir -Include "oro-home-*.dump","oro-home-*.sha256" -File |
  Where-Object { $_.LastWriteTime -lt $cutoff } |
  Remove-Item -Force

Write-Host "[ORO HOME] Backup complete: $outFile (SHA-256: $hash)"
