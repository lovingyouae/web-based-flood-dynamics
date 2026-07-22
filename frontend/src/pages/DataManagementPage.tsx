import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { getApiErrorMessage } from "@/api/client";
import { listFloodEvents } from "@/api/floodEvents";
import { createFloodExtent } from "@/api/floodExtents";
import { Card } from "@/components/common/Card";
import { EmptyState } from "@/components/common/EmptyState";
import { GeoJsonUploadForm } from "@/features/flood-events/GeoJsonUploadForm";
import { useToastStore } from "@/stores/toastStore";

export function DataManagementPage() {
  const eventsQuery = useQuery({ queryKey: ["flood-events"], queryFn: listFloodEvents });
  const [eventId, setEventId] = useState("");
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const importMutation = useMutation({
    mutationFn: (data: { analysisDate: string; method: string; geometry: Record<string, unknown> }) =>
      createFloodExtent({ event_id: eventId, analysis_date: data.analysisDate, method: data.method, geometry: data.geometry }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flood-extents", eventId] });
      pushToast("นำเข้าข้อมูลสำเร็จ", "success");
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "นำเข้าไม่สำเร็จ"), "error"),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">จัดการข้อมูลนำเข้า</h1>
        <p className="text-sm text-slate-400">นำเข้าขอบเขตพื้นที่น้ำท่วมจากไฟล์ GeoJSON เข้าสู่เหตุการณ์ที่เลือก</p>
      </div>

      <Card title="1. เลือกเหตุการณ์ปลายทาง">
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

      {!eventId ? (
        <EmptyState title="กรุณาเลือกเหตุการณ์ก่อนนำเข้าข้อมูล" />
      ) : (
        <Card title="2. นำเข้าไฟล์ GeoJSON" subtitle="ระบบจะตรวจสอบ Geometry และคำนวณพื้นที่ให้อัตโนมัติ">
          <GeoJsonUploadForm
            submitting={importMutation.isPending}
            onSubmit={(data) => importMutation.mutateAsync(data).then(() => undefined)}
          />
        </Card>
      )}

      <Card title="รูปแบบไฟล์อื่นที่รองรับในระยะถัดไป">
        <p className="text-sm text-slate-500">
          การนำเข้า Shapefile (.zip), CSV (พิกัด Latitude/Longitude), GeoTIFF และ DEM ยังอยู่ระหว่างการพัฒนา
          ปัจจุบันระบบรองรับเฉพาะไฟล์ GeoJSON สำหรับขอบเขตพื้นที่น้ำท่วมเท่านั้น
        </p>
      </Card>
    </div>
  );
}
