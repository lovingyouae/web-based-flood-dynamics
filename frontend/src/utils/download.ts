import { apiClient } from "@/api/client";

export async function downloadFromApi(path: string, filename: string): Promise<void> {
  const response = await apiClient.get(path, { responseType: "blob" });
  const url = URL.createObjectURL(response.data as Blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
