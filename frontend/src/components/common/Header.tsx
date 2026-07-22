import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import { translateStatus } from "@/utils/format";

interface HeaderProps {
  collapsed: boolean;
  onToggleSidebar: () => void;
}

export function Header({ collapsed, onToggleSidebar }: HeaderProps) {
  const { user, logout } = useAuthStore();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate("/login", { replace: true });
  }

  return (
    <header className="flex h-14 items-center justify-between border-b border-slate-200 bg-white px-4">
      <button
        onClick={onToggleSidebar}
        className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
        aria-label="เปิด/ปิดเมนูด้านข้าง"
      >
        {collapsed ? "☰" : "⮜"}
      </button>
      <div className="flex items-center gap-4">
        <span className="text-sm text-slate-500">
          {user?.full_name}{" "}
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-500">
            {translateStatus(user?.role)}
          </span>
        </span>
        <button
          onClick={handleLogout}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50"
        >
          ออกจากระบบ
        </button>
      </div>
    </header>
  );
}
