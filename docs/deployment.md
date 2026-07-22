# Deployment / Local Setup

## Docker Compose (recommended)

```bash
cp .env.example .env
docker compose up --build
docker compose exec backend python scripts/seed_data.py   # first run only
```

Services: `frontend` (5173), `backend` (8000), `database` (5432, PostGIS), `redis` (6379), `worker`
(Celery, scaffolded — no tasks registered yet).

The `backend` container runs `alembic upgrade head` automatically before starting `uvicorn` (see the
`command:` in `docker-compose.yml`), so migrations never need to be run manually in the container flow.

## Environment variables

See `.env.example` for the full list. Nothing should be committed with real secrets — `SECRET_KEY`,
`GEE_SERVICE_ACCOUNT`, `GEE_PRIVATE_KEY_PATH`, and `TELEMETRY_API_KEY` must be supplied per-environment.

## Running tests

```bash
# Backend (needs a reachable PostgreSQL/PostGIS instance per DATABASE_URL)
docker compose exec backend pytest

# Frontend
cd frontend
npm run test
npm run lint
npm run build   # tsc --build + vite build, also catches type errors
```

## Production notes (not fully implemented in this MVP)

- Set `APP_ENV=production` to suppress detailed error messages from the API.
- Put the frontend behind a proper build (`npm run build` output, served via nginx or similar) instead of
  the Vite dev server used by `docker-compose.yml`.
- Configure `GEE_ENABLED=true` plus a real service account once Google Earth Engine access is available;
  until then the mock provider is used automatically and is clearly labelled as such in report output.
- Set up scheduled database backups (`pg_dump`) — not automated by this repository.
