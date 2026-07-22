import { useQueryClient, useMutation, useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "react-router-dom";
import { createFloodEvent, listFloodEvents } from "@/api/floodEvents";
import { getApiErrorMessage } from "@/api/client";
import { Badge } from "@/components/common/Badge";
import { CardSkeleton } from "@/components/common/LoadingSkeleton";
import { EmptyState } from "@/components/common/EmptyState";
import { ErrorState } from "@/components/common/ErrorState";
import { FloodEventFormModal, type FloodEventFormValues } from "@/features/flood-events/FloodEventFormModal";
import { useAuthStore } from "@/stores/authStore";
import { useToastStore } from "@/stores/toastStore";
import { formatThaiDate, translateStatus } from "@/utils/format";

const STATUS_BADGE_TONE: Record<string, "slate" | "blue" | "amber" | "rose"> = {
  monitoring: "blue",
  active: "rose",
  receding: "amber",
  closed: "slate",
};

export function FloodEventsPage() {
  const [modalOpen, setModalOpen] = useState(false);
  const role = useAuthStore((s) => s.user?.role);
  const canEdit = role === "administrator" || role === "analyst";
  const queryClient = useQueryClient();
  const pushToast = useToastStore((s) => s.push);

  const eventsQuery = useQuery({ queryKey: ["flood-events"], queryFn: listFloodEvents });

  const createMutation = useMutation({
    mutationFn: (values: FloodEventFormValues) =>
      createFloodEvent({
        ...values,
        description: values.description || null,
        end_date: values.end_date || null,
        source: values.source || null,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["flood-events"] });
      pushToast("สร้างเหตุการณ์น้ำท่วมสำเร็จ", "success");
      setModalOpen(false);
    },
    onError: (error) => pushToast(getApiErrorMessage(error, "สร้างเหตุการณ์ไม่สำเร็จ"), "error"),
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-800">เหตุการณ์น้ำท่วม</h1>
          <p className="text-sm text-slate-400">รายการเหตุการณ์น้ำท่วมที่บันทึกในระบบ</p>
        </div>
        {canEdit && (
          <button
            onClick={() => setModalOpen(true)}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
          >
            + สร้างเหตุการณ์ใหม่
          </button>
        )}
      </div>

      {eventsQuery.isLoading ? (
        <CardSkeleton />
      ) : eventsQuery.isError ? (
        <ErrorState onRetry={() => eventsQuery.refetch()} />
      ) : (eventsQuery.data ?? []).length === 0 ? (
        <EmptyState title="ยังไม่มีเหตุการณ์น้ำท่วม" description="เริ่มต้นโดยการสร้างเหตุการณ์ใหม่" />
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50 text-left text-xs uppercase text-slate-400">
                <th className="px-4 py-2.5">รหัสเหตุการณ์</th>
                <th className="px-4 py-2.5">ชื่อเหตุการณ์</th>
                <th className="px-4 py-2.5">วันที่เริ่มต้น</th>
                <th className="px-4 py-2.5">วันที่สิ้นสุด</th>
                <th className="px-4 py-2.5">สถานะ</th>
              </tr>
            </thead>
            <tbody>
              {(eventsQuery.data ?? []).map((event) => (
                <tr key={event.id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                  <td className="px-4 py-2.5">
                    <Link to={`/flood-events/${event.id}`} className="font-medium text-brand-600 hover:underline">
                      {event.event_code}
                    </Link>
                  </td>
                  <td className="px-4 py-2.5">{event.event_name}</td>
                  <td className="px-4 py-2.5">{formatThaiDate(event.start_date)}</td>
                  <td className="px-4 py-2.5">{formatThaiDate(event.end_date)}</td>
                  <td className="px-4 py-2.5">
                    <Badge label={translateStatus(event.status)} tone={STATUS_BADGE_TONE[event.status]} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FloodEventFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        submitting={createMutation.isPending}
        onSubmit={(values) => createMutation.mutateAsync(values).then(() => undefined)}
      />
    </div>
  );
}
