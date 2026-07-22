import { apiClient } from "@/api/client";
import type { FloodEvent, FloodEventStatus, FloodEventSummary, FloodEventTimelinePoint } from "@/types";

export interface FloodEventPayload {
  event_code: string;
  event_name: string;
  description?: string | null;
  start_date: string;
  end_date?: string | null;
  status?: FloodEventStatus;
  province_codes?: string[] | null;
  source?: string | null;
}

export async function listFloodEvents(): Promise<FloodEvent[]> {
  const { data } = await apiClient.get<FloodEvent[]>("/flood-events");
  return data;
}

export async function getFloodEvent(id: string): Promise<FloodEvent> {
  const { data } = await apiClient.get<FloodEvent>(`/flood-events/${id}`);
  return data;
}

export async function createFloodEvent(payload: FloodEventPayload): Promise<FloodEvent> {
  const { data } = await apiClient.post<FloodEvent>("/flood-events", payload);
  return data;
}

export async function updateFloodEvent(id: string, payload: Partial<FloodEventPayload>): Promise<FloodEvent> {
  const { data } = await apiClient.put<FloodEvent>(`/flood-events/${id}`, payload);
  return data;
}

export async function deleteFloodEvent(id: string): Promise<void> {
  await apiClient.delete(`/flood-events/${id}`);
}

export async function getFloodEventSummary(id: string): Promise<FloodEventSummary> {
  const { data } = await apiClient.get<FloodEventSummary>(`/flood-events/${id}/summary`);
  return data;
}

export async function getFloodEventTimeline(id: string): Promise<FloodEventTimelinePoint[]> {
  const { data } = await apiClient.get<FloodEventTimelinePoint[]>(`/flood-events/${id}/timeline`);
  return data;
}
