import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { createUser, listUsers, updateUser, type CreateUserPayload } from "@/api/admin";
import { getApiErrorMessage } from "@/api/client";
import { Badge } from "@/components/common/Badge";
import { Card } from "@/components/common/Card";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { useToastStore } from "@/stores/toastStore";
import { translateStatus } from "@/utils/format";
import type { UserRole } from "@/types";

const emptyForm: CreateUserPayload = { email: "", password: "", full_name: "", role: "viewer", organization: "" };

export function UsersPage() {
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);
  const usersQuery = useQuery({ queryKey: ["admin-users"], queryFn: listUsers });
  const [form, setForm] = useState<CreateUserPayload>(emptyForm);

  const createMutation = useMutation({
    mutationFn: () => createUser(form),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      pushToast("สร้างผู้ใช้งานสำเร็จ", "success");
      setForm(emptyForm);
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "สร้างผู้ใช้งานไม่สำเร็จ"), "error"),
  });

  const toggleActiveMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: string; is_active: boolean }) => updateUser(id, { is_active }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users"] });
      pushToast("อัปเดตสถานะผู้ใช้งานสำเร็จ", "success");
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "อัปเดตไม่สำเร็จ"), "error"),
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">จัดการผู้ใช้งาน</h1>
        <p className="text-sm text-slate-400">สร้างบัญชีผู้ใช้และกำหนดบทบาทการเข้าถึงระบบ</p>
      </div>

      <Card title="สร้างผู้ใช้งานใหม่">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="grid grid-cols-1 gap-3 md:grid-cols-5"
        >
          <input
            required
            type="email"
            placeholder="อีเมล"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm md:col-span-1"
          />
          <input
            required
            type="password"
            placeholder="รหัสผ่าน"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <input
            required
            placeholder="ชื่อ-นามสกุล"
            value={form.full_name}
            onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <select
            value={form.role}
            onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          >
            <option value="viewer">ผู้ใช้งานทั่วไป</option>
            <option value="analyst">นักวิเคราะห์</option>
            <option value="administrator">ผู้ดูแลระบบ</option>
          </select>
          <button
            type="submit"
            disabled={createMutation.isPending}
            className="rounded-lg bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {createMutation.isPending ? "กำลังสร้าง..." : "+ สร้างผู้ใช้"}
          </button>
        </form>
      </Card>

      {usersQuery.isLoading ? (
        <CardSkeleton />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase text-slate-400">
                <th className="px-4 py-2.5">อีเมล</th>
                <th className="px-4 py-2.5">ชื่อ-นามสกุล</th>
                <th className="px-4 py-2.5">บทบาท</th>
                <th className="px-4 py-2.5">สถานะ</th>
                <th className="px-4 py-2.5" />
              </tr>
            </thead>
            <tbody>
              {(usersQuery.data ?? []).map((user) => (
                <tr key={user.id} className="border-b border-slate-50 last:border-0">
                  <td className="px-4 py-2.5">{user.email}</td>
                  <td className="px-4 py-2.5">{user.full_name}</td>
                  <td className="px-4 py-2.5">
                    <Badge label={translateStatus(user.role)} tone="blue" />
                  </td>
                  <td className="px-4 py-2.5">
                    <Badge label={user.is_active ? "ใช้งาน" : "ปิดใช้งาน"} tone={user.is_active ? "emerald" : "slate"} />
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => toggleActiveMutation.mutate({ id: user.id, is_active: !user.is_active })}
                      className="text-xs text-brand-600 hover:underline"
                    >
                      {user.is_active ? "ปิดใช้งาน" : "เปิดใช้งาน"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
