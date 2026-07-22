"""Generates a preliminary flood-event PDF report using reportlab."""
import io

from reportlab.lib import colors
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet
from reportlab.lib.units import cm
from reportlab.platypus import Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle

from app.models.flood_event import FloodEvent
from app.models.impact_assessment import ImpactAssessment

DISCLAIMER = (
    "ผลการวิเคราะห์และการประเมินความเสียหายเป็นการประเมินเบื้องต้นจากข้อมูลที่ระบบได้รับ "
    "ณ เวลาที่ประมวลผล ไม่ถือเป็นข้อมูลยืนยันความเสียหายอย่างเป็นทางการ"
)


def build_flood_event_pdf(event: FloodEvent, assessments: list[ImpactAssessment], admin_names: dict) -> bytes:
    buffer = io.BytesIO()
    doc = SimpleDocTemplate(buffer, pagesize=A4, topMargin=1.5 * cm, bottomMargin=1.5 * cm)
    styles = getSampleStyleSheet()
    story = []

    story.append(Paragraph(f"รายงานเหตุการณ์น้ำท่วม: {event.event_name}", styles["Title"]))
    story.append(Spacer(1, 0.3 * cm))
    story.append(Paragraph(f"รหัสเหตุการณ์: {event.event_code}", styles["Normal"]))
    story.append(
        Paragraph(
            f"วันที่เริ่มต้น: {event.start_date.isoformat()}  "
            f"วันที่สิ้นสุด: {event.end_date.isoformat() if event.end_date else '-'}",
            styles["Normal"],
        )
    )
    story.append(Paragraph(f"สถานะ: {event.status}", styles["Normal"]))
    story.append(Paragraph(f"แหล่งข้อมูล: {event.source or '-'}", styles["Normal"]))
    story.append(Spacer(1, 0.5 * cm))

    story.append(Paragraph("สรุปพื้นที่และผลกระทบรายพื้นที่ปกครอง", styles["Heading2"]))
    table_data = [
        ["พื้นที่", "พื้นที่น้ำท่วม (ตร.กม.)", "ประชากรที่ได้รับผลกระทบ", "พื้นที่เกษตร (ไร่)", "มูลค่าความเสียหาย (บาท)"]
    ]
    total_area = total_pop = total_agri = total_damage = 0.0
    for a in assessments:
        name = admin_names.get(a.admin_area_id, str(a.admin_area_id))
        table_data.append(
            [name, f"{a.flooded_area_sq_km:.2f}", f"{a.affected_population:,}", f"{a.affected_agriculture_rai:,.1f}",
             f"{a.estimated_damage:,.0f}"]
        )
        total_area += a.flooded_area_sq_km
        total_pop += a.affected_population
        total_agri += a.affected_agriculture_rai
        total_damage += a.estimated_damage
    table_data.append(["รวม", f"{total_area:.2f}", f"{total_pop:,.0f}", f"{total_agri:,.1f}", f"{total_damage:,.0f}"])

    table = Table(table_data, hAlign="LEFT")
    table.setStyle(
        TableStyle(
            [
                ("BACKGROUND", (0, 0), (-1, 0), colors.HexColor("#1e3a5f")),
                ("TEXTCOLOR", (0, 0), (-1, 0), colors.white),
                ("FONTSIZE", (0, 0), (-1, -1), 8),
                ("GRID", (0, 0), (-1, -1), 0.5, colors.grey),
                ("BACKGROUND", (0, -1), (-1, -1), colors.HexColor("#eef2f7")),
            ]
        )
    )
    story.append(table)
    story.append(Spacer(1, 0.8 * cm))

    story.append(Paragraph("วิธีการประมวลผลและข้อจำกัด", styles["Heading2"]))
    story.append(
        Paragraph(
            "พื้นที่น้ำท่วมคำนวณจากการซ้อนทับเชิงพื้นที่ (Spatial Overlay) ระหว่างขอบเขตน้ำท่วมกับข้อมูลเขตการปกครอง "
            "ประชากร การใช้ประโยชน์ที่ดิน และโครงสร้างพื้นฐาน มูลค่าความเสียหายคำนวณจากสูตร "
            "พื้นที่น้ำท่วม x มูลค่าสินทรัพย์ต่อหน่วย x ค่าสัมประสิทธิ์ความเสียหาย x ค่าสัมประสิทธิ์ความรุนแรง",
            styles["Normal"],
        )
    )
    story.append(Spacer(1, 0.5 * cm))
    story.append(Paragraph(DISCLAIMER, styles["Italic"]))

    doc.build(story)
    return buffer.getvalue()
