"""Seed the database with sample data for local development and demos.

All data here is synthetic / illustrative. Administrative boundaries are
simplified rectangles placed at the approximate real-world location of each
area (not authoritative survey boundaries), so the map displays sensibly over
Thailand while keeping the dataset easy to reason about and regenerate.

Run inside the backend container after migrations have applied:
    docker compose exec backend python scripts/seed_data.py
"""
import datetime as dt
import math
import sys
import uuid
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from geoalchemy2.shape import from_shape
from shapely.geometry import LineString, Point, Polygon, box
from sqlalchemy import select

from app.core.database import SessionLocal
from app.core.security import hash_password
from app.models.administrative_area import AdministrativeArea, AdminLevel
from app.models.flood_event import FloodEvent, FloodEventStatus
from app.models.flood_extent import FloodExtent
from app.models.infrastructure import Infrastructure, InfrastructureType
from app.models.land_use import LandUseArea
from app.models.telemetry import TelemetryReading, TelemetryStation, StationStatus
from app.models.user import User, UserRole

RNG_SEED = 42


def geom(shape_obj):
    return from_shape(shape_obj, srid=4326)


def split_box(bbox, direction="h"):
    minx, miny, maxx, maxy = bbox
    if direction == "h":
        midx = (minx + maxx) / 2
        return (minx, miny, midx, maxy), (midx, miny, maxx, maxy)
    midy = (miny + maxy) / 2
    return (minx, miny, maxx, midy), (minx, midy, maxx, maxy)


PROVINCES = [
    {
        "code": "14",
        "name": "พระนครศรีอยุธยา",
        "bbox": (100.45, 14.28, 100.65, 14.45),
        "population": 800_000,
        "districts": [
            {"code": "1401", "name": "พระนครศรีอยุธยา", "population": 140_000,
             "subdistricts": [
                 {"code": "140101", "name": "ประตูชัย", "population": 18_000},
                 {"code": "140102", "name": "หัวรอ", "population": 15_500},
             ]},
            {"code": "1407", "name": "บางปะอิน", "population": 120_000,
             "subdistricts": [
                 {"code": "140701", "name": "บ้านโพ", "population": 21_000},
                 {"code": "140702", "name": "คลองจิก", "population": 13_200},
             ]},
        ],
    },
    {
        "code": "12",
        "name": "นนทบุรี",
        "bbox": (100.38, 13.78, 100.58, 13.95),
        "population": 1_250_000,
        "districts": [
            {"code": "1201", "name": "เมืองนนทบุรี", "population": 260_000,
             "subdistricts": [
                 {"code": "120101", "name": "สวนใหญ่", "population": 22_500},
                 {"code": "120102", "name": "ตลาดขวัญ", "population": 19_800},
             ]},
            {"code": "1203", "name": "ปากเกร็ด", "population": 210_000,
             "subdistricts": [
                 {"code": "120301", "name": "ปากเกร็ด", "population": 24_000},
                 {"code": "120302", "name": "บางพูด", "population": 17_600},
             ]},
        ],
    },
    {
        "code": "13",
        "name": "ปทุมธานี",
        "bbox": (100.48, 13.98, 100.68, 14.15),
        "population": 1_150_000,
        "districts": [
            {"code": "1301", "name": "เมืองปทุมธานี", "population": 150_000,
             "subdistricts": [
                 {"code": "130101", "name": "บางปรอก", "population": 16_000},
                 {"code": "130102", "name": "บ้านใหม่", "population": 14_300},
             ]},
            {"code": "1304", "name": "ลาดหลุมแก้ว", "population": 60_000,
             "subdistricts": [
                 {"code": "130401", "name": "ลาดหลุมแก้ว", "population": 9_500},
                 {"code": "130402", "name": "คูบางหลวง", "population": 7_200},
             ]},
        ],
    },
]

