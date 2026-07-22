"""Spatial overlay service: intersects flood extents with administrative areas,
land use, and infrastructure to produce impact assessment records.

The estimated damage figure follows the basic formula from the specification:
    Estimated Damage = Flooded Area x Asset Value per Unit x Damage Factor x Severity Factor
It is a preliminary estimate only, not an official damage assessment.
"""
import uuid

from geoalchemy2 import functions as geo_func
from sqlalchemy import delete, select
from sqlalchemy import func as sa_func
from sqlalchemy.orm import Session

from app.models.administrative_area import AdministrativeArea, AdminLevel
from app.models.flood_extent import FloodExtent
from app.models.impact_assessment import ImpactAssessment, RiskLevel
from app.models.infrastructure import Infrastructure, InfrastructureType
from app.models.land_use import LandUseArea

RAI_PER_SQ_KM = 625.0  # 1 rai = 1,600 sq m

DEFAULT_ASSET_VALUE_PER_RAI = 50_000.0
DEFAULT_DAMAGE_FACTOR = 0.3
DEFAULT_SEVERITY_FACTOR = 1.0


def _flood_union_geom(db: Session, event_id: uuid.UUID, flood_extent_id: uuid.UUID | None):
    stmt = select(geo_func.ST_Union(FloodExtent.geometry)).where(FloodExtent.event_id == event_id)
    if flood_extent_id:
        stmt = stmt.where(FloodExtent.id == flood_extent_id)
    return db.scalar(stmt)


def _sq_km(geom_expr) -> float:
    return geo_func.ST_Area(geo_func.ST_GeogFromWKB(geom_expr)) / 1_000_000.0


def calculate_impact_assessment(
    db: Session,
    event_id: uuid.UUID,
    flood_extent_id: uuid.UUID | None = None,
    asset_value_per_rai: float | None = None,
    damage_factor: float | None = None,
    severity_factor: float | None = None,
) -> list[ImpactAssessment]:
    flood_geom = _flood_union_geom(db, event_id, flood_extent_id)
    if flood_geom is None:
        return []

    asset_value_per_rai = asset_value_per_rai or DEFAULT_ASSET_VALUE_PER_RAI
    damage_factor = damage_factor if damage_factor is not None else DEFAULT_DAMAGE_FACTOR
    severity_factor = severity_factor if severity_factor is not None else DEFAULT_SEVERITY_FACTOR

    confidence_score = db.scalar(
        select(FloodExtent.confidence_score)
        .where(FloodExtent.event_id == event_id)
        .order_by(FloodExtent.confidence_score.desc().nullslast())
        .limit(1)
    )

    intersection_expr = geo_func.ST_Intersection(AdministrativeArea.geometry, flood_geom)

    areas = db.execute(
        select(
            AdministrativeArea.id,
            AdministrativeArea.population,
            AdministrativeArea.households,
            _sq_km(AdministrativeArea.geometry).label("total_sq_km"),
            _sq_km(intersection_expr).label("flooded_sq_km"),
            intersection_expr.label("flood_intersection"),
        )
        .where(AdministrativeArea.admin_level == AdminLevel.SUBDISTRICT)
        .where(geo_func.ST_Intersects(AdministrativeArea.geometry, flood_geom))
    ).all()

    db.execute(delete(ImpactAssessment).where(ImpactAssessment.event_id == event_id))

    results: list[ImpactAssessment] = []
    for row in areas:
        flooded_sq_km = float(row.flooded_sq_km or 0.0)
        if flooded_sq_km <= 0:
            continue
        total_sq_km = float(row.total_sq_km or 0.0)
        ratio = min(flooded_sq_km / total_sq_km, 1.0) if total_sq_km > 0 else 0.0

        affected_population = round((row.population or 0) * ratio)
        affected_households = round((row.households or 0) * ratio)
        flooded_area_rai = flooded_sq_km * RAI_PER_SQ_KM

        agriculture_rai = db.scalar(
            select(
                geo_func.ST_Area(
                    geo_func.ST_GeogFromWKB(
                        geo_func.ST_Union(geo_func.ST_Intersection(LandUseArea.geometry, row.flood_intersection))
                    )
                )
                / 1_000_000.0
                * RAI_PER_SQ_KM
            ).where(LandUseArea.land_use_group.ilike("%เกษตร%") | LandUseArea.land_use_group.ilike("%agri%"))
            .where(geo_func.ST_Intersects(LandUseArea.geometry, row.flood_intersection))
        ) or 0.0

        road_km = db.scalar(
            select(
                geo_func.ST_Length(
                    geo_func.ST_GeogFromWKB(
                        geo_func.ST_Union(geo_func.ST_Intersection(Infrastructure.geometry, row.flood_intersection))
                    )
                )
                / 1000.0
            )
            .where(Infrastructure.infrastructure_type == InfrastructureType.ROAD)
            .where(geo_func.ST_Intersects(Infrastructure.geometry, row.flood_intersection))
        ) or 0.0

        def _count_infra(itype: InfrastructureType) -> int:
            return db.scalar(
                select(sa_func.count(Infrastructure.id))
                .where(Infrastructure.infrastructure_type == itype)
                .where(geo_func.ST_Intersects(Infrastructure.geometry, row.flood_intersection))
            ) or 0

        affected_hospitals = _count_infra(InfrastructureType.HOSPITAL)
        affected_schools = _count_infra(InfrastructureType.SCHOOL)
        affected_bridges = _count_infra(InfrastructureType.BRIDGE)

        estimated_damage = flooded_area_rai * asset_value_per_rai * damage_factor * severity_factor

        if ratio >= 0.5 or affected_population >= 5000:
            risk_level = RiskLevel.SEVERE
        elif ratio >= 0.25 or affected_population >= 1000:
            risk_level = RiskLevel.HIGH
        elif ratio >= 0.05 or affected_population >= 100:
            risk_level = RiskLevel.MODERATE
        else:
            risk_level = RiskLevel.LOW

        assessment = ImpactAssessment(
            event_id=event_id,
            admin_area_id=row.id,
            flooded_area_sq_km=round(flooded_sq_km, 4),
            flooded_area_rai=round(flooded_area_rai, 2),
            affected_population=int(affected_population),
            affected_households=int(affected_households),
            affected_agriculture_rai=round(agriculture_rai, 2),
            affected_road_km=round(road_km, 3),
            affected_hospitals=affected_hospitals,
            affected_schools=affected_schools,
            affected_bridges=affected_bridges,
            estimated_damage=round(estimated_damage, 2),
            risk_level=risk_level,
            confidence_score=confidence_score,
        )
        db.add(assessment)
        results.append(assessment)

    db.commit()
    for assessment in results:
        db.refresh(assessment)
    return results
