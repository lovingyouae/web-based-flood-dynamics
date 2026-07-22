import { useQueries, useQuery } from "@tanstack/react-query";
import { useMemo } from "react";
import { Link } from "react-router-dom";
import { getFloodEventSummary, getFloodEventTimeline, listFloodEvents } from "@/api/floodEvents";
import { getTelemetryReadings, listTelemetryStations } from "@/api/telemetry";
import { Badge } from "@/components/common/Badge";
import { Card, StatCard } from "@/components/common/Card";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { BarChart } from "@/components/charts/BarChart";
import { LineChart } from "@/components/charts/LineChart";
import { formatCurrency, formatNumber, formatThaiDate, sqKmToRai, translateStatus } from "@/utils/format";

const STATUS_BADGE_TONE: Record<string, "slate" | "blue" | "amber" | "rose"> = {
  monitoring: "blue",
  active: "rose",
  receding: "amber",
  closed: "slate",
};

export function DashboardPage() {
  const eventsQuery = useQuery({ queryKey: ["flood-events"], queryFn: listFloodEvents });
  const stationsQuery = useQuery({ queryKey: ["telemetry-stations"], queryFn: () => listTelemetryStations() });

  const events = eventsQuery.data ?? [];
  const trackedEvents = events.filter((e) => e.status !== "closed");

  const summaryQueries = useQueries({
    queries: events.map((e) => ({
      queryKey: ["flood-event-summary", e.id],
      queryFn: () => getFloodEventSummary(e.id),
    })),
  });

  const totals = useMemo(() => {
    const summaries = summaryQueries.map((q) => q.data).filter(Boolean) as NonNullable<
      (typeof summaryQueries)[number]["data"]
    >[];
    return summaries.reduce(
      (acc, s) => ({
        area: acc.area + s.total_flooded_area_sq_km,
        provinces: acc.provinces + s.affected_provinces,
        districts: acc.districts + s.affected_districts,
        subdistricts: acc.subdistricts + s.affected_subdistricts,
        population: acc.population + s.affected_population,
        agriculture: acc.agriculture + s.affected_agriculture_rai,
        damage: acc.damage + s.estimated_damage,
      }),
      { area: 0, provinces: 0, districts: 0, subdistricts: 0, population: 0, agriculture: 0, damage: 0 },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [summaryQueries.map((q) => q.dataUpdatedAt).join(",")]);

  const stations = useMemo(() => stationsQuery.data ?? [], [stationsQuery.data]);
  const stationCounts = useMemo(
    () => ({
      normal: stations.filter((s) => s.latest_status === "normal").length,
      watch: stations.filter((s) => s.latest_status === "watch").length,
      critical: stations.filter((s) => s.latest_status === "critical").length,
      no_data: stations.filter((s) => !s.latest_status || s.latest_status === "no_data").length,
    }),
    [stations],
  );

  const mostCriticalStation = useMemo(() => {
    const withData = stations.filter((s) => s.latest_water_level != null && s.warning_level);
    return withData.sort(
      (a, b) => (b.latest_water_level! - b.warning_level!) - (a.latest_water_level! - a.warning_level!),
    )[0];
  }, [stations]);

  const readingsQuery = useQuery({
    queryKey: ["telemetry-readings", mostCriticalStation?.id],
    queryFn: () => getTelemetryReadings(mostCriticalStation!.id, 60),
    enabled: Boolean(mostCriticalStation?.id),
  });

  const activeEvent = events.find((e) => e.status === "active") ?? trackedEvents[0];
  const timelineQuery = useQuery({
    queryKey: ["flood-event-timeline", activeEvent?.id],
    queryFn: () => getFloodEventTimeline(activeEvent!.id),
    enabled: Boolean(activeEvent?.id),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">แดชบอร์ดภาพรวม</h1>
        <p className="text-sm text-slate-400">สรุปสถานการณ์น้ำท่วมและสถานีโทรมาตรล่าสุด</p>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
        <StatCard label="เหตุการณ์ที่กำลังติดตาม" value={trackedEvents.length} icon="🌊" />
        <StatCard label="พื้นที่น้ำท่วมรวม" value={formatNumber(totals.area, 1)} unit="ตร.กม." icon="📐" />
        <StatCard label="พื้นที่น้ำท่วมรวม" value={formatNumber(sqKmToRai(totals.area), 0)} unit="ไร่" icon="📏" />
        <StatCard label="จังหวัด/อำเภอ/ตำบล" value={`${totals.provinces}/${totals.districts}/${totals.subdistricts}`} icon="🗺️" />
        <StatCard label="ประชากรที่คาดว่าได้รับผลกระทบ" value={formatNumber(totals.population)} unit="คน" icon="👥" tone="warning" />
        <StatCard label="พื้นที่เกษตรที่คาดว่าได้รับผลกระทบ" value={formatNumber(totals.agriculture, 0)} unit="ไร่" icon="🌾" />
        <StatCard label="มูลค่าความเสียหายเบื้องต้น" value={formatCurrency(totals.damage)} icon="💰" tone="danger" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="สถานะสถานีโทรมาตร" className="lg:col-span-1">
          <BarChart
            categories={["ปกติ", "เฝ้าระวัง", "วิกฤต", "ไม่มีข้อมูล"]}
            data={[stationCounts.normal, stationCounts.watch, stationCounts.critical, stationCounts.no_data]}
            colors={["#16a34a", "#d97706", "#dc2626", "#94a3b8"]}
          />
        </Card>

        <Card
          title="ระดับน้ำย้อนหลัง"
          subtitle={mostCriticalStation ? mostCriticalStation.station_name : "ไม่มีข้อมูลสถานี"}
          className="lg:col-span-2"
        >
          {!mostCriticalStation ? (
            <p className="py-10 text-center text-sm text-slate-400">ไม่มีข้อมูลสถานีโทรมาตร</p>
          ) : readingsQuery.isLoading ? (
            <CardSkeleton />
          ) : (
            <LineChart
              categories={(readingsQuery.data ?? []).map((r) => formatThaiDate(r.measured_at))}
              series={[{ name: "ระดับน้ำ (ม.)", data: (readingsQuery.data ?? []).map((r) => r.water_level ?? 0), color: "#3178bd" }]}
              yAxisName="เมตร"
            />
          )}
        </Card>
      </div>

      <Card title="พื้นที่น้ำท่วมตามช่วงเวลา" subtitle={activeEvent ? activeEvent.event_name : "ไม่มีเหตุการณ์ที่กำลังติดตาม"}>
        {!activeEvent ? (
          <p className="py-10 text-center text-sm text-slate-400">ยังไม่มีเหตุการณ์น้ำท่วมที่กำลังติดตาม</p>
        ) : (
          <LineChart
            categories={(timelineQuery.data ?? []).map((t) => formatThaiDate(t.analysis_date))}
            series={[{ name: "พื้นที่น้ำท่วม (ตร.กม.)", data: (timelineQuery.data ?? []).map((t) => t.area_sq_km), color: "#0ea5e9" }]}
            yAxisName="ตร.กม."
          />
        )}
      </Card>

      <Card title="เหตุการณ์ล่าสุด" actions={<Link to="/flood-events" className="text-sm text-brand-600">ดูทั้งหมด</Link>}>
        {eventsQuery.isLoading ? (
          <CardSkeleton />
        ) : events.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">ยังไม่มีข้อมูลเหตุการณ์น้ำท่วม</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-400">
                  <th className="py-2">รหัสเหตุการณ์</th>
                  <th className="py-2">ชื่อเหตุการณ์</th>
                  <th className="py-2">วันที่เริ่มต้น</th>
                  <th className="py-2">สถานะ</th>
                </tr>
              </thead>
              <tbody>
                {events.slice(0, 5).map((event) => (
                  <tr key={event.id} className="border-b border-slate-50 hover:bg-slate-50">
                    <td className="py-2">
                      <Link to={`/flood-events/${event.id}`} className="text-brand-600 hover:underline">
                        {event.event_code}
                      </Link>
                    </td>
                    <td className="py-2">{event.event_name}</td>
                    <td className="py-2">{formatThaiDate(event.start_date)}</td>
                    <td className="py-2">
                      <Badge label={translateStatus(event.status)} tone={STATUS_BADGE_TONE[event.status]} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
