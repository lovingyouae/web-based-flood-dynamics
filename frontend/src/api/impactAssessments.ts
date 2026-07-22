import { apiClient } from "@/api/client";
import type { ImpactAssessment } from "@/types";

export interface CalculateImpactPayload {
  event_id: string;
  flood_extent_id?: string | null;
  asset_value_per_rai?: number | null;
  damage_factor?: number | null;
  severity_factor?: number | null;
}

export async function calculateImpactAssessment(payload: CalculateImpactPayload): Promise<ImpactAssessment[]> {
  const { data } = await apiClient.post<ImpactAssessment[]>("/impact-assessments/calculate", payload);
  return data;
}

export async function getImpactAssessmentsForEvent(eventId: string): Promise<ImpactAssessment[]> {
  const { data } = await apiClient.get<ImpactAssessment[]>(`/impact-assessments/event/${eventId}`);
  return data;
}

export function getImpactAssessmentExportUrl(eventId: string): string {
  return `${apiClient.defaults.baseURL}/impact-assessments/event/${eventId}/export`;
}
