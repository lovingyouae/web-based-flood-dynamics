export type UserRole = "administrator" | "analyst" | "viewer";

export interface User {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  organization: string | null;
  is_active: boolean;
}

export type FloodEventStatus = "monitoring" | "active" | "receding" | "closed";

export interface FloodEvent {
  id: string;
  event_code: string;
  event_name: string;
  description: string | null;
  start_date: string;
  end_date: string | null;
  status: FloodEventStatus;
  province_codes: string[] | null;
  source: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface FloodEventSummary {
  event_id: string;
  total_flooded_area_sq_km: number;
  affected_provinces: number;
  affected_districts: number;
  affected_subdistricts: number;
  affected_population: number;
  affected_agriculture_rai: number;
  estimated_damage: number;
}

export interface FloodEventTimelinePoint {
  analysis_date: string;
  area_sq_km: number;
  confidence_score: number | null;
}

export type AdminLevel = "province" | "district" | "subdistrict";

export interface AdministrativeArea {
  id: string;
  admin_code: string;
  admin_name: string;
  admin_level: AdminLevel;
  province_code: string | null;
  district_code: string | null;
  subdistrict_code: string | null;
  population: number | null;
  households: number | null;
}

export type StationStatus = "normal" | "watch" | "critical" | "no_data";

export interface TelemetryStation {
  id: string;
  station_code: string;
  station_name: string;
  river_name: string | null;
  basin_name: string | null;
  province_code: string | null;
  bank_level: number | null;
  warning_level: number | null;
  critical_level: number | null;
  data_source: string | null;
  is_active: boolean;
  latitude: number;
  longitude: number;
  latest_water_level: number | null;
  latest_status: StationStatus | null;
  trend: "rising" | "falling" | "stable" | null;
}

export interface TelemetryReading {
  id: string;
  measured_at: string;
  water_level: number | null;
  discharge: number | null;
  rainfall: number | null;
  status: StationStatus;
}

export interface FloodExtent {
  id: string;
  event_id: string;
  satellite_scene_id: string | null;
  analysis_date: string;
  method: string;
  threshold: number | null;
  confidence_score: number | null;
  area_sq_km: number;
  raster_path: string | null;
  created_at: string;
}

export type RiskLevel = "low" | "moderate" | "high" | "severe";

export interface ImpactAssessment {
  id: string;
  event_id: string;
  admin_area_id: string;
  admin_name: string | null;
  admin_level: string | null;
  flooded_area_sq_km: number;
  flooded_area_rai: number;
  affected_population: number;
  affected_households: number;
  affected_agriculture_rai: number;
  affected_road_km: number;
  affected_hospitals: number;
  affected_schools: number;
  affected_bridges: number;
  estimated_damage: number;
  risk_level: RiskLevel;
  confidence_score: number | null;
  calculated_at: string;
}

export interface GeoJSONFeatureCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: Record<string, unknown>;
    properties: Record<string, unknown>;
  }>;
}
