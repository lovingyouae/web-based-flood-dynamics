# โครงสร้างฐานข้อมูล (Database)

PostgreSQL + PostGIS. All spatial columns use **EPSG:4326** for storage/exchange; area and length
calculations cast to `geography` (via `ST_GeogFromWKB`/`ST_GeogFromText`) before calling `ST_Area`/
`ST_Length` so results are in real-world meters regardless of geometry extent.

Extensions enabled by migration `0001_initial`:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_raster;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
```

## Tables

| Table | Purpose | Notes |
| --- | --- | --- |
| `users` | Accounts + RBAC role | `role`: administrator / analyst / viewer |
| `administrative_areas` | Province/district/subdistrict boundaries | `admin_level` enum; GiST index on `geometry` |
| `flood_events` | A tracked flood incident | `status`: monitoring / active / receding / closed |
| `telemetry_stations` | Water-level gauge stations | Point geometry; bank/warning/critical levels |
| `telemetry_readings` | Time-series readings per station | `status` computed from thresholds at ingest time |
| `satellite_scenes` | Satellite scene metadata | Populated by future GEE search integration |
| `flood_extents` | Analyzed flood polygon for an event | One event has many extents over time (timeline) |
| `land_use_areas` | Land-use polygons with asset value/rai | Used by damage estimation overlay |
| `population_grids` | Gridded population (alt. to areal proportion) | Not used by the MVP overlay yet (subdistrict population is used instead) |
| `infrastructure` | Hospitals/schools/roads/bridges/industrial/community | Mixed geometry types (`GEOMETRY`, SRID 4326) |
| `impact_assessments` | Computed overlay result per event x admin area | Recalculated (replaced) each time `/impact-assessments/calculate` runs for an event |
| `processing_jobs` | Satellite/DEM processing job tracking | MVP runs jobs synchronously but still records job state |
| `data_sources` | External API configuration (Administration page) | |
| `audit_logs` | User action log for admin-managed resources | Written by `/admin/*` mutation endpoints |

## Spatial indexes

Every geometry column has a GiST index, e.g.:

```sql
CREATE INDEX idx_flood_extents_geometry
ON flood_extents
USING GIST (geometry);
```

## Impact overlay query shape

`app/services/spatial/impact_service.py` builds (via GeoAlchemy2, not string-concatenated SQL):

```sql
SELECT
    a.id, a.population, a.households,
    ST_Area(ST_GeogFromWKB(a.geometry)) / 1e6 AS total_sq_km,
    ST_Area(ST_GeogFromWKB(ST_Intersection(a.geometry, :flood_geom))) / 1e6 AS flooded_sq_km
FROM administrative_areas a
WHERE a.admin_level = 'subdistrict'
  AND ST_Intersects(a.geometry, :flood_geom);
```

where `:flood_geom` is `ST_Union(geometry)` over the event's `flood_extents` rows (optionally filtered to
a single extent).
