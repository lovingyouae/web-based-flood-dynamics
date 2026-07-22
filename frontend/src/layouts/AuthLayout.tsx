import { Outlet } from "react-router-dom";
import { ToastContainer } from "@/components/common/ToastContainer";

export function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-800 to-brand-900 px-4">
      <Outlet />
      <ToastContainer />
    </div>
  );
}
