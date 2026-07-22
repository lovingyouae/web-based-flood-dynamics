import { apiClient } from "@/api/client";
import type { AdministrativeArea, AdminLevel, GeoJSONFeatureCollection } from "@/types";

export async function listProvinces(): Promise<AdministrativeArea[]> {
  const { data } = await apiClient.get<AdministrativeArea[]>("/administrative-areas/provinces");
  return data;
}

export async function listDistricts(provinceCode?: string): Promise<AdministrativeArea[]> {
  const { data } = await apiClient.get<AdministrativeArea[]>("/administrative-areas/districts", {
    params: { province_code: provinceCode },
  });
  return data;
}

export async function listSubdistricts(districtCode?: string): Promise<AdministrativeArea[]> {
  const { data } = await apiClient.get<AdministrativeArea[]>("/administrative-areas/subdistricts", {
    params: { district_code: districtCode },
  });
  return data;
}

export async function getBoundariesGeoJSON(
  level: AdminLevel,
  parentCode?: string,
): Promise<GeoJSONFeatureCollection> {
  const { data } = await apiClient.get<GeoJSONFeatureCollection>("/administrative-areas/boundaries/geojson", {
    params: { level, parent_code: parentCode },
  });
  return data;
}
