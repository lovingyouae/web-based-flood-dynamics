import { useQuery } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { listTelemetryStations } from "@/api/telemetry";
import { listProvinces } from "@/api/administrativeAreas";
import { Badge } from "@/components/common/Badge";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { formatNumber, translateStatus } from "@/utils/format";

const STATUS_TONE: Record<string, "slate" | "amber" | "rose" | "emerald"> = {
  normal: "emerald",
  watch: "amber",
  critical: "rose",
  no_data: "slate",
};

export function TelemetryPage() {
  const [provinceCode, setProvinceCode] = useState("");
  const provincesQuery = useQuery({ queryKey: ["provinces"], queryFn: listProvinces });
  const stationsQuery = useQuery({
    queryKey: ["telemetry-stations", provinceCode],
    queryFn: () => listTelemetryStations(provinceCode || undefined),
  });

  const counts = useMemo(() => {
    const stations = stationsQuery.data ?? [];
    return {
      normal: stations.filter((s) => s.latest_status === "normal").length,
      watch: stations.filter((s) => s.latest_status === "watch").length,
      critical: stations.filter((s) => s.latest_status === "critical").length,
    };
  }, [stationsQuery.data]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">สถานีโทรมาตร</h1>
          <p className="text-sm text-slate-400">
            ปกติ {counts.normal} · เฝ้าระวัง {counts.watch} · วิกฤต {counts.critical}
          </p>
        </div>
        <select
          value={provinceCode}
          onChange={(e) => setProvinceCode(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
        >
          <option value="">ทุกจังหวัด</option>
          {(provincesQuery.data ?? []).map((p) => (
            <option key={p.id} value={p.province_code ?? ""}>
              {p.admin_name}
            </option>
          ))}
        </select>
      </div>

      {stationsQuery.isLoading ? (
        <CardSkeleton />
      ) : stationsQuery.isError ? (
        <ErrorState onRetry={() => stationsQuery.refetch()} />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase text-slate-400">
                <th className="px-4 py-2.5">รหัสสถานี</th>
                <th className="px-4 py-2.5">ชื่อสถานี</th>
                <th className="px-4 py-2.5">แม่น้ำ/ลุ่มน้ำ</th>
                <th className="px-4 py-2.5">ระดับน้ำปัจจุบัน</th>
                <th className="px-4 py-2.5">ระดับตลิ่ง</th>
                <th className="px-4 py-2.5">แนวโน้ม</th>
                <th className="px-4 py-2.5">สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {(stationsQuery.data ?? []).map((station) => (
                <tr key={station.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <Link to={`/telemetry/${station.id}`} className="font-medium text-brand-600 hover:underline">
                      {station.station_code}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">{station.station_name}</td>
                  <td className="px-4 py-2.5">
                    {station.river_name} <span className="text-xs text-slate-400">({station.basin_name})</span>
                  </td>
                  <td className="px-4 py-2.5">{formatNumber(station.latest_water_level, 2)} ม.</td>
                  <td className="px-4 py-2.5">{formatNumber(station.bank_level, 2)} ม.</td>
                  <td className="px-4 py-2.5">{translateStatus(station.trend)}</td>
                  <td className="px-4 py-2.5">
                    <Badge label={translateStatus(station.latest_status)} tone={STATUS_TONE[station.latest_status ?? "no_data"]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
