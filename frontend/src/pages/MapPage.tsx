import { useQueries, useQuery } from "@tanstack/react-query";
import { useMemo, useRef, useState } from "react";
import { getBoundariesGeoJSON, listDistricts, listProvinces, listSubdistricts } from "@/api/administrativeAreas";
import { getFloodEventSummary, listFloodEvents } from "@/api/floodEvents";
import { getFloodExtentGeoJSON, listFloodExtents } from "@/api/floodExtents";
import { listTelemetryStations } from "@/api/telemetry";
import { MapLegend } from "@/components/map/MapLegend";
import { MapView } from "@/components/map/MapView";
import { ErrorState } from "@/components/common/ErrorState";
import type { AdminLevel } from "@/types";

export function MapPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState<{ code: string; level: AdminLevel } | null>(null);
  const [search, setSearch] = useState("");

  const provincesQuery = useQuery({ queryKey: ["provinces"], queryFn: listProvinces });
  const districtsQuery = useQuery({ queryKey: ["districts"], queryFn: () => listDistricts() });
  const subdistrictsQuery = useQuery({ queryKey: ["subdistricts"], queryFn: () => listSubdistricts() });

  const provinceBoundariesQuery = useQuery({
    queryKey: ["boundaries", "province"],
    queryFn: () => getBoundariesGeoJSON("province"),
  });
  const districtBoundariesQuery = useQuery({
    queryKey: ["boundaries", "district"],
    queryFn: () => getBoundariesGeoJSON("district"),
  });
  const subdistrictBoundariesQuery = useQuery({
    queryKey: ["boundaries", "subdistrict"],
    queryFn: () => getBoundariesGeoJSON("subdistrict"),
  });

  const stationsQuery = useQuery({ queryKey: ["telemetry-stations"], queryFn: () => listTelemetryStations() });
  const floodEventsQuery = useQuery({ queryKey: ["flood-events"], queryFn: listFloodEvents });
  const floodExtentsQuery = useQuery({ queryKey: ["flood-extents"], queryFn: () => listFloodExtents() });

  const extents = floodExtentsQuery.data ?? [];
  const extentGeoJsonQueries = useQueries({
    queries: extents.map((extent) => ({
      queryKey: ["flood-extent-geojson", extent.id],
      queryFn: () => getFloodExtentGeoJSON(extent.id),
      enabled: Boolean(extent.id),
    })),
  });
  const floodExtentGeometries = useMemo(() => {
    const map: Record<string, Awaited<ReturnType<typeof getFloodExtentGeoJSON>>> = {};
    extents.forEach((extent, index) => {
      const data = extentGeoJsonQueries[index]?.data;
      if (data) map[extent.id] = data;
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [extents, extentGeoJsonQueries.map((q) => q.dataUpdatedAt).join(",")]);

  const eventNames = useMemo(
    () => Object.fromEntries((floodEventsQuery.data ?? []).map((e) => [e.id, e.event_name])),
    [floodEventsQuery.data],
  );

  const eventIds = floodEventsQuery.data?.map((e) => e.id) ?? [];
  const summaryQueries = useQueries({
    queries: eventIds.map((id) => ({
      queryKey: ["flood-event-summary", id],
      queryFn: () => getFloodEventSummary(id),
    })),
  });
  const eventSummaries = useMemo(() => {
    const map: Record<string, Awaited<ReturnType<typeof getFloodEventSummary>>> = {};
    eventIds.forEach((id, index) => {
      const data = summaryQueries[index]?.data;
      if (data) map[id] = data;
    });
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventIds.join(","), summaryQueries.map((q) => q.dataUpdatedAt).join(",")]);

  const searchResults = useMemo(() => {
    if (!search.trim()) return [];
    const term = search.trim().toLowerCase();
    const all = [
      ...(provincesQuery.data ?? []).map((a) => ({ ...a, level: "province" as AdminLevel })),
      ...(districtsQuery.data ?? []).map((a) => ({ ...a, level: "district" as AdminLevel })),
      ...(subdistrictsQuery.data ?? []).map((a) => ({ ...a, level: "subdistrict" as AdminLevel })),
    ];
    return all.filter((a) => a.admin_name.toLowerCase().includes(term)).slice(0, 8);
  }, [search, provincesQuery.data, districtsQuery.data, subdistrictsQuery.data]);

  function toggleFullscreen() {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(() => undefined);
    } else {
      document.exitFullscreen().catch(() => undefined);
    }
  }

  if (provinceBoundariesQuery.isError) {
    return <ErrorState onRetry={() => provinceBoundariesQuery.refetch()} />;
  }

  return (
    <div ref={containerRef} className="relative -m-4 h-[calc(100%+2rem)] bg-white">
      <div className="pointer-events-none absolute left-4 top-4 z-[1000] flex flex-col gap-2">
        <div className="pointer-events-auto flex items-center gap-2 rounded-lg bg-white/95 p-2 shadow-md">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="ค้นหาจังหวัด/อำเภอ/ตำบล..."
            className="w-56 rounded-md border border-slate-300 px-2 py-1 text-sm focus:border-brand-500 focus:outline-none"
          />
          <button
            onClick={toggleFullscreen}
            className="rounded-md border border-slate-300 px-2 py-1 text-sm hover:bg-slate-50"
            title="เต็มหน้าจอ"
          >
            ⛶
          </button>
        </div>
        {searchResults.length > 0 && (
          <ul className="pointer-events-auto max-h-48 w-56 overflow-y-auto rounded-lg bg-white/95 text-sm shadow-md">
            {searchResults.map((r) => (
              <li key={r.id}>
                <button
                  className="block w-full px-3 py-1.5 text-left hover:bg-slate-100"
                  onClick={() => {
                    setFocus({ code: r.admin_code, level: r.level });
                    setSearch("");
                  }}
                >
                  {r.admin_name}{" "}
                  <span className="text-xs text-slate-400">
                    ({r.level === "province" ? "จังหวัด" : r.level === "district" ? "อำเภอ" : "ตำบล"})
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <MapView
        provinceBoundaries={provinceBoundariesQuery.data}
        districtBoundaries={districtBoundariesQuery.data}
        subdistrictBoundaries={subdistrictBoundariesQuery.data}
        telemetryStations={stationsQuery.data ?? []}
        floodExtents={extents}
        floodExtentGeometries={floodExtentGeometries}
        eventNames={eventNames}
        eventSummaries={eventSummaries}
        focusAdminCode={focus?.code}
        focusLevel={focus?.level}
      />
      <MapLegend />
    </div>
  );
}
