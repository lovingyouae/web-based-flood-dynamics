# 🌊 Flood Monitoring System (ระบบติดตามและวิเคราะห์สถานการณ์น้ำท่วม)

ระบบต้นแบบ (MVP) สำหรับติดตาม วิเคราะห์ และประเมินผลกระทบจากสถานการณ์น้ำท่วม โดยใช้ข้อมูลภูมิประเทศ
สถานีโทรมาตร ภาพถ่ายดาวเทียม (จำลอง) และข้อมูลเศรษฐกิจ-สังคม แสดงผลบนแผนที่เชิงโต้ตอบ

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
![React](https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-61dafb)
![FastAPI](https://img.shields.io/badge/backend-FastAPI-009688)
![PostGIS](https://img.shields.io/badge/database-PostgreSQL%20%2B%20PostGIS-336791)
![Docker](https://img.shields.io/badge/deploy-Docker%20Compose-2496ED)

> ⚠️ ผลการวิเคราะห์และการประเมินความเสียหายในระบบนี้เป็นการประเมินเบื้องต้นจากข้อมูลจำลองเพื่อการพัฒนา
> ไม่ถือเป็นข้อมูลยืนยันความเสียหายอย่างเป็นทางการ

**🔗 [Live static demo (GitHub Pages)](https://lovingyouae.github.io/web-based-flood-dynamics/)**
— UI เท่านั้น ไม่มี backend เชื่อมต่อจริง (ดู [ข้อจำกัดของ Demo](#-ข้อจำกัดของ-static-demo))

## สารบัญ

- [ภาพหน้าจอ](#-ภาพหน้าจอ)
- [ฟีเจอร์หลัก](#-ฟีเจอร์หลัก)
- [สถาปัตยกรรมและเทคโนโลยี](#️-สถาปัตยกรรมและเทคโนโลยี)
- [เริ่มต้นใช้งานด้วย Docker](#-เริ่มต้นใช้งานด้วย-docker-แนะนำ)
- [การพัฒนาแบบไม่ใช้ Docker](#-การพัฒนาแบบไม่ใช้-docker-ทางเลือก)
- [การทดสอบ](#-การทดสอบ)
- [โครงสร้างโปรเจกต์](#-โครงสร้างโปรเจกต์)
- [เอกสารเพิ่มเติม](#-เอกสารเพิ่มเติม)
- [สิ่งที่ยังใช้ข้อมูล/บริการจำลอง](#-สิ่งที่ยังใช้ข้อมูลบริการจำลอง-mock-ใน-mvp-นี้)
- [ข้อจำกัดของ Static Demo](#-ข้อจำกัดของ-static-demo)
- [License](#license)

## 📸 ภาพหน้าจอ

| แดชบอร์ด | แผนที่เชิงโต้ตอบ |
| --- | --- |
| ![Dashboard](docs/screenshots/dashboard.png) | ![Map](docs/screenshots/map.png) |

| หน้าเข้าสู่ระบบ | ประเมินผลกระทบ (Spatial Overlay) |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![Impact Assessment](docs/screenshots/impact-assessment.png) |

## ✨ ฟีเจอร์หลัก

- 🔐 ระบบผู้ใช้งานและสิทธิ์แบบ Role-based (Administrator / Analyst / Viewer) พร้อม JWT Access + Refresh Token
- 🗺️ แผนที่เชิงโต้ตอบ (Leaflet ผ่าน Map Adapter) — Base map หลายแบบ, ขอบเขตการปกครอง, สถานีโทรมาตร,
  ขอบเขตน้ำท่วม, Layer Control, Legend, ค้นหา/ซูมไปยังพื้นที่, วาดขอบเขตพื้นที่ศึกษา, Full-screen
- 📊 แดชบอร์ดสรุปสถานการณ์ พร้อมกราฟระดับน้ำย้อนหลังและพื้นที่น้ำท่วมตามช่วงเวลา
- 🌊 จัดการเหตุการณ์น้ำท่วม (CRUD) พร้อม Timeline และสรุปผลกระทบ
- 📡 ติดตามสถานีโทรมาตรและระดับน้ำ พร้อมสถานะ ปกติ/เฝ้าระวัง/วิกฤต และแนวโน้ม
- 🛰️ วิเคราะห์ภาพถ่ายดาวเทียม (จำลอง) — กำหนดพื้นที่ศึกษา วันที่ก่อน/หลังเกิดเหตุ แล้วบันทึกผลเป็นขอบเขตน้ำท่วม
- 📈 ประเมินผลกระทบด้วย Spatial Overlay จริงบน PostGIS — ประชากร ครัวเรือน พื้นที่เกษตร ถนน
  โรงพยาบาล โรงเรียน สะพาน และมูลค่าความเสียหายเบื้องต้น
- 📄 ส่งออกรายงานเป็น PDF, CSV และ GeoJSON
- 📥 นำเข้าขอบเขตน้ำท่วมจากไฟล์ GeoJSON
- ⚙️ หน้า Administration สำหรับจัดการผู้ใช้ แหล่งข้อมูล และดู Audit Log

## 🏗️ สถาปัตยกรรมและเทคโนโลยี

| ส่วนประกอบ | เทคโนโลยี |
| --- | --- |
| Front-end | React 18, TypeScript (strict), Vite, Tailwind CSS, Leaflet/React-Leaflet, TanStack Query, Zustand, React Hook Form + Zod, ECharts |
| Back-end | Python, FastAPI, SQLAlchemy 2, GeoAlchemy2, Pydantic v2, Alembic, GeoPandas, Shapely, Rasterio |
| Database | PostgreSQL + PostGIS |
| Queue/Cache | Redis, Celery (โครงสร้างพร้อมใช้งาน) |
| ภาพถ่ายดาวเทียม | Google Earth Engine ผ่าน Provider interface (ใช้ Mock Provider เป็นค่าเริ่มต้น) |
| Container | Docker, Docker Compose |

รายละเอียดเชิงลึกดูที่ [docs/architecture.md](docs/architecture.md)

## 🚀 เริ่มต้นใช้งานด้วย Docker (แนะนำ)

### ข้อกำหนดเบื้องต้น

- Docker Desktop (Docker Engine 24+ และ Docker Compose v2)

### ขั้นตอน

```bash
# 1. คัดลอกไฟล์ environment ตัวอย่าง
cp .env.example .env

# 2. เริ่มระบบทั้งหมด (database, redis, backend, worker, frontend)
docker compose up --build

# 3. รอจนกว่า backend จะรัน migration เสร็จ (ดู log "Application startup complete")
#    จากนั้นสร้างข้อมูลตัวอย่าง (รันครั้งเดียว หลัง container backend ทำงานแล้ว)
docker compose exec backend python scripts/seed_data.py
```

เมื่อระบบพร้อมใช้งาน เข้าถึงได้ที่

| บริการ | URL |
| --- | --- |
| Front-end | http://localhost:5173 |
| Back-end API | http://localhost:8000 |
| API Documentation (Swagger UI) | http://localhost:8000/docs |
| Health check | http://localhost:8000/health |

### บัญชีผู้ใช้ทดสอบ (สร้างโดย seed script)

| บทบาท | อีเมล | รหัสผ่าน |
| --- | --- | --- |
| ผู้ดูแลระบบ (Administrator) | admin@flood.go.th | Admin@12345 |
| นักวิเคราะห์ (Analyst) | analyst@flood.go.th | Analyst@12345 |
| ผู้ใช้งานทั่วไป (Viewer) | viewer@flood.go.th | Viewer@12345 |

## 💻 การพัฒนาแบบไม่ใช้ Docker (ทางเลือก)

<details>
<summary>Back-end</summary>

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate   # Windows
pip install -r requirements.txt
alembic upgrade head
python scripts/seed_data.py
uvicorn app.main:app --reload
```

ต้องมี PostgreSQL + PostGIS รันอยู่ตาม `DATABASE_URL` ใน `.env`
</details>

<details>
<summary>Front-end</summary>

```bash
cd frontend
npm install
npm run dev
```
</details>

## 🧪 การทดสอบ

```bash
# Back-end (ต้องมี PostgreSQL/PostGIS ที่เข้าถึงได้ตาม DATABASE_URL)
docker compose exec backend pytest

# Front-end
cd frontend
npm run test
npm run lint
npm run build
```

## 📁 โครงสร้างโปรเจกต์

```text
.
├── frontend/       React + TypeScript + Vite
├── backend/        FastAPI + SQLAlchemy + Alembic
├── data/           sample/uploads/processed (mounted volumes)
├── docs/           เอกสารสถาปัตยกรรม, API, database, screenshots
├── docker-compose.yml
├── .env.example
└── LICENSE
```

## 📚 เอกสารเพิ่มเติม

- [docs/architecture.md](docs/architecture.md) — สถาปัตยกรรมระบบโดยละเอียด
- [docs/database.md](docs/database.md) — โครงสร้างฐานข้อมูลและ Spatial Overlay
- [docs/api.md](docs/api.md) — รายการ API Endpoint
- [docs/deployment.md](docs/deployment.md) — การติดตั้งและ Deploy

## 🎭 สิ่งที่ยังใช้ข้อมูล/บริการจำลอง (Mock) ใน MVP นี้

- **Google Earth Engine**: ปิดใช้งานตามค่าเริ่มต้น (`GEE_ENABLED=false`) ระบบใช้ `MockProcessingProvider`
  สร้างขอบเขตน้ำท่วมจำลองภายในพื้นที่ศึกษาที่ผู้ใช้กำหนด แทนการประมวลผลภาพถ่ายดาวเทียมจริง
- **วิเคราะห์อุทกวิทยา (Flow Direction/Accumulation จาก DEM)**: ยังไม่ได้พัฒนา (แสดงเป็นหน้า "อยู่ระหว่างการพัฒนา")
- **การนำเข้าข้อมูล**: รองรับเฉพาะไฟล์ GeoJSON สำหรับขอบเขตน้ำท่วม ยังไม่รองรับ Shapefile/CSV/GeoTIFF/DEM
- **Celery worker**: มีโครงสร้างและเชื่อมต่อ Redis พร้อมใช้งาน แต่ยังไม่มีการประมวลผลแบบ Background Task จริง
- **การซิงค์ข้อมูลสถานีโทรมาตรจาก API ภายนอก**: endpoint `/telemetry/sync` เป็น stub ที่ยังไม่ได้เชื่อมต่อจริง
- **เครื่องมือแผนที่บางส่วน**: ยังไม่มี Measure Distance/Area, Compare Before-After, Timeline Slider, Export Current Map
- **ขอบเขตการปกครอง**: เป็นรูปสี่เหลี่ยมประมาณตำแหน่งจริง ไม่ใช่ขอบเขตสำรวจจริงจากกรมการปกครอง

## 🌐 ข้อจำกัดของ Static Demo

[GitHub Pages ด้านบน](https://lovingyouae.github.io/web-based-flood-dynamics/) เป็นการ deploy เฉพาะ
Front-end แบบ Static เท่านั้น **ไม่มี Back-end จริงบน Internet รองรับ** ดังนั้นหน้า Login และหน้าที่ต้องดึงข้อมูล
จะแสดง Error State เนื่องจากเรียก API ไปที่ `http://localhost:8000` ไม่สำเร็จ — ใช้สำหรับดู UI/UX เท่านั้น
หากต้องการใช้งานฟังก์ชันจริงทั้งหมด ให้รันด้วย Docker Compose ตามขั้นตอนด้านบน

## License

เผยแพร่ภายใต้ [MIT License](LICENSE)
