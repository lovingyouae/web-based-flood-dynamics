# สถาปัตยกรรมระบบ (Architecture)

## ภาพรวม

```text
┌────────────┐      HTTPS/JSON       ┌────────────────┐      SQL/PostGIS      ┌────────────────┐
│  Front-end │  ───────────────────▶ │    Back-end    │ ───────────────────▶ │  PostgreSQL     │
│  (React)   │ ◀─────────────────── │   (FastAPI)     │ ◀─────────────────── │  + PostGIS      │
└────────────┘                       └───────┬────────┘                       └────────────────┘
                                              │
                                              │ enqueue (future background jobs)
                                              ▼
                                      ┌────────────────┐
                                      │     Redis      │◀────────────┐
                                      └───────┬────────┘             │
                                              │                       │
                                              ▼                       │
                                      ┌────────────────┐      ┌──────┴───────┐
                                      │  Celery Worker │      │ Processing   │
                                      │ (scaffolded,   │      │ Provider     │
                                      │  no tasks yet) │      │ (Mock / GEE) │
                                      └────────────────┘      └──────────────┘
```

## Front-end

- **React + TypeScript (strict mode) + Vite**
- **Map Adapter pattern**: `src/components/map/MapView.tsx` is the only import pages use. It currently
  renders `LeafletMapView` (`src/components/map/adapters/LeafletMapView.tsx`). All map props are declared
  in `src/components/map/types.ts` (`MapViewProps`) so a future MapLibre GL adapter can be dropped in by
  implementing the same prop contract, without touching any page code.
- **TanStack Query** for all server-state (caching, refetching); **Zustand** for client-only UI state
  (auth session, map layer toggles, toast notifications).
- **React Hook Form + Zod** for all form validation (login, flood event create/edit).
- Feature folders (`src/features/*`) hold domain-specific components (e.g. the flood-event form modal
  and GeoJSON upload widget); `src/pages/*` compose features + API calls per route.

## Back-end

- **Layering**: `api/routes` (HTTP concerns only) → `services/*` (business logic, spatial overlay,
  report generation, mock satellite processing) → `models` (SQLAlchemy ORM) with `schemas` (Pydantic)
  kept separate from ORM models per the project's coding standards.
- **`services/spatial/impact_service.py`** implements the flood/administrative-area/land-use/
  infrastructure overlay described in the spec, using PostGIS functions (`ST_Intersection`, `ST_Area`
  on `geography` casts, `ST_Union`) via GeoAlchemy2 expressions rather than string-built SQL.
- **`services/gee/`** defines a `ProcessingProvider` interface (`base.py`) with a `MockProcessingProvider`
  (`mock_provider.py`) used by default (`GEE_ENABLED=false`). `factory.py` selects the active provider;
  swapping in a real Earth Engine provider later only requires implementing the same interface.
- **Auth**: JWT access + refresh tokens (python-jose), Argon2 password hashing (passlib), role-based
  access control via a `require_roles(...)` FastAPI dependency (administrator / analyst / viewer).
- **Central exception handling** (`core/exceptions.py`) returns Thai-language error messages and never
  leaks stack traces when `APP_ENV=production`.

## Database

- PostgreSQL + PostGIS, all geometry columns declared with **SRID 4326** and a GiST spatial index.
- Alembic migration `0001_initial` creates every table from the spec (users, administrative_areas,
  flood_events, telemetry_stations/readings, satellite_scenes, flood_extents, land_use_areas,
  population_grids, infrastructure, impact_assessments, processing_jobs, data_sources, audit_logs).
- See [database.md](database.md) for the full column reference.

## Processing flow: flood extent → impact assessment

1. An analyst creates a `FloodEvent`.
2. A flood extent polygon is added either by uploading a GeoJSON file (`POST /flood-extents`) or by
   running the satellite analysis mock (`POST /processing/flood-extent`, then saving the result).
3. `POST /impact-assessments/calculate` runs `calculate_impact_assessment(...)`: it unions all flood
   extents for the event, intersects with every subdistrict-level `administrative_areas` row, and computes
   flooded area, proportional population/households, intersecting agriculture land use, road length, and
   counts of hospitals/schools/bridges — then applies the damage formula from the spec.
4. Results are stored in `impact_assessments` (one row per affected subdistrict) and are readable via the
   map (event summary popups), the Impact Assessment page, and the report export endpoints.

## What is intentionally mocked in this MVP

See the "สิ่งที่ยังใช้ข้อมูล/บริการจำลอง" section in the root [README.md](../README.md) for the current list
(Google Earth Engine, DEM/hydrology analysis, non-GeoJSON data import, background task execution).
