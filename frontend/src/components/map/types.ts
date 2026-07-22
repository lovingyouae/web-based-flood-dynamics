import type { BaseLayerId } from "@/stores/mapStore";
import type { AdminLevel, FloodEventSummary, FloodExtent, GeoJSONFeatureCollection, TelemetryStation } from "@/types";

export interface BaseLayerDefinition {
  id: BaseLayerId;
  label: string;
  url: string;
  attribution: string;
  maxZoom?: number;
}

export const BASE_LAYERS: BaseLayerDefinition[] = [
  {
    id: "osm",
    label: "OpenStreetMap",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenStreetMap contributors",
  },
  {
    id: "satellite",
    label: "ภาพถ่ายดาวเทียม",
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "Tiles &copy; Esri",
    maxZoom: 19,
  },
  {
    id: "terrain",
    label: "ภูมิประเทศ",
    url: "https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png",
    attribution: "&copy; OpenTopoMap (CC-BY-SA)",
    maxZoom: 17,
  },
  {
    id: "dark",
    label: "แผนที่มืด",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: "&copy; CARTO",
  },
];

/**
 * Shared contract for a map implementation. The app defaults to a Leaflet
 * implementation (LeafletMapView) but any component satisfying this prop
 * shape (e.g. a future MapLibre GL adapter) can be swapped in via MapView.tsx
 * without touching page-level code.
 */
export interface MapViewProps {
  baseLayer?: BaseLayerId;
  provinceBoundaries?: GeoJSONFeatureCollection;
  districtBoundaries?: GeoJSONFeatureCollection;
  subdistrictBoundaries?: GeoJSONFeatureCollection;
  showProvinces?: boolean;
  showDistricts?: boolean;
  showSubdistricts?: boolean;
  telemetryStations?: TelemetryStation[];
  showTelemetryStations?: boolean;
  floodExtents?: FloodExtent[];
  floodExtentGeometries?: Record<string, GeoJSONFeatureCollection | undefined>;
  eventNames?: Record<string, string>;
  eventSummaries?: Record<string, FloodEventSummary>;
  showFloodExtents?: boolean;
  drawnGeoJson?: GeoJSONFeatureCollection | null;
  enableDraw?: boolean;
  onDrawComplete?: (geojson: GeoJSONFeatureCollection) => void;
  focusAdminCode?: string | null;
  focusLevel?: AdminLevel;
  center?: [number, number];
  zoom?: number;
}
