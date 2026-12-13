#!/usr/bin/env bash
# Apply pending migrations once each, then re-apply sql/api.sql and sql/roles.sql (idempotent).
# Usage: DATABASE_URL=<owner connection string> scripts/migrate.sh
set -euo pipefail
: "${DATABASE_URL:?DATABASE_URL (owner role) is required}"
cd "$(dirname "$0")/.."
q() { psql "$DATABASE_URL" -X -w -q -v ON_ERROR_STOP=1 "$@"; }
q -c "CREATE TABLE IF NOT EXISTS public.schema_migrations(name text PRIMARY KEY, applied_at timestamptz NOT NULL DEFAULT now())"
for f in migrations/*.sql; do
  name=$(basename "$f")
  [[ "$name" =~ ^[0-9]{3}_[a-z0-9_]+\.sql$ ]] || { echo "bad migration name: $name" >&2; exit 1; }
  n=$(psql "$DATABASE_URL" -X -w -Atc "SELECT count(*) FROM public.schema_migrations WHERE name='$name'")
  if [ "$n" = 0 ]; then
    echo "apply $name"; q -f "$f"; q -c "INSERT INTO public.schema_migrations(name) VALUES ('$name')"
  else
    echo "skip  $name"
  fi
done
echo "apply sql/api.sql";   q -f sql/api.sql
echo "apply sql/roles.sql"; q -f sql/roles.sql
echo "migrations done"
