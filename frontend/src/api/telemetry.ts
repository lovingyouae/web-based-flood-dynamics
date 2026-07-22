import { apiClient } from "@/api/client";
import type { TelemetryReading, TelemetryStation } from "@/types";

export async function listTelemetryStations(provinceCode?: string): Promise<TelemetryStation[]> {
  const { data } = await apiClient.get<TelemetryStation[]>("/telemetry/stations", {
    params: { province_code: provinceCode },
  });
  return data;
}

export async function getTelemetryStation(id: string): Promise<TelemetryStation> {
  const { data } = await apiClient.get<TelemetryStation>(`/telemetry/stations/${id}`);
  return data;
}

export async function getTelemetryReadings(id: string, limit = 720): Promise<TelemetryReading[]> {
  const { data } = await apiClient.get<TelemetryReading[]>(`/telemetry/stations/${id}/readings`, {
    params: { limit },
  });
  return data;
}
