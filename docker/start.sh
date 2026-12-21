#!/usr/bin/env sh
set -eu

cd /app

# Ensure writable runtime directories exist
mkdir -p storage/app/public/menus storage/app/public/qris storage/framework/cache/data storage/framework/sessions storage/framework/views storage/logs bootstrap/cache database

# If running with SQLite, ensure the SQLite database file exists
DB_CONN="${DB_CONNECTION:-sqlite}"
if [ "$DB_CONN" = "sqlite" ]; then
    DB_FILE="${DB_DATABASE:-/app/database/database.sqlite}"
    if [ ! -f "$DB_FILE" ]; then
        touch "$DB_FILE"
    fi
fi

# Generate an ephemeral APP_KEY if none was provided in environment variables
if [ -z "${APP_KEY:-}" ]; then
    echo "WARNING: APP_KEY is not set in environment. Generating a temporary key for this container."
    export APP_KEY="base64:$(php -r 'echo base64_encode(random_bytes(32));')"
fi

# Link Laravel public storage
php artisan storage:link --force || true

# Run migrations and idempotent seeders (safe to re-run on restart)
php artisan migrate --force --seed || echo "WARNING: Database migration/seed skipped or failed; check DB env variables."

# Clear stale cached config & compile views
php artisan config:clear || true
php artisan view:cache || true

LISTEN_PORT="${PORT:-8080}"
echo "Starting SNACKER Laravel server on 0.0.0.0:${LISTEN_PORT} ..."
exec php -t /app/public -S "0.0.0.0:${LISTEN_PORT}" /app/server.php
