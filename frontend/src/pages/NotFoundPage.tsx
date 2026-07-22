import { Link } from "react-router-dom";

export function NotFoundPage() {
  return (
    <div className="flex h-screen flex-col items-center justify-center gap-3 text-slate-500">
      <div className="text-4xl">404</div>
      <p>ไม่พบหน้าที่ท่านต้องการ</p>
      <Link to="/dashboard" className="text-brand-600 underline">
        กลับสู่แดชบอร์ด
      </Link>
    </div>
  );
}
