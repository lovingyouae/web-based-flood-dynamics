import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { fetchCurrentUser } from "@/api/auth";
import { useAuthStore } from "@/stores/authStore";
import type { UserRole } from "@/types";

interface ProtectedRouteProps {
  children: ReactNode;
  roles?: UserRole[];
}

export function ProtectedRoute({ children, roles }: ProtectedRouteProps) {
  const accessToken = useAuthStore((s) => s.accessToken);
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const { isLoading, isError } = useQuery({
    queryKey: ["current-user"],
    queryFn: async () => {
      const currentUser = await fetchCurrentUser();
      setUser(currentUser);
      return currentUser;
    },
    enabled: Boolean(accessToken) && !user,
    retry: false,
  });

  if (!accessToken) {
    return <Navigate to="/login" replace />;
  }

  if (isLoading) {
    return (
      <div className="flex h-screen items-center justify-center text-slate-400">กำลังตรวจสอบสิทธิ์การใช้งาน...</div>
    );
  }

  if (isError && !user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && user && !roles.includes(user.role)) {
    return (
      <div className="flex h-screen flex-col items-center justify-center gap-2 text-slate-500">
        <div className="text-3xl">🚫</div>
        <p>คุณไม่มีสิทธิ์เข้าถึงหน้านี้</p>
      </div>
    );
  }

  return <>{children}</>;
}
