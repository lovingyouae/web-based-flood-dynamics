# API Reference

Base prefix: `/api/v1`. Interactive docs (Swagger UI) are always available at `/docs` when the backend
is running. All endpoints that accept a body validate it with Pydantic; validation errors return HTTP 422
with a Thai-language message and an `errors` array.

## Auth

| Method | Path | Roles | Notes |
| --- | --- | --- | --- |
| POST | `/auth/login` | public | Returns access + refresh JWT |
| POST | `/auth/refresh` | public (valid refresh token) | Rotates both tokens |
| GET | `/auth/me` | any authenticated user | |

## Flood events

| Method | Path | Roles | Notes |
| --- | --- | --- | --- |
| GET | `/flood-events` | any | Optional `status_filter` |
| POST | `/flood-events` | administrator, analyst | |
| GET/PUT/DELETE | `/flood-events/{id}` | any / editor / administrator | |
| GET | `/flood-events/{id}/summary` | any | Aggregated area/population/damage across all extents |
| GET | `/flood-events/{id}/timeline` | any | One point per flood extent, ordered by `analysis_date` |

## Administrative areas

`GET /administrative-areas/provinces|districts|subdistricts`, `GET /administrative-areas/{code}`,
`GET /administrative-areas/{code}/geometry` (single Feature), and
`GET /administrative-areas/boundaries/geojson?level=province|district|subdistrict&parent_code=...`
(FeatureCollection, used by the map layer control).

## Telemetry

`GET /telemetry/stations`, `GET /telemetry/stations/{id}`, `GET /telemetry/stations/{id}/readings`,
`POST /telemetry/sync` (stub — returns `status: skipped` until `TELEMETRY_API_URL` is configured).

## Flood extents

CRUD at `/flood-extents`, plus `GET /flood-extents/{id}/geojson`. Supports `bbox=minx,miny,maxx,maxy`
on the list endpoint to limit the returned features. `POST` accepts a GeoJSON geometry and computes
`area_sq_km` server-side via `ST_Area`/`ST_GeogFromText`.

## Satellite & processing (mock in this MVP)

- `GET /satellite/scenes`, `POST /satellite/search` — returns synthetic scene metadata (no real GEE call).
- `POST /processing/flood-extent` — runs `MockProcessingProvider` synchronously and returns a completed
  `ProcessingJob` with `output_result` (geometry + area + confidence). Real Earth Engine integration is a
  future phase; the endpoint shape won't need to change since it already models a job.
- `GET /processing/jobs/{id}`, `GET /processing/jobs/{id}/result`.

## Impact assessment

- `POST /impact-assessments/calculate` — runs the spatial overlay for an event (optionally scoped to one
  flood extent, with optional damage-formula overrides) and replaces prior results for that event.
- `GET /impact-assessments`, `GET /impact-assessments/{id}`, `GET /impact-assessments/event/{event_id}`,
  `GET /impact-assessments/event/{event_id}/export` (CSV).

## Reports

`GET /reports/flood-event/{event_id}/pdf|csv|geojson` — the PDF always includes the disclaimer text
required by the spec.

## Administration (administrator role only)

`/admin/users` (list/create/update), `/admin/data-sources` (list/create/update/delete),
`/admin/audit-logs` (list, newest first, capped at 500), `/admin/settings/damage` (read current default
damage-formula coefficients).

## Health

`GET /health`, `GET /api/v1/health/database`, `GET /api/v1/health/redis`, `GET /api/v1/health/gee`.
