import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { getApiErrorMessage } from "@/api/client";
import { listFloodEvents } from "@/api/floodEvents";
import { calculateImpactAssessment, getImpactAssessmentsForEvent } from "@/api/impactAssessments";
import { Badge } from "@/components/common/Badge";
import { Card, StatCard } from "@/components/common/Card";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { formatCurrency, formatNumber, translateStatus } from "@/utils/format";
import { downloadFromApi } from "@/utils/download";

const RISK_TONE: Record<string, "slate" | "amber" | "rose" | "emerald"> = {
  low: "emerald",
  moderate: "slate",
  high: "amber",
  severe: "rose",
};

export function ImpactAssessmentPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const eventId = searchParams.get("event") ?? "";
  const role = useAuthStore((s) => s.user?.role);
  const canCalculate = role === "administrator" || role === "analyst";
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const [assetValue, setAssetValue] = useState("");
  const [damageFactor, setDamageFactor] = useState("");
  const [severityFactor, setSeverityFactor] = useState("");

  const eventsQuery = useQuery({ queryKey: ["flood-events"], queryFn: listFloodEvents });
  const assessmentsQuery = useQuery({
    queryKey: ["impact-assessments", eventId],
    queryFn: () => getImpactAssessmentsForEvent(eventId),
    enabled: Boolean(eventId),
  });

  const calculateMutation = useMutation({
    mutationFn: () =>
      calculateImpactAssessment({
        event_id: eventId,
        asset_value_per_rai: assetValue ? Number(assetValue) : undefined,
        damage_factor: damageFactor ? Number(damageFactor) : undefined,
        severity_factor: severityFactor ? Number(severityFactor) : undefined,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["impact-assessments", eventId] });
      pushToast("คำนวณผลกระทบสำเร็จ", "success");
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "คำนวณผลกระทบไม่สำเร็จ"), "error"),
  });

  const assessments = assessmentsQuery.data ?? [];
  const totals = assessments.reduce(
    (acc, a) => ({
      area: acc.area + a.flooded_area_sq_km,
      population: acc.population + a.affected_population,
      households: acc.households + a.affected_households,
      agriculture: acc.agriculture + a.affected_agriculture_rai,
      roads: acc.roads + a.affected_road_km,
      hospitals: acc.hospitals + a.affected_hospitals,
      schools: acc.schools + a.affected_schools,
      bridges: acc.bridges + a.affected_bridges,
      damage: acc.damage + a.estimated_damage,
    }),
    { area: 0, population: 0, households: 0, agriculture: 0, roads: 0, hospitals: 0, schools: 0, bridges: 0, damage: 0 },
  );

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">ประเมินความเสี่ยงและผลกระทบ</h1>
        <p className="text-sm text-slate-400">
          ผลการประเมินเป็นการประเมินเบื้องต้นจากข้อมูลที่ระบบได้รับ ไม่ถือเป็นข้อมูลยืนยันความเสียหายอย่างเป็นทางการ
        </p>
      </div>

      <Card title="เลือกเหตุการณ์และตั้งค่าการคำนวณ">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
          <div className="md:col-span-2">
            <label className="mb-1 block text-sm text-slate-600">เหตุการณ์น้ำท่วม</label>
            <select
              value={eventId}
              onChange={(e) => setSearchParams(e.target.value ? { event: e.target.value } : {})}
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
          <div>
            <label className="mb-1 block text-sm text-slate-600">มูลค่าสินทรัพย์/ไร่ (บาท)</label>
            <input
              value={assetValue}
              onChange={(e) => setAssetValue(e.target.value)}
              placeholder="ค่าเริ่มต้น 50,000"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
          </div>
          <div className="flex gap-3">
            <div className="flex-1">
              <label className="mb-1 block text-sm text-slate-600">ค่าสัมประสิทธิ์ความเสียหาย</label>
              <input
                value={damageFactor}
                onChange={(e) => setDamageFactor(e.target.value)}
                placeholder="0.3"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <div className="flex-1">
              <label className="mb-1 block text-sm text-slate-600">ค่าสัมประสิทธิ์ความรุนแรง</label>
              <input
                value={severityFactor}
                onChange={(e) => setSeverityFactor(e.target.value)}
                placeholder="1.0"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
          </div>
        </div>
        {canCalculate && (
          <button
            onClick={() => calculateMutation.mutate()}
            disabled={!eventId || calculateMutation.isPending}
            className="mt-3 rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {calculateMutation.isPending ? "กำลังคำนวณ..." : "คำนวณผลกระทบ (Spatial Overlay)"}
          </button>
        )}
      </Card>

      {!eventId ? (
        <EmptyState title="กรุณาเลือกเหตุการณ์น้ำท่วมเพื่อดูผลการประเมิน" />
      ) : assessmentsQuery.isLoading ? (
        <CardSkeleton />
      ) : assessments.length === 0 ? (
        <EmptyState title="ยังไม่มีผลการประเมิน" description="กดปุ่มคำนวณผลกระทบเพื่อเริ่มการวิเคราะห์" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="พื้นที่น้ำท่วมรวม" value={formatNumber(totals.area, 2)} unit="ตร.กม." />
            <StatCard label="ประชากรที่ได้รับผลกระทบ" value={formatNumber(totals.population)} unit="คน" tone="warning" />
            <StatCard label="ครัวเรือนที่ได้รับผลกระทบ" value={formatNumber(totals.households)} unit="ครัวเรือน" />
            <StatCard label="มูลค่าความเสียหายเบื้องต้น" value={formatCurrency(totals.damage)} tone="danger" />
          </div>

          <Card
            title="สรุปผลกระทบรายตำบล"
            actions={
              <button
                onClick={() => downloadFromApi(`/impact-assessments/event/${eventId}/export`, `impact_${eventId}.csv`)}
                className="rounded-lg border border-slate-300 px-3 py-1 text-xs hover:bg-slate-50"
              >
                ส่งออก CSV
              </button>
            }
          >
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-400">
                    <th className="py-2">พื้นที่</th>
                    <th className="py-2">พื้นที่น้ำท่วม (ตร.กม.)</th>
                    <th className="py-2">ประชากร</th>
                    <th className="py-2">ครัวเรือน</th>
                    <th className="py-2">เกษตร (ไร่)</th>
                    <th className="py-2">ถนน (กม.)</th>
                    <th className="py-2">รพ./ร.ร./สะพาน</th>
                    <th className="py-2">มูลค่าความเสียหาย</th>
                    <th className="py-2">ระดับความเสี่ยง</th>
                  </tr>
                </thead>
                <tbody>
                  {assessments.map((a) => (
                    <tr key={a.id} className="border-b border-slate-50 last:border-0">
                      <td className="py-2">{a.admin_name ?? "-"}</td>
                      <td className="py-2">{formatNumber(a.flooded_area_sq_km, 2)}</td>
                      <td className="py-2">{formatNumber(a.affected_population)}</td>
                      <td className="py-2">{formatNumber(a.affected_households)}</td>
                      <td className="py-2">{formatNumber(a.affected_agriculture_rai, 1)}</td>
                      <td className="py-2">{formatNumber(a.affected_road_km, 2)}</td>
                      <td className="py-2">
                        {a.affected_hospitals} / {a.affected_schools} / {a.affected_bridges}
                      </td>
                      <td className="py-2">{formatCurrency(a.estimated_damage)}</td>
                      <td className="py-2">
                        <Badge label={translateStatus(a.risk_level)} tone={RISK_TONE[a.risk_level]} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
