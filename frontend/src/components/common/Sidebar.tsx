import { NavLink } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";

interface NavItem {
  to: string;
  label: string;
  icon: string;
  roles?: Array<"administrator" | "analyst" | "viewer">;
}

const NAV_ITEMS: NavItem[] = [
  { to: "/dashboard", label: "แดชบอร์ด", icon: "📊" },
  { to: "/map", label: "แผนที่", icon: "🗺️" },
  { to: "/flood-events", label: "เหตุการณ์น้ำท่วม", icon: "🌊" },
  { to: "/telemetry", label: "สถานีโทรมาตร", icon: "📡" },
  { to: "/satellite-analysis", label: "วิเคราะห์ภาพถ่ายดาวเทียม", icon: "🛰️", roles: ["administrator", "analyst"] },
  { to: "/hydrology-analysis", label: "วิเคราะห์อุทกวิทยา", icon: "⛰️", roles: ["administrator", "analyst"] },
  { to: "/impact-assessment", label: "ประเมินผลกระทบ", icon: "📈" },
  { to: "/reports", label: "รายงาน", icon: "📄" },
  { to: "/data-management", label: "จัดการข้อมูลนำเข้า", icon: "📥", roles: ["administrator", "analyst"] },
];

const ADMIN_ITEMS: NavItem[] = [
  { to: "/admin/users", label: "ผู้ใช้งาน", icon: "👤" },
  { to: "/admin/data-sources", label: "แหล่งข้อมูล", icon: "🔌" },
  { to: "/admin/settings", label: "ตั้งค่าระบบ", icon: "⚙️" },
  { to: "/admin/audit-logs", label: "บันทึกการใช้งาน", icon: "🧾" },
];

interface SidebarProps {
  collapsed: boolean;
}

export function Sidebar({ collapsed }: SidebarProps) {
  const role = useAuthStore((s) => s.user?.role);

  const visibleItems = NAV_ITEMS.filter((item) => !item.roles || (role && item.roles.includes(role)));
  const showAdmin = role === "administrator";

  return (
    <aside
      className={`h-full shrink-0 overflow-y-auto border-r border-slate-200 bg-brand-800 text-brand-50 transition-all ${
        collapsed ? "w-16" : "w-64"
      }`}
    >
      <div className="flex h-14 items-center gap-2 border-b border-brand-700 px-4">
        <span className="text-xl">🌊</span>
        {!collapsed && <span className="text-sm font-semibold leading-tight">ระบบติดตามน้ำท่วม</span>}
      </div>
      <nav className="flex flex-col gap-1 p-2">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                isActive ? "bg-brand-600 text-white" : "text-brand-100 hover:bg-brand-700"
              }`
            }
          >
            <span className="text-base">{item.icon}</span>
            {!collapsed && <span>{item.label}</span>}
          </NavLink>
        ))}
        {showAdmin && (
          <>
            <div className={`mt-3 border-t border-brand-700 pt-3 ${collapsed ? "" : "px-3"}`}>
              {!collapsed && <p className="mb-1 text-xs uppercase tracking-wide text-brand-300">การดูแลระบบ</p>}
            </div>
            {ADMIN_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
                    isActive ? "bg-brand-600 text-white" : "text-brand-100 hover:bg-brand-700"
                  }`
                }
              >
                <span className="text-base">{item.icon}</span>
                {!collapsed && <span>{item.label}</span>}
              </NavLink>
            ))}
          </>
        )}
      </nav>
    </aside>
  );
}
