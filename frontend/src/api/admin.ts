import { apiClient } from "@/api/client";
import type { User, UserRole } from "@/types";

export interface CreateUserPayload {
  email: string;
  password: string;
  full_name: string;
  role: UserRole;
  organization?: string | null;
}

export interface DataSource {
  id: string;
  source_name: string;
  source_type: string;
  api_url: string | null;
  authentication_type: string | null;
  configuration: Record<string, unknown> | null;
  refresh_interval: number | null;
  last_sync_at: string | null;
  is_active: boolean;
}

export interface CreateDataSourcePayload {
  source_name: string;
  source_type: string;
  api_url?: string | null;
  authentication_type?: string | null;
  refresh_interval?: number | null;
  is_active?: boolean;
}

export interface AuditLogEntry {
  id: string;
  user_id: string | null;
  action: string;
  resource_type: string;
  resource_id: string | null;
  created_at: string;
}

export interface DamageSettings {
  default_asset_value_per_rai: number;
  default_damage_factor: number;
  default_severity_factor: number;
}

export async function listUsers(): Promise<User[]> {
  const { data } = await apiClient.get<User[]>("/admin/users");
  return data;
}

export async function createUser(payload: CreateUserPayload): Promise<User> {
  const { data } = await apiClient.post<User>("/admin/users", payload);
  return data;
}

export async function updateUser(id: string, payload: Partial<CreateUserPayload> & { is_active?: boolean }): Promise<User> {
  const { data } = await apiClient.put<User>(`/admin/users/${id}`, payload);
  return data;
}

export async function listDataSources(): Promise<DataSource[]> {
  const { data } = await apiClient.get<DataSource[]>("/admin/data-sources");
  return data;
}

export async function createDataSource(payload: CreateDataSourcePayload): Promise<DataSource> {
  const { data } = await apiClient.post<DataSource>("/admin/data-sources", payload);
  return data;
}

export async function deleteDataSource(id: string): Promise<void> {
  await apiClient.delete(`/admin/data-sources/${id}`);
}

export async function listAuditLogs(): Promise<AuditLogEntry[]> {
  const { data } = await apiClient.get<AuditLogEntry[]>("/admin/audit-logs");
  return data;
}

export async function getDamageSettings(): Promise<DamageSettings> {
  const { data } = await apiClient.get<DamageSettings>("/admin/settings/damage");
  return data;
}
