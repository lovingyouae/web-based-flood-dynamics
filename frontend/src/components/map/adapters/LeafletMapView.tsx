import L from "leaflet";
import { useEffect, useMemo, useState } from "react";
import {
  CircleMarker,
  GeoJSON,
  LayersControl,
  MapContainer,
  Polygon,
  Popup,
  TileLayer,
  useMap,
  useMapEvents,
} from "react-leaflet";
import { BASE_LAYERS, type MapViewProps } from "@/components/map/types";
import type { GeoJSONFeatureCollection } from "@/types";
import { formatCurrency, formatNumber, formatThaiDate, translateStatus } from "@/utils/format";

function FitToAdminCode({
  code,
  level,
  provinceBoundaries,
  districtBoundaries,
  subdistrictBoundaries,
}: {
  code?: string | null;
  level?: MapViewProps["focusLevel"];
  provinceBoundaries?: MapViewProps["provinceBoundaries"];
  districtBoundaries?: MapViewProps["districtBoundaries"];
  subdistrictBoundaries?: MapViewProps["subdistrictBoundaries"];
}) {
  const map = useMap();

  useEffect(() => {
    if (!code || !level) return;
    const source =
      level === "province" ? provinceBoundaries : level === "district" ? districtBoundaries : subdistrictBoundaries;
    const feature = source?.features.find((f) => f.properties?.admin_code === code);
    if (!feature) return;
    const layer = L.geoJSON(feature as unknown as GeoJSON.GeoJsonObject);
    const bounds = layer.getBounds();
    if (bounds.isValid()) {
      map.fitBounds(bounds, { maxZoom: 14 });
    }
  }, [code, level, provinceBoundaries, districtBoundaries, subdistrictBoundaries, map]);

  return null;
}

function DrawPolygonController({
  enabled,
  onComplete,
}: {
  enabled?: boolean;
  onComplete?: (geojson: GeoJSONFeatureCollection) => void;
}) {
  const [points, setPoints] = useState<[number, number][]>([]);

  useMapEvents({
    click(e) {
      if (!enabled) return;
      setPoints((prev) => [...prev, [e.latlng.lat, e.latlng.lng]]);
    },
    dblclick(e) {
      if (!enabled || points.length < 2) return;
      e.originalEvent.preventDefault();
      const closed = [...points, points[0]];
      const geojson = {
        type: "FeatureCollection" as const,
        features: [
          {
            type: "Feature" as const,
            geometry: {
              type: "Polygon",
              coordinates: [closed.map(([lat, lng]) => [lng, lat])],
            },
            properties: {},
          },
        ],
      };
      onComplete?.(geojson);
      setPoints([]);
    },
  });

  useEffect(() => {
    if (!enabled) setPoints([]);
  }, [enabled]);

  if (!enabled || points.length === 0) return null;

  return <Polygon positions={points} pathOptions={{ color: "#ea580c", dashArray: "6", fillOpacity: 0.1 }} />;
}

const STATUS_COLORS: Record<string, string> = {
  normal: "#16a34a",
  watch: "#d97706",
  critical: "#dc2626",
  no_data: "#94a3b8",
};

const BOUNDARY_STYLES = {
  province: { color: "#1e3a5f", weight: 2, fillOpacity: 0.03 },
  district: { color: "#3178bd", weight: 1.5, fillOpacity: 0.02, dashArray: "4" },
  subdistrict: { color: "#82b0df", weight: 1, fillOpacity: 0.02, dashArray: "2" },
};

