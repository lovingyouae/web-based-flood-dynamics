import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { listFloodEvents } from "@/api/floodEvents";
import { Card } from "@/components/common/Card";
import { EmptyState } from "@/components/common/EmptyState";
import { formatThaiDate } from "@/utils/format";
import { downloadFromApi } from "@/utils/download";

export function ReportsPage() {
  const eventsQuery = useQuery({ queryKey: ["flood-events"], queryFn: listFloodEvents });
  const [eventId, setEventId] = useState("");
  const event = (eventsQuery.data ?? []).find((e) => e.id === eventId);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">รายงาน</h1>
        <p className="text-sm text-slate-400">ส่งออกรายงานสรุปเหตุการณ์น้ำท่วมเป็น PDF, CSV หรือ GeoJSON</p>
      </div>

      <Card title="เลือกเหตุการณ์">
        <select
          value={eventId}
          onChange={(e) => setEventId(e.target.value)}
          className="w-full max-w-md rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        >
          <option value="">-- เลือกเหตุการณ์ --</option>
          {(eventsQuery.data ?? []).map((e) => (
            <option key={e.id} value={e.id}>
              {e.event_code} - {e.event_name}
            </option>
          ))}
        </select>
      </Card>

      {!event ? (
        <EmptyState title="กรุณาเลือกเหตุการณ์เพื่อสร้างรายงาน" />
      ) : (
        <Card title={event.event_name} subtitle={`เริ่มต้น ${formatThaiDate(event.start_date)}`}>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => downloadFromApi(`/reports/flood-event/${event.id}/pdf`, `${event.event_code}.pdf`)}
              className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
            >
              ดาวน์โหลดรายงาน PDF
            </button>
            <button
              onClick={() => downloadFromApi(`/reports/flood-event/${event.id}/csv`, `${event.event_code}.csv`)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
            >
              ดาวน์โหลด CSV
            </button>
            <button
              onClick={() => downloadFromApi(`/reports/flood-event/${event.id}/geojson`, `${event.event_code}.geojson`)}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
            >
              ดาวน์โหลด GeoJSON
            </button>
          </div>
          <p className="mt-4 text-xs text-slate-400">
            ผลการวิเคราะห์และการประเมินความเสียหายเป็นการประเมินเบื้องต้นจากข้อมูลที่ระบบได้รับ ณ เวลาที่ประมวลผล
            ไม่ถือเป็นข้อมูลยืนยันความเสียหายอย่างเป็นทางการ
          </p>
        </Card>
      )}
    </div>
  );
}
