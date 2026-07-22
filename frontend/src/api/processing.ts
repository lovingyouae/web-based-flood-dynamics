import { apiClient } from "@/api/client";

export interface FloodExtentProcessingPayload {
  event_id: string;
  aoi_geojson: Record<string, unknown>;
  before_date: string;
  after_date: string;
  satellite: string;
  threshold: number;
  cloud_filter: boolean;
}

export interface ProcessingJobResult {
  geometry: Record<string, unknown>;
  area_sq_km: number;
  confidence_score: number;
  water_area_before_sq_km: number;
  water_area_after_sq_km: number;
  metadata: Record<string, unknown>;
}

export interface ProcessingJob {
  id: string;
  job_type: string;
  status: "pending" | "processing" | "completed" | "failed";
  progress: number;
  output_result: ProcessingJobResult | null;
  error_message: string | null;
}

export async function startFloodExtentProcessing(payload: FloodExtentProcessingPayload): Promise<ProcessingJob> {
  const { data } = await apiClient.post<ProcessingJob>("/processing/flood-extent", payload);
  return data;
}
