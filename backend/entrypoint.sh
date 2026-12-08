#!/bin/sh
set -e

echo "Applying Alembic database migrations..."
python -m alembic upgrade head

echo "Bootstrapping platform Superadmin (idempotent)..."
python -m app.cli.init_superadmin

echo "Seeding Velmiq curriculum & demo organization (idempotent)..."
python -m app.cli.seed_platform

echo "Starting Velmiq FastAPI server..."
exec uvicorn app.main:app --host 0.0.0.0 --port "${PORT:-8000}"
