import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createDataSource, deleteDataSource, listDataSources, type CreateDataSourcePayload } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { Badge } from "@/components/common/Badge";
import { Card } from "@/components/common/Card";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { useToastStore } from "@/stores/toastStore";
import { formatThaiDate } from "@/utils/format";

const emptyForm: CreateDataSourcePayload = { source_name: "", source_type: "telemetry_api", api_url: "" };

export function DataSourcesPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const sourcesQuery = useQuery({ queryKey: ["data-sources"], queryFn: listDataSources });
  const [form, setForm] = useState<CreateDataSourcePayload>(emptyForm);
  const [toDelete, setToDelete] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () => createDataSource(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["data-sources"] });
      pushToast("เพิ่มแหล่งข้อมูลสำเร็จ", "success");
      setForm(emptyForm);
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "เพิ่มแหล่งข้อมูลไม่สำเร็จ"), "error"),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => deleteDataSource(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["data-sources"] });
      pushToast("ลบแหล่งข้อมูลสำเร็จ", "success");
      setToDelete(null);
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "ลบไม่สำเร็จ"), "error"),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">จัดการแหล่งข้อมูล</h1>
        <p className="text-sm text-slate-400">กำหนดค่าการเชื่อมต่อ API ภายนอก เช่น สถานีโทรมาตรหรือภาพถ่ายดาวเทียม</p>
      </div>

      <Card title="เพิ่มแหล่งข้อมูลใหม่">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="grid grid-cols-1 gap-3 md:grid-cols-4"
        >
          <input
            required
            placeholder="ชื่อแหล่งข้อมูล"
            value={form.source_name}
            onChange={(e) => setForm({ ...form, source_name: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <select
            value={form.source_type}
            onChange={(e) => setForm({ ...form, source_type: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="telemetry_api">API สถานีโทรมาตร</option>
            <option value="satellite_provider">ผู้ให้บริการภาพถ่ายดาวเทียม</option>
            <option value="other">อื่นๆ</option>
          </select>
          <input
            placeholder="API URL"
            value={form.api_url ?? ""}
            onChange={(e) => setForm({ ...form, api_url: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="rounded-lg bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            + เพิ่มแหล่งข้อมูล
          </button>
        </form>
      </Card>

      {sourcesQuery.isLoading ? (
        <CardSkeleton />
      ) : (sourcesQuery.data ?? []).length === 0 ? (
        <EmptyState title="ยังไม่มีแหล่งข้อมูลที่กำหนดค่า" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase text-slate-400">
                <th className="px-4 py-2.5">ชื่อ</th>
                <th className="px-4 py-2.5">ประเภท</th>
                <th className="px-4 py-2.5">API URL</th>
                <th className="px-4 py-2.5">ซิงค์ล่าสุด</th>
                <th className="px-4 py-2.5">สถานะ</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {(sourcesQuery.data ?? []).map((source) => (
                <tr key={source.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-2.5">{source.source_name}</td>
                  <td className="px-4 py-2.5">{source.source_type}</td>
                  <td className="px-4 py-2.5 text-xs text-slate-500">{source.api_url || "-"}</td>
                  <td className="px-4 py-2.5">{source.last_sync_at ? formatThaiDate(source.last_sync_at) : "ยังไม่เคยซิงค์"}</td>
                  <td className="px-4 py-2.5">
                    <Badge label={source.is_active ? "ใช้งาน" : "ปิดใช้งาน"} tone={source.is_active ? "emerald" : "slate"} />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button onClick={() => setToDelete(source.id)} className="text-xs text-rose-600 hover:underline">
                      ลบ
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="ยืนยันการลบแหล่งข้อมูล"
        danger
        confirmLabel="ลบ"
        onCancel={() => setToDelete(null)}
        onConfirm={() => toDelete && deleteMutation.mutate(toDelete)}
      />
    </div>
  );
}
