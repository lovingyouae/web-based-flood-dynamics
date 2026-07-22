import { useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { getApiErrorMessage } from "@/api/client";
import { listFloodEvents } from "@/api/floodEvents";
import { createFloodExtent } from "@/api/floodExtents";
import { startFloodExtentProcessing, type ProcessingJob } from "@/api/processing";
import { Card } from "@/components/common/Card";
import { MapView } from "@/components/map/MapView";
import { useToastStore } from "@/stores/toastStore";
import { formatNumber } from "@/utils/format";
import type { GeoJSONFeatureCollection } from "@/types";

const SATELLITES = [
  { value: "sentinel-1", label: "Sentinel-1 (SAR)" },
  { value: "sentinel-2", label: "Sentinel-2 (Optical)" },
  { value: "landsat-8", label: "Landsat-8" },
];

export function SatelliteAnalysisPage() {
  const pushToast = useToastStore((s) => s.push);
  const eventsQuery = useQuery({ queryKey: ["flood-events"], queryFn: listFloodEvents });

  const [eventId, setEventId] = useState("");
  const [aoi, setAoi] = useState<GeoJSONFeatureCollection | null>(null);
  const [beforeDate, setBeforeDate] = useState("");
  const [afterDate, setAfterDate] = useState("");
  const [satellite, setSatellite] = useState("sentinel-1");
  const [threshold, setThreshold] = useState("-16");
  const [cloudFilter, setCloudFilter] = useState(true);
  const [job, setJob] = useState<ProcessingJob | null>(null);

  const processMutation = useMutation({
    mutationFn: () =>
      startFloodExtentProcessing({
        event_id: eventId,
        aoi_geojson: aoi!.features[0]!.geometry,
        before_date: beforeDate,
        after_date: afterDate,
        satellite,
        threshold: Number(threshold),
        cloud_filter: cloudFilter,
      }),
    onSuccess: (result) => {
      setJob(result);
      if (result.status === "failed") {
        pushToast(result.error_message ?? "การประมวลผลล้มเหลว", "error");
      } else {
        pushToast("ประมวลผลสำเร็จ (ข้อมูลจำลอง)", "success");
      }
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "เริ่มการประมวลผลไม่สำเร็จ"), "error"),
  });

  const saveMutation = useMutation({
    mutationFn: () =>
      createFloodExtent({
        event_id: eventId,
        analysis_date: afterDate,
        method: `${satellite}_mock_processing`,
        threshold: Number(threshold),
        confidence_score: job?.output_result?.confidence_score,
        geometry: job!.output_result!.geometry,
      }),
    onSuccess: () => pushToast("บันทึกผลวิเคราะห์เป็นขอบเขตน้ำท่วมสำเร็จ", "success"),
    onError: (error) => pushToast(getApiErrorMessage(error, "บันทึกไม่สำเร็จ"), "error"),
  });

  function downloadGeoJson() {
    if (!job?.output_result) return;
    const blob = new Blob(
      [JSON.stringify({ type: "FeatureCollection", features: [{ type: "Feature", geometry: job.output_result.geometry, properties: {} }] })],
      { type: "application/geo+json" },
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "flood_extent_analysis.geojson";
    link.click();
    URL.revokeObjectURL(url);
  }

  const canSubmit = eventId && aoi && beforeDate && afterDate;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">วิเคราะห์ภาพถ่ายดาวเทียม</h1>
        <p className="text-sm text-slate-400">
          โหมดพัฒนา: ใช้ผู้ให้บริการข้อมูลจำลอง (Mock Provider) แทน Google Earth Engine จนกว่าจะตั้งค่า Service Account
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="กำหนดพารามิเตอร์การวิเคราะห์" className="lg:col-span-1">
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-sm text-slate-600">เหตุการณ์น้ำท่วม</label>
              <select
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              >
                <option value="">-- เลือกเหตุการณ์ --</option>
                {(eventsQuery.data ?? []).map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.event_code} - {event.event_name}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1 block text-sm text-slate-600">วันที่ก่อนเกิดเหตุ</label>
                <input type="date" value={beforeDate} onChange={(e) => setBeforeDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
              </div>
              <div>
                <label className="mb-1 block text-sm text-slate-600">วันที่หลังเกิดเหตุ</label>
                <input type="date" value={afterDate} onChange={(e) => setAfterDate(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-600">แหล่งภาพดาวเทียม</label>
              <select value={satellite} onChange={(e) => setSatellite(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm">
                {SATELLITES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-sm text-slate-600">ค่า Threshold (dB)</label>
              <input value={threshold} onChange={(e) => setThreshold(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-600">
              <input type="checkbox" checked={cloudFilter} onChange={(e) => setCloudFilter(e.target.checked)} />
              กรองเมฆ (Cloud Filtering)
            </label>
            <div className="rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-500">
              วาดพื้นที่ศึกษา (AOI) บนแผนที่ด้านขวา: คลิกเพื่อเพิ่มจุด ดับเบิลคลิกเพื่อปิดรูปหลายเหลี่ยม
              {aoi && <span className="mt-1 block text-emerald-600">กำหนดพื้นที่ศึกษาแล้ว</span>}
            </div>
            <button
              onClick={() => processMutation.mutate()}
              disabled={!canSubmit || processMutation.isPending}
              className="w-full rounded-lg bg-brand-600 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
            >
              {processMutation.isPending ? "กำลังประมวลผล..." : "เริ่มวิเคราะห์พื้นที่น้ำท่วม"}
            </button>
          </div>
        </Card>

        <div className="h-[420px] overflow-hidden rounded-xl border border-slate-200 lg:col-span-2">
          <MapView enableDraw drawnGeoJson={aoi} onDrawComplete={setAoi} />
        </div>
      </div>

      {job && (
        <Card title="ผลการวิเคราะห์" subtitle={`สถานะงาน: ${job.status}`}>
          {job.status === "failed" ? (
            <p className="text-sm text-rose-600">{job.error_message}</p>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="text-xs text-slate-400">พื้นที่น้ำก่อนเกิดเหตุ</p>
                  <p className="font-semibold">{formatNumber(job.output_result?.water_area_before_sq_km, 3)} ตร.กม.</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="text-xs text-slate-400">พื้นที่น้ำหลังเกิดเหตุ</p>
                  <p className="font-semibold">{formatNumber(job.output_result?.water_area_after_sq_km, 3)} ตร.กม.</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="text-xs text-slate-400">พื้นที่น้ำท่วมรวม</p>
                  <p className="font-semibold">{formatNumber(job.output_result?.area_sq_km, 3)} ตร.กม.</p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 text-sm">
                  <p className="text-xs text-slate-400">ระดับความเชื่อมั่น</p>
                  <p className="font-semibold">{Math.round((job.output_result?.confidence_score ?? 0) * 100)}%</p>
                </div>
              </div>
              <p className="text-xs text-amber-600">
                {(job.output_result?.metadata as { note?: string } | undefined)?.note}
              </p>
              <div className="flex flex-wrap gap-2">
                <button onClick={() => saveMutation.mutate()} disabled={saveMutation.isPending} className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm text-white hover:bg-brand-700 disabled:opacity-50">
                  บันทึกผลเป็นขอบเขตน้ำท่วม
                </button>
                <button onClick={downloadGeoJson} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50">
                  ดาวน์โหลด GeoJSON
                </button>
                <Link to={`/impact-assessment?event=${eventId}`} className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50">
                  นำผลไปประเมินผลกระทบ
                </Link>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
