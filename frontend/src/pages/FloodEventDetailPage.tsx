import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getApiErrorMessage } from "@/api/client";
import {
  deleteFloodEvent,
  getFloodEvent,
  getFloodEventSummary,
  getFloodEventTimeline,
  updateFloodEvent,
} from "@/api/floodEvents";
import { createFloodExtent, deleteFloodExtent, listFloodExtents } from "@/api/floodExtents";
import { Badge } from "@/components/common/Badge";
import { Card, StatCard } from "@/components/common/Card";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { LineChart } from "@/components/charts/LineChart";
import { FloodEventFormModal, type FloodEventFormValues } from "@/features/flood-events/FloodEventFormModal";
import { GeoJsonUploadForm } from "@/features/flood-events/GeoJsonUploadForm";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { formatCurrency, formatNumber, formatThaiDate, sqKmToRai, translateStatus } from "@/utils/format";
import { downloadFromApi } from "@/utils/download";

const STATUS_BADGE_TONE: Record<string, "slate" | "blue" | "amber" | "rose"> = {
  monitoring: "blue",
  active: "rose",
  receding: "amber",
  closed: "slate",
};

export function FloodEventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const role = useAuthStore((s) => s.user?.role);
  const canEdit = role === "administrator" || role === "analyst";
  const canDelete = role === "administrator";

  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [extentToDelete, setExtentToDelete] = useState<string | null>(null);

  const eventQuery = useQuery({ queryKey: ["flood-event", id], queryFn: () => getFloodEvent(id!), enabled: Boolean(id) });
  const summaryQuery = useQuery({
    queryKey: ["flood-event-summary", id],
    queryFn: () => getFloodEventSummary(id!),
    enabled: Boolean(id),
  });
  const timelineQuery = useQuery({
    queryKey: ["flood-event-timeline", id],
    queryFn: () => getFloodEventTimeline(id!),
    enabled: Boolean(id),
  });
  const extentsQuery = useQuery({
    queryKey: ["flood-extents", id],
    queryFn: () => listFloodExtents(id!),
    enabled: Boolean(id),
  });

  const updateMutation = useMutation({
    mutationFn: (values: FloodEventFormValues) =>
      updateFloodEvent(id!, {
        ...values,
        description: values.description || null,
        end_date: values.end_date || null,
        source: values.source || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flood-event", id] });
      queryClient.invalidateQueries({ queryKey: ["flood-events"] });
      pushToast("บันทึกการแก้ไขสำเร็จ", "success");
      setEditOpen(false);
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "บันทึกไม่สำเร็จ"), "error"),
  });

  const deleteEventMutation = useMutation({
    mutationFn: () => deleteFloodEvent(id!),
    onSuccess: () => {
      pushToast("ลบเหตุการณ์สำเร็จ", "success");
      navigate("/flood-events", { replace: true });
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "ลบไม่สำเร็จ"), "error"),
  });

  const importExtentMutation = useMutation({
    mutationFn: (data: { analysisDate: string; method: string; geometry: Record<string, unknown> }) =>
      createFloodExtent({
        event_id: id!,
        analysis_date: data.analysisDate,
        method: data.method,
        geometry: data.geometry,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flood-extents", id] });
      queryClient.invalidateQueries({ queryKey: ["flood-event-timeline", id] });
      pushToast("นำเข้าขอบเขตน้ำท่วมสำเร็จ", "success");
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "นำเข้าไม่สำเร็จ"), "error"),
  });

  const deleteExtentMutation = useMutation({
    mutationFn: (extentId: string) => deleteFloodExtent(extentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flood-extents", id] });
      queryClient.invalidateQueries({ queryKey: ["flood-event-timeline", id] });
      pushToast("ลบขอบเขตน้ำท่วมสำเร็จ", "success");
      setExtentToDelete(null);
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "ลบไม่สำเร็จ"), "error"),
  });

  if (eventQuery.isLoading) return <CardSkeleton />;
  if (eventQuery.isError || !eventQuery.data) return <ErrorState onRetry={() => eventQuery.refetch()} />;

  const event = eventQuery.data;
  const summary = summaryQuery.data;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold text-slate-800">{event.event_name}</h1>
            <Badge label={translateStatus(event.status)} tone={STATUS_BADGE_TONE[event.status]} />
          </div>
          <p className="text-sm text-slate-400">
            รหัส {event.event_code} · เริ่ม {formatThaiDate(event.start_date)}{" "}
            {event.end_date ? `· สิ้นสุด ${formatThaiDate(event.end_date)}` : ""}
          </p>
          {event.description && <p className="mt-1 text-sm text-slate-500">{event.description}</p>}
        </div>
        <div className="flex gap-2">
          {canEdit && (
            <button
              onClick={() => setEditOpen(true)}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
            >
              แก้ไข
            </button>
          )}
          {canDelete && (
            <button
              onClick={() => setDeleteOpen(true)}
              className="rounded-lg border border-rose-300 px-3 py-1.5 text-sm text-rose-600 hover:bg-rose-50"
            >
              ลบเหตุการณ์
            </button>
          )}
          <Link
            to={`/impact-assessment?event=${event.id}`}
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            ประเมินผลกระทบ
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="พื้นที่น้ำท่วมรวม" value={formatNumber(summary?.total_flooded_area_sq_km, 2)} unit="ตร.กม." />
        <StatCard
          label="พื้นที่น้ำท่วมรวม"
          value={formatNumber(summary ? sqKmToRai(summary.total_flooded_area_sq_km) : 0, 0)}
          unit="ไร่"
        />
        <StatCard label="ประชากรที่ได้รับผลกระทบ" value={formatNumber(summary?.affected_population)} unit="คน" tone="warning" />
        <StatCard label="มูลค่าความเสียหายเบื้องต้น" value={formatCurrency(summary?.estimated_damage)} tone="danger" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="พื้นที่น้ำท่วมตามช่วงเวลา">
          {(timelineQuery.data ?? []).length === 0 ? (
            <p className="py-10 text-center text-sm text-slate-400">ยังไม่มีข้อมูลขอบเขตน้ำท่วม</p>
          ) : (
            <LineChart
              categories={(timelineQuery.data ?? []).map((t) => formatThaiDate(t.analysis_date))}
              series={[{ name: "พื้นที่น้ำท่วม (ตร.กม.)", data: (timelineQuery.data ?? []).map((t) => t.area_sq_km) }]}
            />
          )}
        </Card>

        {canEdit && (
          <Card title="นำเข้าขอบเขตน้ำท่วม (GeoJSON)" subtitle="รองรับไฟล์ Feature/FeatureCollection แบบ Polygon">
            <GeoJsonUploadForm
              submitting={importExtentMutation.isPending}
              onSubmit={(data) => importExtentMutation.mutateAsync(data).then(() => undefined)}
            />
          </Card>
        )}
      </div>

      <Card title="ขอบเขตพื้นที่น้ำท่วมที่บันทึกไว้">
        {(extentsQuery.data ?? []).length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">ยังไม่มีขอบเขตพื้นที่น้ำท่วม</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-400">
                  <th className="py-2">วันที่ตรวจพบ</th>
                  <th className="py-2">วิธี/แหล่งข้อมูล</th>
                  <th className="py-2">พื้นที่ (ตร.กม.)</th>
                  <th className="py-2">ความเชื่อมั่น</th>
                  <th className="py-2" />
                </tr>
              </thead>
              <tbody>
                {(extentsQuery.data ?? []).map((extent) => (
                  <tr key={extent.id} className="border-b border-slate-50 last:border-0">
                    <td className="py-2">{formatThaiDate(extent.analysis_date)}</td>
                    <td className="py-2">{extent.method}</td>
                    <td className="py-2">{formatNumber(extent.area_sq_km, 2)}</td>
                    <td className="py-2">{extent.confidence_score ? `${Math.round(extent.confidence_score * 100)}%` : "-"}</td>
                    <td className="py-2 text-right">
                      {canEdit && (
                        <button
                          onClick={() => setExtentToDelete(extent.id)}
                          className="text-xs text-rose-600 hover:underline"
                        >
                          ลบ
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="ส่งออกรายงาน">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => downloadFromApi(`/reports/flood-event/${event.id}/csv`, `${event.event_code}.csv`)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            ดาวน์โหลด CSV
          </button>
          <button
            onClick={() => downloadFromApi(`/reports/flood-event/${event.id}/geojson`, `${event.event_code}.geojson`)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            ดาวน์โหลด GeoJSON
          </button>
          <button
            onClick={() => downloadFromApi(`/reports/flood-event/${event.id}/pdf`, `${event.event_code}.pdf`)}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
          >
            ดาวน์โหลดรายงาน PDF
          </button>
        </div>
      </Card>

      <FloodEventFormModal
        open={editOpen}
        initialValue={event}
        submitting={updateMutation.isPending}
        onClose={() => setEditOpen(false)}
        onSubmit={(values) => updateMutation.mutateAsync(values).then(() => undefined)}
      />

      <ConfirmDialog
        open={deleteOpen}
        title="ยืนยันการลบเหตุการณ์น้ำท่วม"
        description="การลบเหตุการณ์จะลบข้อมูลขอบเขตน้ำท่วมและผลประเมินที่เกี่ยวข้องทั้งหมด ไม่สามารถย้อนกลับได้"
        danger
        confirmLabel="ลบเหตุการณ์"
        onCancel={() => setDeleteOpen(false)}
        onConfirm={() => deleteEventMutation.mutate()}
      />

      <ConfirmDialog
        open={Boolean(extentToDelete)}
        title="ยืนยันการลบขอบเขตน้ำท่วม"
        danger
        confirmLabel="ลบ"
        onCancel={() => setExtentToDelete(null)}
        onConfirm={() => extentToDelete && deleteExtentMutation.mutate(extentToDelete)}
      />
    </div>
  );
}
