import { useToastStore, type ToastTone } from "@/stores/toastStore";

const TONE_CLASSES: Record<ToastTone, string> = {
  success: "bg-emerald-600",
  error: "bg-rose-600",
  info: "bg-slate-800",
};

export function ToastContainer() {
  const { toasts, dismiss } = useToastStore();

  return (
    <div className="fixed bottom-4 right-4 z-[2000] flex flex-col gap-2">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className={`min-w-[240px] cursor-pointer rounded-lg px-4 py-2 text-sm text-white shadow-lg ${TONE_CLASSES[toast.tone]}`}
          onClick={() => dismiss(toast.id)}
          role="alert"
        >
          {toast.message}
        </div>
      ))}
    </div>
  );
}
