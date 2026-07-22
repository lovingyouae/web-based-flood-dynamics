import { createBrowserRouter, Navigate } from "react-router-dom";
import { AuthLayout } from "@/layouts/AuthLayout";
import { MainLayout } from "@/layouts/MainLayout";
import { AuditLogsPage } from "@/pages/admin/AuditLogsPage";
import { DataSourcesPage } from "@/pages/admin/DataSourcesPage";
import { SettingsPage } from "@/pages/admin/SettingsPage";
import { UsersPage } from "@/pages/admin/UsersPage";
import { DashboardPage } from "@/pages/DashboardPage";
import { DataManagementPage } from "@/pages/DataManagementPage";
import { FloodEventDetailPage } from "@/pages/FloodEventDetailPage";
import { FloodEventsPage } from "@/pages/FloodEventsPage";
import { HydrologyAnalysisPage } from "@/pages/HydrologyAnalysisPage";
import { ImpactAssessmentPage } from "@/pages/ImpactAssessmentPage";
import { LoginPage } from "@/pages/LoginPage";
import { MapPage } from "@/pages/MapPage";
import { NotFoundPage } from "@/pages/NotFoundPage";
import { ReportsPage } from "@/pages/ReportsPage";
import { SatelliteAnalysisPage } from "@/pages/SatelliteAnalysisPage";
import { TelemetryPage } from "@/pages/TelemetryPage";
import { TelemetryStationDetailPage } from "@/pages/TelemetryStationDetailPage";
import { ProtectedRoute } from "@/routes/ProtectedRoute";

export const router = createBrowserRouter([
  {
    element: <AuthLayout />,
    children: [{ path: "/login", element: <LoginPage /> }],
  },
  {
    element: (
      <ProtectedRoute>
        <MainLayout />
      </ProtectedRoute>
    ),
    children: [
      { path: "/", element: <Navigate to="/dashboard" replace /> },
      { path: "/dashboard", element: <DashboardPage /> },
      { path: "/map", element: <MapPage /> },
      { path: "/flood-events", element: <FloodEventsPage /> },
      { path: "/flood-events/:id", element: <FloodEventDetailPage /> },
      { path: "/telemetry", element: <TelemetryPage /> },
      { path: "/telemetry/:id", element: <TelemetryStationDetailPage /> },
      { path: "/satellite-analysis", element: <SatelliteAnalysisPage /> },
      { path: "/hydrology-analysis", element: <HydrologyAnalysisPage /> },
      { path: "/impact-assessment", element: <ImpactAssessmentPage /> },
      { path: "/reports", element: <ReportsPage /> },
      { path: "/data-management", element: <DataManagementPage /> },
      {
        path: "/admin/users",
        element: (
          <ProtectedRoute roles={["administrator"]}>
            <UsersPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/data-sources",
        element: (
          <ProtectedRoute roles={["administrator"]}>
            <DataSourcesPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/settings",
        element: (
          <ProtectedRoute roles={["administrator"]}>
            <SettingsPage />
          </ProtectedRoute>
        ),
      },
      {
        path: "/admin/audit-logs",
        element: (
          <ProtectedRoute roles={["administrator"]}>
            <AuditLogsPage />
          </ProtectedRoute>
        ),
      },
    ],
  },
  { path: "*", element: <NotFoundPage /> },
], { basename: import.meta.env.BASE_URL });