STATIONS = [
    {"code": "C.29A", "name": "อยุธยา (เกาะเมือง)", "river": "แม่น้ำเจ้าพระยา", "basin": "เจ้าพระยา",
     "province_code": "14", "lon": 100.5689, "lat": 14.3532, "bank": 8.5, "warning": 6.5, "critical": 7.5},
    {"code": "C.35", "name": "บางปะอิน", "river": "แม่น้ำเจ้าพระยา", "basin": "เจ้าพระยา",
     "province_code": "14", "lon": 100.5789, "lat": 14.2306, "bank": 8.0, "warning": 6.2, "critical": 7.2},
    {"code": "C.13.1", "name": "บางไทร", "river": "แม่น้ำเจ้าพระยา", "basin": "เจ้าพระยา",
     "province_code": "14", "lon": 100.4611, "lat": 14.1897, "bank": 7.8, "warning": 6.0, "critical": 7.0},
    {"code": "T.NBI.1", "name": "เมืองนนทบุรี", "river": "แม่น้ำเจ้าพระยา", "basin": "เจ้าพระยา",
     "province_code": "12", "lon": 100.4933, "lat": 13.8622, "bank": 2.9, "warning": 2.2, "critical": 2.6},
    {"code": "T.NBI.2", "name": "ปากเกร็ด", "river": "แม่น้ำเจ้าพระยา", "basin": "เจ้าพระยา",
     "province_code": "12", "lon": 100.4989, "lat": 13.9147, "bank": 2.8, "warning": 2.1, "critical": 2.5},
    {"code": "T.NBI.3", "name": "บางบัวทอง", "river": "คลองพระพิมล", "basin": "เจ้าพระยา",
     "province_code": "12", "lon": 100.4147, "lat": 13.9067, "bank": 2.5, "warning": 1.9, "critical": 2.3},
    {"code": "T.PTE.1", "name": "เมืองปทุมธานี", "river": "แม่น้ำเจ้าพระยา", "basin": "เจ้าพระยา",
     "province_code": "13", "lon": 100.5250, "lat": 14.0208, "bank": 3.2, "warning": 2.4, "critical": 2.8},
    {"code": "T.PTE.2", "name": "ลาดหลุมแก้ว", "river": "แม่น้ำเจ้าพระยา", "basin": "เจ้าพระยา",
     "province_code": "13", "lon": 100.3811, "lat": 13.9628, "bank": 3.0, "warning": 2.3, "critical": 2.7},
    {"code": "T.PTE.3", "name": "คลองหลวง", "river": "คลองรังสิตประยูรศักดิ์", "basin": "เจ้าพระยา",
     "province_code": "13", "lon": 100.6167, "lat": 14.0742, "bank": 2.6, "warning": 2.0, "critical": 2.4},
    {"code": "T.PTE.4", "name": "ธัญบุรี", "river": "คลองรังสิตประยูรศักดิ์", "basin": "เจ้าพระยา",
     "province_code": "13", "lon": 100.6389, "lat": 14.0044, "bank": 2.5, "warning": 1.9, "critical": 2.3},
]


def status_for(level: float, warning: float, critical: float) -> StationStatus:
    if level >= critical:
        return StationStatus.CRITICAL
    if level >= warning:
        return StationStatus.WATCH
    return StationStatus.NORMAL


def seed_users(db) -> None:
    if db.scalar(select(User).limit(1)) is not None:
        print("users: already seeded, skipping")
        return
    users = [
        User(email="admin@flood.go.th", password_hash=hash_password("Admin@12345"),
             full_name="ผู้ดูแลระบบ", role=UserRole.ADMINISTRATOR, organization="GISTDA"),
        User(email="analyst@flood.go.th", password_hash=hash_password("Analyst@12345"),
             full_name="นักวิเคราะห์ข้อมูล", role=UserRole.ANALYST, organization="GISTDA"),
        User(email="viewer@flood.go.th", password_hash=hash_password("Viewer@12345"),
             full_name="ผู้ใช้งานทั่วไป", role=UserRole.VIEWER, organization="GISTDA"),
    ]
    db.add_all(users)
    db.commit()
    print(f"users: created {len(users)}")


def seed_administrative_areas(db) -> dict[str, uuid.UUID]:
    if db.scalar(select(AdministrativeArea).limit(1)) is not None:
        print("administrative_areas: already seeded, skipping")
        return {a.admin_code: a.id for a in db.scalars(select(AdministrativeArea)).all()}

    code_to_id: dict[str, uuid.UUID] = {}
    created = 0
    for province in PROVINCES:
        province_poly = box(*province["bbox"])
        province_row = AdministrativeArea(
            admin_code=province["code"], admin_name=province["name"], admin_level=AdminLevel.PROVINCE,
            province_code=province["code"], population=province["population"],
            households=round(province["population"] / 3.1), geometry=geom(province_poly),
        )
        db.add(province_row)
        db.flush()
        code_to_id[province["code"]] = province_row.id
        created += 1

        district_boxes = split_box(province["bbox"], "h")
        for district, dbox in zip(province["districts"], district_boxes):
            district_poly = box(*dbox)
            district_row = AdministrativeArea(
                admin_code=district["code"], admin_name=district["name"], admin_level=AdminLevel.DISTRICT,
                province_code=province["code"], district_code=district["code"],
                population=district["population"], households=round(district["population"] / 3.1),
                geometry=geom(district_poly),
            )
            db.add(district_row)
            db.flush()
            code_to_id[district["code"]] = district_row.id
            created += 1

            sub_boxes = split_box(dbox, "v")
            for subdistrict, sbox in zip(district["subdistricts"], sub_boxes):
                sub_poly = box(*sbox)
                sub_row = AdministrativeArea(
                    admin_code=subdistrict["code"], admin_name=subdistrict["name"],
                    admin_level=AdminLevel.SUBDISTRICT, province_code=province["code"],
                    district_code=district["code"], subdistrict_code=subdistrict["code"],
                    population=subdistrict["population"], households=round(subdistrict["population"] / 3.1),
                    geometry=geom(sub_poly),
                )
                db.add(sub_row)
                db.flush()
                code_to_id[subdistrict["code"]] = sub_row.id
                created += 1

    db.commit()
    print(f"administrative_areas: created {created}")
    return code_to_id


