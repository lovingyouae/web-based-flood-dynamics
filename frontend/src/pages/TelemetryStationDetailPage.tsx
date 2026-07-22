import { useQuery } from "@tanstack/react-query";
import { useParams } from "react-router-dom";
import { getTelemetryReadings, getTelemetryStation } from "@/api/telemetry";
import { Badge } from "@/components/common/Badge";
import { Card, StatCard } from "@/components/common/Card";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { ErrorState } from "@/components/common/ErrorState";
import { LineChart } from "@/components/charts/LineChart";
import { formatNumber, formatThaiDate, translateStatus } from "@/utils/format";

const STATUS_TONE: Record<string, "slate" | "amber" | "rose" | "emerald"> = {
  normal: "emerald",
  watch: "amber",
  critical: "rose",
  no_data: "slate",
};

export function TelemetryStationDetailPage() {
  const { id } = useParams<{ id: string }>();
  const stationQuery = useQuery({
    queryKey: ["telemetry-station", id],
    queryFn: () => getTelemetryStation(id!),
    enabled: Boolean(id),
  });
  const readingsQuery = useQuery({
    queryKey: ["telemetry-readings", id],
    queryFn: () => getTelemetryReadings(id!, 120),
    enabled: Boolean(id),
  });

  if (stationQuery.isLoading) return <CardSkeleton />;
  if (stationQuery.isError || !stationQuery.data) return <ErrorState onRetry={() => stationQuery.refetch()} />;

  const station = stationQuery.data;
  const readings = readingsQuery.data ?? [];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2">
        <h1 className="text-xl font-bold text-slate-800">
          {station.station_name} <span className="text-base font-normal text-slate-400">({station.station_code})</span>
        </h1>
        <Badge label={translateStatus(station.latest_status)} tone={STATUS_TONE[station.latest_status ?? "no_data"]} />
      </div>
      <p className="text-sm text-slate-400">
        แม่น้ำ {station.river_name} · ลุ่มน้ำ {station.basin_name} · แหล่งข้อมูล {station.data_source ?? "-"}
      </p>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="ระดับน้ำปัจจุบัน" value={formatNumber(station.latest_water_level, 2)} unit="ม." />
        <StatCard label="ระดับเฝ้าระวัง" value={formatNumber(station.warning_level, 2)} unit="ม." tone="warning" />
        <StatCard label="ระดับวิกฤต" value={formatNumber(station.critical_level, 2)} unit="ม." tone="danger" />
        <StatCard label="ระดับตลิ่ง" value={formatNumber(station.bank_level, 2)} unit="ม." />
      </div>

      <Card title="ระดับน้ำย้อนหลัง">
        {readingsQuery.isLoading ? (
          <CardSkeleton />
        ) : readings.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">ไม่มีข้อมูลระดับน้ำย้อนหลัง</p>
        ) : (
          <LineChart
            categories={readings.map((r) => formatThaiDate(r.measured_at))}
            series={[{ name: "ระดับน้ำ (ม.)", data: readings.map((r) => r.water_level ?? 0), color: "#3178bd" }]}
            height={320}
          />
        )}
      </Card>

      <Card title="ปริมาณน้ำฝนย้อนหลัง">
        {readings.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">ไม่มีข้อมูล</p>
        ) : (
          <LineChart
            categories={readings.map((r) => formatThaiDate(r.measured_at))}
            series={[{ name: "ปริมาณน้ำฝน (มม.)", data: readings.map((r) => r.rainfall ?? 0), color: "#0ea5e9" }]}
          />
        )}
      </Card>
    </div>
  );
}