export function LeafletMapView({
  provinceBoundaries,
  districtBoundaries,
  subdistrictBoundaries,
  showProvinces = true,
  showDistricts = false,
  showSubdistricts = false,
  telemetryStations = [],
  showTelemetryStations = true,
  floodExtents = [],
  floodExtentGeometries = {},
  eventNames = {},
  eventSummaries = {},
  showFloodExtents = true,
  drawnGeoJson = null,
  enableDraw = false,
  onDrawComplete,
  focusAdminCode = null,
  focusLevel,
  center = [14.05, 100.55],
  zoom = 10,
}: MapViewProps) {
  const boundaryKeyProvinces = useMemo(() => JSON.stringify(provinceBoundaries?.features.length ?? 0), [provinceBoundaries]);
  const boundaryKeyDistricts = useMemo(() => JSON.stringify(districtBoundaries?.features.length ?? 0), [districtBoundaries]);
  const boundaryKeySubdistricts = useMemo(
    () => JSON.stringify(subdistrictBoundaries?.features.length ?? 0),
    [subdistrictBoundaries],
  );

  return (
    <MapContainer center={center} zoom={zoom} className="h-full w-full" scrollWheelZoom>
      <FitToAdminCode
        code={focusAdminCode}
        level={focusLevel}
        provinceBoundaries={provinceBoundaries}
        districtBoundaries={districtBoundaries}
        subdistrictBoundaries={subdistrictBoundaries}
      />
      <DrawPolygonController enabled={enableDraw} onComplete={onDrawComplete} />
      {drawnGeoJson && (
        <GeoJSON
          data={drawnGeoJson as unknown as GeoJSON.GeoJsonObject}
          style={() => ({ color: "#ea580c", weight: 2, fillOpacity: 0.15 })}
        />
      )}
      <LayersControl position="topright">
        {BASE_LAYERS.map((layer, index) => (
          <LayersControl.BaseLayer key={layer.id} name={layer.label} checked={index === 0}>
            <TileLayer url={layer.url} attribution={layer.attribution} maxZoom={layer.maxZoom ?? 19} />
          </LayersControl.BaseLayer>
        ))}

        {provinceBoundaries && (
          <LayersControl.Overlay name="เขตจังหวัด" checked={showProvinces}>
            <GeoJSON
              key={`prov-${boundaryKeyProvinces}`}
              data={provinceBoundaries as unknown as GeoJSON.GeoJsonObject}
              style={() => BOUNDARY_STYLES.province}
              onEachFeature={(feature, layer) => {
                const props = feature.properties ?? {};
                layer.bindPopup(
                  `<b>${props.admin_name ?? ""}</b><br/>รหัส: ${props.admin_code ?? "-"}<br/>ประชากร: ${
                    props.population ? Number(props.population).toLocaleString("th-TH") : "-"
                  }`,
                );
              }}
            />
          </LayersControl.Overlay>
        )}

        {districtBoundaries && (
          <LayersControl.Overlay name="เขตอำเภอ" checked={showDistricts}>
            <GeoJSON
              key={`dist-${boundaryKeyDistricts}`}
              data={districtBoundaries as unknown as GeoJSON.GeoJsonObject}
              style={() => BOUNDARY_STYLES.district}
              onEachFeature={(feature, layer) => {
                const props = feature.properties ?? {};
                layer.bindPopup(`<b>${props.admin_name ?? ""}</b><br/>รหัส: ${props.admin_code ?? "-"}`);
              }}
            />
          </LayersControl.Overlay>
        )}

        {subdistrictBoundaries && (
          <LayersControl.Overlay name="เขตตำบล" checked={showSubdistricts}>
            <GeoJSON
              key={`sub-${boundaryKeySubdistricts}`}
              data={subdistrictBoundaries as unknown as GeoJSON.GeoJsonObject}
              style={() => BOUNDARY_STYLES.subdistrict}
              onEachFeature={(feature, layer) => {
                const props = feature.properties ?? {};
                layer.bindPopup(
                  `<b>${props.admin_name ?? ""}</b><br/>ประชากร: ${
                    props.population ? Number(props.population).toLocaleString("th-TH") : "-"
                  }`,
                );
              }}
            />
          </LayersControl.Overlay>
        )}

        {telemetryStations.length > 0 && (
          <LayersControl.Overlay name="สถานีโทรมาตร" checked={showTelemetryStations}>
            <>
              {telemetryStations.map((station) => (
                <CircleMarker
                  key={station.id}
                  center={[station.latitude, station.longitude]}
                  radius={7}
                  pathOptions={{
                    color: "#1e293b",
                    weight: 1,
                    fillColor: STATUS_COLORS[station.latest_status ?? "no_data"],
                    fillOpacity: 0.9,
                  }}
                >
                  <Popup>
                    <div className="text-sm">
                      <b>{station.station_name}</b> ({station.station_code})
                      <br />
                      แม่น้ำ: {station.river_name ?? "-"}
                      <br />
                      ระดับน้ำล่าสุด: {formatNumber(station.latest_water_level, 2)} ม. (
                      {translateStatus(station.latest_status)})
                      <br />
                      แนวโน้ม: {translateStatus(station.trend)}
                      <br />
                      ระดับตลิ่ง: {formatNumber(station.bank_level, 2)} ม.
                    </div>
                  </Popup>
                </CircleMarker>
              ))}
            </>
          </LayersControl.Overlay>
        )}

        {floodExtents.length > 0 && (
          <LayersControl.Overlay name="ขอบเขตพื้นที่น้ำท่วม" checked={showFloodExtents}>
            <>
              {floodExtents.map((extent) => {
                const fc = floodExtentGeometries[extent.id];
                if (!fc) return null;
                const summary = eventSummaries[extent.event_id];
                return (
                  <GeoJSON
                    key={extent.id}
                    data={fc as unknown as GeoJSON.GeoJsonObject}
                    style={() => ({ color: "#0ea5e9", weight: 2, fillColor: "#0ea5e9", fillOpacity: 0.35 })}
                    onEachFeature={(_feature, layer) => {
                      layer.bindPopup(
                        `<div style="font-size:13px">
                          <b>${eventNames[extent.event_id] ?? "เหตุการณ์น้ำท่วม"}</b><br/>
                          วันที่ตรวจพบ: ${formatThaiDate(extent.analysis_date)}<br/>
                          แหล่งข้อมูล/วิธีวิเคราะห์: ${extent.method}<br/>
                          พื้นที่น้ำท่วม: ${formatNumber(extent.area_sq_km, 2)} ตร.กม.<br/>
                          ${
                            summary
                              ? `ประชากรที่ได้รับผลกระทบ: ${formatNumber(summary.affected_population)} คน<br/>
                                 พื้นที่เกษตรที่ได้รับผลกระทบ: ${formatNumber(summary.affected_agriculture_rai, 1)} ไร่<br/>
                                 มูลค่าความเสียหายโดยประมาณ: ${formatCurrency(summary.estimated_damage)}<br/>`
                              : ""
                          }
                          ระดับความเชื่อมั่น: ${extent.confidence_score ? `${Math.round(extent.confidence_score * 100)}%` : "-"}
                        </div>`,
                      );
                    }}
                  />
                );
              })}
            </>
          </LayersControl.Overlay>
        )}
      </LayersControl>
    </MapContainer>
  );
}

// Fix default marker icon paths not resolving under Vite bundling.
delete (L.Icon.Default.prototype as unknown as { _getIconUrl?: unknown })._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});
