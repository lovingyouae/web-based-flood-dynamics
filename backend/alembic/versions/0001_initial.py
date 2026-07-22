"""initial schema

Revision ID: 0001_initial
Revises:
Create Date: 2026-01-01 00:00:00

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql
import geoalchemy2

revision = "0001_initial"
down_revision = None
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis")
    op.execute("CREATE EXTENSION IF NOT EXISTS postgis_raster")
    op.execute("CREATE EXTENSION IF NOT EXISTS pgcrypto")

    op.create_table(
        "users",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("email", sa.String(255), nullable=False, unique=True),
        sa.Column("password_hash", sa.String(255), nullable=False),
        sa.Column("full_name", sa.String(255), nullable=False),
        sa.Column("role", sa.String(20), nullable=False, server_default="viewer"),
        sa.Column("organization", sa.String(255), nullable=True),
        sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.true()),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_users_email", "users", ["email"])

    op.create_table(
        "administrative_areas",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("admin_code", sa.String(20), nullable=False, unique=True),
        sa.Column("admin_name", sa.String(255), nullable=False),
        sa.Column("admin_level", sa.String(20), nullable=False),
        sa.Column("province_code", sa.String(20), nullable=True),
        sa.Column("district_code", sa.String(20), nullable=True),
        sa.Column("subdistrict_code", sa.String(20), nullable=True),
        sa.Column("population", sa.Integer, nullable=True),
        sa.Column("households", sa.Integer, nullable=True),
        sa.Column("geometry", geoalchemy2.Geometry("MULTIPOLYGON", srid=4326, spatial_index=False), nullable=False),
    )
    op.create_index("ix_administrative_areas_admin_code", "administrative_areas", ["admin_code"])
    op.create_index("ix_administrative_areas_admin_level", "administrative_areas", ["admin_level"])
    op.create_index("ix_administrative_areas_province_code", "administrative_areas", ["province_code"])
    op.create_index("ix_administrative_areas_district_code", "administrative_areas", ["district_code"])
    op.create_index("ix_administrative_areas_subdistrict_code", "administrative_areas", ["subdistrict_code"])
    op.create_index(
        "idx_administrative_areas_geometry", "administrative_areas", ["geometry"], postgresql_using="gist"
    )

    op.create_table(
        "flood_events",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("event_code", sa.String(50), nullable=False, unique=True),
        sa.Column("event_name", sa.String(255), nullable=False),
        sa.Column("description", sa.Text, nullable=True),
        sa.Column("start_date", sa.Date, nullable=False),
        sa.Column("end_date", sa.Date, nullable=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="monitoring"),
        sa.Column("province_codes", postgresql.ARRAY(sa.String(20)), nullable=True),
        sa.Column("source", sa.String(255), nullable=True),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_flood_events_event_code", "flood_events", ["event_code"])

    op.create_table(
        "telemetry_stations",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("station_code", sa.String(50), nullable=False, unique=True),
        sa.Column("station_name", sa.String(255), nullable=False),
        sa.Column("river_name", sa.String(255), nullable=True),
        sa.Column("basin_name", sa.String(255), nullable=True),
        sa.Column("province_code", sa.String(20), nullable=True),
        sa.Column("bank_level", sa.Float, nullable=True),
        sa.Column("warning_level", sa.Float, nullable=True),
        sa.Column("critical_level", sa.Float, nullable=True),
        sa.Column("geometry", geoalchemy2.Geometry("POINT", srid=4326, spatial_index=False), nullable=False),
        sa.Column("data_source", sa.String(100), nullable=True),
        sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.true()),
    )
    op.create_index("ix_telemetry_stations_station_code", "telemetry_stations", ["station_code"])
    op.create_index("ix_telemetry_stations_province_code", "telemetry_stations", ["province_code"])
    op.create_index("idx_telemetry_stations_geometry", "telemetry_stations", ["geometry"], postgresql_using="gist")

    op.create_table(
        "telemetry_readings",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("station_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("telemetry_stations.id", ondelete="CASCADE"), nullable=False),
        sa.Column("measured_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("water_level", sa.Float, nullable=True),
        sa.Column("discharge", sa.Float, nullable=True),
        sa.Column("rainfall", sa.Float, nullable=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="no_data"),
        sa.Column("raw_data", postgresql.JSONB, nullable=True),
    )
    op.create_index("ix_telemetry_readings_station_id", "telemetry_readings", ["station_id"])
    op.create_index("ix_telemetry_readings_measured_at", "telemetry_readings", ["measured_at"])

    op.create_table(
        "satellite_scenes",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("provider", sa.String(50), nullable=False),
        sa.Column("satellite", sa.String(50), nullable=False),
        sa.Column("product_id", sa.String(255), nullable=False, unique=True),
        sa.Column("acquisition_date", sa.Date, nullable=False),
        sa.Column("cloud_cover", sa.Float, nullable=True),
        sa.Column("polarization", sa.String(20), nullable=True),
        sa.Column("orbit_direction", sa.String(20), nullable=True),
        sa.Column("tile_url", sa.String(500), nullable=True),
        sa.Column("metadata_json", postgresql.JSONB, nullable=True),
        sa.Column("geometry", geoalchemy2.Geometry("MULTIPOLYGON", srid=4326, spatial_index=False), nullable=False),
    )
    op.create_index("ix_satellite_scenes_product_id", "satellite_scenes", ["product_id"])
    op.create_index("ix_satellite_scenes_acquisition_date", "satellite_scenes", ["acquisition_date"])
    op.create_index("idx_satellite_scenes_geometry", "satellite_scenes", ["geometry"], postgresql_using="gist")

    op.create_table(
        "flood_extents",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("event_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("flood_events.id", ondelete="CASCADE"), nullable=False),
        sa.Column("satellite_scene_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("satellite_scenes.id", ondelete="SET NULL"), nullable=True),
        sa.Column("analysis_date", sa.Date, nullable=False),
        sa.Column("method", sa.String(100), nullable=False),
        sa.Column("threshold", sa.Float, nullable=True),
        sa.Column("confidence_score", sa.Float, nullable=True),
        sa.Column("area_sq_km", sa.Float, nullable=False),
        sa.Column("geometry", geoalchemy2.Geometry("MULTIPOLYGON", srid=4326, spatial_index=False), nullable=False),
        sa.Column("raster_path", sa.String(500), nullable=True),
        sa.Column("metadata_json", postgresql.JSONB, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_flood_extents_event_id", "flood_extents", ["event_id"])
    op.create_index("idx_flood_extents_geometry", "flood_extents", ["geometry"], postgresql_using="gist")

    op.create_table(
        "land_use_areas",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("land_use_code", sa.String(20), nullable=False),
        sa.Column("land_use_name", sa.String(255), nullable=False),
        sa.Column("land_use_group", sa.String(100), nullable=False),
        sa.Column("asset_value_per_rai", sa.Float, nullable=True),
        sa.Column("geometry", geoalchemy2.Geometry("MULTIPOLYGON", srid=4326, spatial_index=False), nullable=False),
    )
    op.create_index("ix_land_use_areas_land_use_code", "land_use_areas", ["land_use_code"])
    op.create_index("idx_land_use_areas_geometry", "land_use_areas", ["geometry"], postgresql_using="gist")

    op.create_table(
        "population_grids",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("grid_code", sa.String(50), nullable=False, unique=True),
        sa.Column("population", sa.Integer, nullable=False),
        sa.Column("households", sa.Integer, nullable=True),
        sa.Column("reference_year", sa.Integer, nullable=False),
        sa.Column("geometry", geoalchemy2.Geometry("MULTIPOLYGON", srid=4326, spatial_index=False), nullable=False),
    )
    op.create_index("ix_population_grids_grid_code", "population_grids", ["grid_code"])
    op.create_index("idx_population_grids_geometry", "population_grids", ["geometry"], postgresql_using="gist")

    op.create_table(
        "infrastructure",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("infrastructure_type", sa.String(20), nullable=False),
        sa.Column("name", sa.String(255), nullable=False),
        sa.Column("province_code", sa.String(20), nullable=True),
        sa.Column("estimated_value", sa.Float, nullable=True),
        sa.Column("geometry", geoalchemy2.Geometry("GEOMETRY", srid=4326, spatial_index=False), nullable=False),
        sa.Column("properties", postgresql.JSONB, nullable=True),
    )
    op.create_index("ix_infrastructure_infrastructure_type", "infrastructure", ["infrastructure_type"])
    op.create_index("ix_infrastructure_province_code", "infrastructure", ["province_code"])
    op.create_index("idx_infrastructure_geometry", "infrastructure", ["geometry"], postgresql_using="gist")

    op.create_table(
        "impact_assessments",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("event_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("flood_events.id", ondelete="CASCADE"), nullable=False),
        sa.Column("admin_area_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("administrative_areas.id", ondelete="CASCADE"), nullable=False),
        sa.Column("flooded_area_sq_km", sa.Float, nullable=False, server_default="0"),
        sa.Column("flooded_area_rai", sa.Float, nullable=False, server_default="0"),
        sa.Column("affected_population", sa.Integer, nullable=False, server_default="0"),
        sa.Column("affected_households", sa.Integer, nullable=False, server_default="0"),
        sa.Column("affected_agriculture_rai", sa.Float, nullable=False, server_default="0"),
        sa.Column("affected_road_km", sa.Float, nullable=False, server_default="0"),
        sa.Column("affected_hospitals", sa.Integer, nullable=False, server_default="0"),
        sa.Column("affected_schools", sa.Integer, nullable=False, server_default="0"),
        sa.Column("affected_bridges", sa.Integer, nullable=False, server_default="0"),
        sa.Column("estimated_damage", sa.Float, nullable=False, server_default="0"),
        sa.Column("risk_level", sa.String(20), nullable=False, server_default="low"),
        sa.Column("confidence_score", sa.Float, nullable=True),
        sa.Column("calculated_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )
    op.create_index("ix_impact_assessments_event_id", "impact_assessments", ["event_id"])
    op.create_index("ix_impact_assessments_admin_area_id", "impact_assessments", ["admin_area_id"])

    op.create_table(
        "processing_jobs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("job_type", sa.String(50), nullable=False),
        sa.Column("status", sa.String(20), nullable=False, server_default="pending"),
        sa.Column("progress", sa.Integer, nullable=False, server_default="0"),
        sa.Column("input_parameters", postgresql.JSONB, nullable=True),
        sa.Column("output_result", postgresql.JSONB, nullable=True),
        sa.Column("error_message", sa.Text, nullable=True),
        sa.Column("started_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("completed_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("created_by", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
    )

    op.create_table(
        "data_sources",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("source_name", sa.String(255), nullable=False),
        sa.Column("source_type", sa.String(100), nullable=False),
        sa.Column("api_url", sa.String(500), nullable=True),
        sa.Column("authentication_type", sa.String(50), nullable=True),
        sa.Column("configuration", postgresql.JSONB, nullable=True),
        sa.Column("refresh_interval", sa.Integer, nullable=True),
        sa.Column("last_sync_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("is_active", sa.Boolean, nullable=False, server_default=sa.true()),
    )

    op.create_table(
        "audit_logs",
        sa.Column("id", postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column("user_id", postgresql.UUID(as_uuid=True), sa.ForeignKey("users.id", ondelete="SET NULL"), nullable=True),
        sa.Column("action", sa.String(100), nullable=False),
        sa.Column("resource_type", sa.String(100), nullable=False),
        sa.Column("resource_id", sa.String(100), nullable=True),
        sa.Column("old_data", postgresql.JSONB, nullable=True),
        sa.Column("new_data", postgresql.JSONB, nullable=True),
        sa.Column("ip_address", postgresql.INET, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.func.now()),
    )


def downgrade() -> None:
    op.drop_table("audit_logs")
    op.drop_table("data_sources")
    op.drop_table("processing_jobs")
    op.drop_table("impact_assessments")
    op.drop_table("infrastructure")
    op.drop_table("population_grids")
    op.drop_table("land_use_areas")
    op.drop_table("flood_extents")
    op.drop_table("satellite_scenes")
    op.drop_table("telemetry_readings")
    op.drop_table("telemetry_stations")
    op.drop_table("flood_events")
    op.drop_table("administrative_areas")
    op.drop_table("users")