def seed_telemetry(db) -> list[TelemetryStation]:
    if db.scalar(select(TelemetryStation).limit(1)) is not None:
        print("telemetry_stations: already seeded, skipping")
        return db.scalars(select(TelemetryStation)).all()

    stations: list[TelemetryStation] = []
    for s in STATIONS:
        station = TelemetryStation(
            station_code=s["code"], station_name=s["name"], river_name=s["river"], basin_name=s["basin"],
            province_code=s["province_code"], bank_level=s["bank"], warning_level=s["warning"],
            critical_level=s["critical"], geometry=geom(Point(s["lon"], s["lat"])),
            data_source="กรมชลประทาน (จำลอง)", is_active=True,
        )
        db.add(station)
        stations.append(station)
    db.flush()

    now = dt.datetime(2026, 7, 22, 6, 0, tzinfo=dt.timezone.utc)
    readings_created = 0
    for i, station in enumerate(stations):
        baseline = station.warning_level * 0.75
        amplitude = (station.critical_level - baseline) * 0.9
        for step in range(120):  # 30 days, every 6 hours
            measured_at = now - dt.timedelta(hours=6 * (119 - step))
            phase = (step / 120) * 2 * math.pi * 2 + i
            rising_trend = (step / 120) * amplitude * 0.6
            level = round(baseline + rising_trend + amplitude * 0.3 * math.sin(phase), 2)
            level = max(level, 0.1)
            reading = TelemetryReading(
                station_id=station.id,
                measured_at=measured_at,
                water_level=level,
                discharge=round(level * 120 + i * 15, 1),
                rainfall=round(max(0.0, 5 * math.sin(phase / 2)), 1),
                status=status_for(level, station.warning_level, station.critical_level),
            )
            db.add(reading)
            readings_created += 1

    db.commit()
    print(f"telemetry_stations: created {len(stations)}; telemetry_readings: created {readings_created}")
    return stations


def seed_flood_events_and_extents(db, admin_ids: dict[str, uuid.UUID]) -> None:
    if db.scalar(select(FloodEvent).limit(1)) is not None:
        print("flood_events: already seeded, skipping")
        return

    admin_row = db.scalar(select(User).where(User.role == UserRole.ADMINISTRATOR))

    event_active = FloodEvent(
        event_code="FL-2026-001",
        event_name="น้ำท่วมลุ่มเจ้าพระยาตอนล่าง กรกฎาคม 2569 (จำลอง)",
        description="เหตุการณ์จำลองสำหรับการทดสอบระบบ อ้างอิงพื้นที่ลุ่มน้ำเจ้าพระยาตอนล่าง",
        start_date=dt.date(2026, 7, 15),
        end_date=None,
        status=FloodEventStatus.ACTIVE,
        province_codes=["14", "13"],
        source="ข้อมูลจำลองเพื่อการพัฒนา",
        created_by=admin_row.id if admin_row else None,
    )
    event_closed = FloodEvent(
        event_code="FL-2026-000",
        event_name="น้ำท่วมนนทบุรี มิถุนายน 2569 (จำลอง)",
        description="เหตุการณ์จำลองที่ปิดเคสแล้ว ใช้สำหรับสาธิตรายงานย้อนหลัง",
        start_date=dt.date(2026, 6, 1),
        end_date=dt.date(2026, 6, 20),
        status=FloodEventStatus.CLOSED,
        province_codes=["12"],
        source="ข้อมูลจำลองเพื่อการพัฒนา",
        created_by=admin_row.id if admin_row else None,
    )
    db.add_all([event_active, event_closed])
    db.flush()

    # Flood polygon overlapping the Ayutthaya subdistricts (140101, 140102) and part of Pathum Thani.
    flood_poly_1 = Polygon(
        [
            (100.50, 14.30), (100.62, 14.30), (100.62, 14.40), (100.50, 14.40), (100.50, 14.30),
        ]
    )
    flood_poly_2 = Polygon(
        [
            (100.52, 14.00), (100.60, 14.00), (100.60, 14.08), (100.52, 14.08), (100.52, 14.00),
        ]
    )

    extents = [
        FloodExtent(
            event_id=event_active.id, analysis_date=dt.date(2026, 7, 16), method="sar_threshold_mock",
            threshold=-16.0, confidence_score=0.78, area_sq_km=0.0, geometry=geom(flood_poly_1),
            metadata_json={"note": "ผลวิเคราะห์จำลอง ยังไม่ใช้ข้อมูลดาวเทียมจริง"},
        ),
        FloodExtent(
            event_id=event_active.id, analysis_date=dt.date(2026, 7, 20), method="sar_threshold_mock",
            threshold=-16.0, confidence_score=0.82, area_sq_km=0.0, geometry=geom(flood_poly_2),
            metadata_json={"note": "ผลวิเคราะห์จำลอง ยังไม่ใช้ข้อมูลดาวเทียมจริง"},
        ),
    ]
    db.add_all(extents)
    db.commit()

    # Compute actual sq km from geometry using PostGIS so area_sq_km isn't left at 0.
    from geoalchemy2 import functions as geo_func
    for extent in extents:
        area = db.scalar(select(geo_func.ST_Area(geo_func.ST_GeogFromWKB(extent.geometry)) / 1_000_000.0))
        extent.area_sq_km = round(area or 0.0, 4)
    db.commit()
    print("flood_events: created 2; flood_extents: created 2")


