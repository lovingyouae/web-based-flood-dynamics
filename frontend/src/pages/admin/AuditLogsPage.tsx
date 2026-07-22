import { useQuery } from "@tanstack/react-query";
import { listAuditLogs } from "@/api/admin";
import { Card } from "@/components/common/Card";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { formatThaiDate } from "@/utils/format";

export function AuditLogsPage() {
  const logsQuery = useQuery({ queryKey: ["audit-logs"], queryFn: listAuditLogs });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-xl font-bold text-slate-800">บันทึกการใช้งานระบบ (Audit Log)</h1>
        <p className="text-sm text-slate-400">บันทึกการสร้าง แก้ไข และลบข้อมูลสำคัญโดยผู้ดูแลระบบ</p>
      </div>

      {logsQuery.isLoading ? (
        <CardSkeleton />
      ) : (logsQuery.data ?? []).length === 0 ? (
        <EmptyState title="ยังไม่มีบันทึกการใช้งาน" />
      ) : (
        <Card>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-left text-xs uppercase text-slate-400">
                  <th className="py-2">เวลา</th>
                  <th className="py-2">การกระทำ</th>
                  <th className="py-2">ประเภททรัพยากร</th>
                  <th className="py-2">รหัสทรัพยากร</th>
                </tr>
              </thead>
              <tbody>
                {(logsQuery.data ?? []).map((log) => (
                  <tr key={log.id} className="border-b border-slate-50 last:border-0">
                    <td className="py-2">{formatThaiDate(log.created_at)}</td>
                    <td className="py-2">{log.action}</td>
                    <td className="py-2">{log.resource_type}</td>
                    <td className="py-2 text-xs text-slate-400">{log.resource_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}
