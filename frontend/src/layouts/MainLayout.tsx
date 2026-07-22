import { useState } from "react";
import { Outlet } from "react-router-dom";
import { Header } from "@/components/common/Header";
import { Sidebar } from "@/components/common/Sidebar";
import { ToastContainer } from "@/components/common/ToastContainer";

export function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);

  return (
    <div className="flex h-screen w-screen overflow-hidden">
      <Sidebar collapsed={collapsed} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header collapsed={collapsed} onToggleSidebar={() => setCollapsed((c) => !c)} />
        <main className="min-h-0 flex-1 overflow-auto bg-slate-50 p-4">
          <Outlet />
        </main>
      </div>
      <ToastContainer />
    </div>
  );
}