def seed_land_use_and_infrastructure(db) -> None:
    if db.scalar(select(LandUseArea).limit(1)) is not None:
        print("land_use_areas/infrastructure: already seeded, skipping")
        return

    land_use = [
        LandUseArea(land_use_code="AGR", land_use_name="พื้นที่นาข้าว", land_use_group="เกษตรกรรม",
                    asset_value_per_rai=25_000, geometry=geom(box(100.48, 14.28, 100.58, 14.36))),
        LandUseArea(land_use_code="COM", land_use_name="ชุมชนเมืองอยุธยา", land_use_group="ชุมชน",
                    asset_value_per_rai=1_200_000, geometry=geom(box(100.555, 14.345, 100.585, 14.365))),
        LandUseArea(land_use_code="IND", land_use_name="นิคมอุตสาหกรรม (จำลอง)", land_use_group="อุตสาหกรรม",
                    asset_value_per_rai=4_500_000, geometry=geom(box(100.595, 14.31, 100.62, 14.335))),
        LandUseArea(land_use_code="AGR", land_use_name="พื้นที่เกษตรปทุมธานี", land_use_group="เกษตรกรรม",
                    asset_value_per_rai=27_000, geometry=geom(box(100.52, 14.00, 100.60, 14.06))),
    ]
    db.add_all(land_use)

    infrastructure = [
        Infrastructure(infrastructure_type=InfrastructureType.HOSPITAL, name="โรงพยาบาลพระนครศรีอยุธยา (จำลอง)",
                       province_code="14", estimated_value=800_000_000,
                       geometry=geom(Point(100.567, 14.352))),
        Infrastructure(infrastructure_type=InfrastructureType.SCHOOL, name="โรงเรียนอยุธยาวิทยาลัย (จำลอง)",
                       province_code="14", estimated_value=150_000_000,
                       geometry=geom(Point(100.572, 14.358))),
        Infrastructure(infrastructure_type=InfrastructureType.BRIDGE, name="สะพานสมเด็จพระนเรศวรมหาราช (จำลอง)",
                       province_code="14", estimated_value=60_000_000,
                       geometry=geom(Point(100.565, 14.349))),
        Infrastructure(infrastructure_type=InfrastructureType.ROAD, name="ถนนสายเอเชีย (ช่วงอยุธยา, จำลอง)",
                       province_code="14", estimated_value=200_000_000,
                       geometry=geom(LineString([(100.50, 14.32), (100.56, 14.35), (100.61, 14.38)]))),
        Infrastructure(infrastructure_type=InfrastructureType.SCHOOL, name="โรงเรียนปทุมธานี (จำลอง)",
                       province_code="13", estimated_value=120_000_000,
                       geometry=geom(Point(100.527, 14.023))),
        Infrastructure(infrastructure_type=InfrastructureType.ROAD, name="ถนนพหลโยธิน (ช่วงปทุมธานี, จำลอง)",
                       province_code="13", estimated_value=180_000_000,
                       geometry=geom(LineString([(100.53, 14.00), (100.56, 14.03), (100.58, 14.07)]))),
    ]
    db.add_all(infrastructure)
    db.commit()
    print(f"land_use_areas: created {len(land_use)}; infrastructure: created {len(infrastructure)}")


def main() -> None:
    db = SessionLocal()
    try:
        seed_users(db)
        admin_ids = seed_administrative_areas(db)
        seed_telemetry(db)
        seed_flood_events_and_extents(db, admin_ids)
        seed_land_use_and_infrastructure(db)
        print("Seed complete.")
    finally:
        db.close()


if __name__ == "__main__":
    main()
