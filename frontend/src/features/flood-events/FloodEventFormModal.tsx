import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { FloodEvent, FloodEventStatus } from "@/types";

const schema = z.object({
  event_code: z.string().min(1, "กรุณากรอกรหัสเหตุการณ์").max(50),
  event_name: z.string().min(1, "กรุณากรอกชื่อเหตุการณ์").max(255),
  description: z.string().optional(),
  start_date: z.string().min(1, "กรุณาเลือกวันที่เริ่มต้น"),
  end_date: z.string().optional(),
  status: z.enum(["monitoring", "active", "receding", "closed"]),
  source: z.string().optional(),
});

export type FloodEventFormValues = z.infer<typeof schema>;

interface FloodEventFormModalProps {
  open: boolean;
  initialValue?: FloodEvent | null;
  onSubmit: (values: FloodEventFormValues) => Promise<void>;
  onClose: () => void;
  submitting?: boolean;
}

const STATUS_OPTIONS: { value: FloodEventStatus; label: string }[] = [
  { value: "monitoring", label: "กำลังติดตาม" },
  { value: "active", label: "กำลังเกิดเหตุ" },
  { value: "receding", label: "น้ำกำลังลด" },
  { value: "closed", label: "ปิดเคส" },
];

export function FloodEventFormModal({ open, initialValue, onSubmit, onClose, submitting }: FloodEventFormModalProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FloodEventFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { status: "monitoring" },
  });

  useEffect(() => {
    if (open) {
      reset(
        initialValue
          ? {
              event_code: initialValue.event_code,
              event_name: initialValue.event_name,
              description: initialValue.description ?? "",
              start_date: initialValue.start_date,
              end_date: initialValue.end_date ?? "",
              status: initialValue.status,
              source: initialValue.source ?? "",
            }
          : { status: "monitoring", event_code: "", event_name: "", start_date: "", description: "", end_date: "", source: "" },
      );
    }
  }, [open, initialValue, reset]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/40 px-4">
      <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl">
        <h3 className="mb-4 text-base font-semibold text-slate-800">
          {initialValue ? "แก้ไขเหตุการณ์น้ำท่วม" : "สร้างเหตุการณ์น้ำท่วมใหม่"}
        </h3>
        <form onSubmit={handleSubmit((v) => onSubmit(v))} className="space-y-3" noValidate>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="event_code" className="mb-1 block text-sm text-slate-600">รหัสเหตุการณ์</label>
              <input
                id="event_code"
                {...register("event_code")}
                disabled={Boolean(initialValue)}
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:bg-slate-100"
              />
              {errors.event_code && <p className="mt-1 text-xs text-rose-600">{errors.event_code.message}</p>}
            </div>
            <div>
              <label htmlFor="status" className="mb-1 block text-sm text-slate-600">สถานะ</label>
              <select id="status" {...register("status")} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm">
                {STATUS_OPTIONS.map((o) => (
                  <option key={o.value} value={o.value}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="event_name" className="mb-1 block text-sm text-slate-600">ชื่อเหตุการณ์</label>
            <input id="event_name" {...register("event_name")} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
            {errors.event_name && <p className="mt-1 text-xs text-rose-600">{errors.event_name.message}</p>}
          </div>

          <div>
            <label htmlFor="description" className="mb-1 block text-sm text-slate-600">รายละเอียด</label>
            <textarea id="description" {...register("description")} rows={2} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="start_date" className="mb-1 block text-sm text-slate-600">วันที่เริ่มต้น</label>
              <input id="start_date" type="date" {...register("start_date")} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
              {errors.start_date && <p className="mt-1 text-xs text-rose-600">{errors.start_date.message}</p>}
            </div>
            <div>
              <label htmlFor="end_date" className="mb-1 block text-sm text-slate-600">วันที่สิ้นสุด</label>
              <input id="end_date" type="date" {...register("end_date")} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
            </div>
          </div>

          <div>
            <label htmlFor="source" className="mb-1 block text-sm text-slate-600">แหล่งข้อมูล</label>
            <input id="source" {...register("source")} className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm" />
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
            >
              ยกเลิก
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-brand-600 px-4 py-1.5 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {submitting ? "กำลังบันทึก..." : "บันทึก"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
