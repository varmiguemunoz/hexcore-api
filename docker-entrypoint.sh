#!/bin/sh
set -e

DB_PORT="${DATABASE_PORT:-5432}"

echo "--- Database Connection Info ---"
echo "Host: $DATABASE_HOST"
echo "Port: $DB_PORT"
echo "Database: $DATABASE_NAME"
echo "User: $DATABASE_USER"
echo "Dialect: $DIALECT"
echo "SSL: ${DATABASE_SSL:-true}"
echo "-------------------------------"

# ── Network diagnostics ──────────────────────────────────────────────────────
echo "--- Network Diagnostics ---"
echo "Resolving $DATABASE_HOST ..."
nslookup "$DATABASE_HOST" 2>&1 || echo "WARNING: DNS lookup failed for $DATABASE_HOST"

echo "Testing TCP connection to $DATABASE_HOST:$DB_PORT ..."
RETRIES=0
MAX_RETRIES=5
while [ $RETRIES -lt $MAX_RETRIES ]; do
  if nc -z -w 5 "$DATABASE_HOST" "$DB_PORT" 2>&1; then
    echo "TCP connection to $DATABASE_HOST:$DB_PORT succeeded"
    break
  else
    RETRIES=$((RETRIES + 1))
    echo "TCP connection attempt $RETRIES/$MAX_RETRIES failed, waiting 5s..."
    sleep 5
  fi
done

if [ $RETRIES -eq $MAX_RETRIES ]; then
  echo "ERROR: Cannot reach $DATABASE_HOST:$DB_PORT after $MAX_RETRIES attempts"
  echo "This is a NETWORK issue — check:"
  echo "  1. ECS task security group allows OUTBOUND on port $DB_PORT"
  echo "  2. RDS security group allows INBOUND from the ECS task security group on port $DB_PORT"
  echo "  3. ECS task and RDS are in the same VPC (or have VPC peering)"
  echo "  4. Subnet route tables have correct routes"
  echo "  5. Network ACLs allow traffic on port $DB_PORT"
  echo "Continuing anyway in case of transient failure..."
fi
echo "----------------------------"

# ── Run Prisma migrations ────────────────────────────────────────────────────
echo "Running Prisma DB migrations..."
pnpm prisma:migrate:deploy
echo "Prisma migrations completed successfully"

echo "Starting hexcore App"
exec "$@"
