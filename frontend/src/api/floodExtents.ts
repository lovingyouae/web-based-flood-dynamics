import { apiClient } from "@/api/client";
import type { FloodExtent, GeoJSONFeatureCollection } from "@/types";

export interface FloodExtentPayload {
  event_id: string;
  satellite_scene_id?: string | null;
  analysis_date: string;
  method: string;
  threshold?: number | null;
  confidence_score?: number | null;
  geometry: Record<string, unknown>;
}

export async function listFloodExtents(eventId?: string): Promise<FloodExtent[]> {
  const { data } = await apiClient.get<FloodExtent[]>("/flood-extents", { params: { event_id: eventId } });
  return data;
}

export async function createFloodExtent(payload: FloodExtentPayload): Promise<FloodExtent> {
  const { data } = await apiClient.post<FloodExtent>("/flood-extents", payload);
  return data;
}

export async function deleteFloodExtent(id: string): Promise<void> {
  await apiClient.delete(`/flood-extents/${id}`);
}

export async function getFloodExtentGeoJSON(id: string): Promise<GeoJSONFeatureCollection> {
  const { data } = await apiClient.get<GeoJSONFeatureCollection>(`/flood-extents/${id}/geojson`);
  return data;
}
