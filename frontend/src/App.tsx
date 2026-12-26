import React, { Suspense, lazy } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig, motion } from "framer-motion";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import { EcoSyncProvider } from "./context/EcoSyncContext";
import { RouteErrorBoundary } from "./components/RouteErrorBoundary";
import { WelcomeLandingPage } from "./pages/WelcomeLandingPage";

const CHUNK_RELOAD_KEY = "ecosync-chunk-reload-v1";

function isDynamicImportError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  return (
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("ChunkLoadError") ||
    msg.includes("Loading chunk")
  );
}

const lazyPage = <T extends Record<string, unknown>, K extends keyof T>(
  loader: () => Promise<T>,
  exportName: K,
) =>
  lazy(async () => {
    try {
      const mod = await loader();
      try {
        sessionStorage.removeItem(CHUNK_RELOAD_KEY);
      } catch {
        // ignore storage errors
      }
      return { default: mod[exportName] as React.ComponentType<object> };
    } catch (err) {
      if (isDynamicImportError(err) && typeof window !== "undefined") {
        let alreadyReloaded = false;
        try {
          alreadyReloaded = sessionStorage.getItem(CHUNK_RELOAD_KEY) === "1";
          if (!alreadyReloaded) sessionStorage.setItem(CHUNK_RELOAD_KEY, "1");
        } catch {
          // ignore
        }
        if (!alreadyReloaded) {
          window.location.reload();
          return new Promise<{ default: React.ComponentType<object> }>(() => {});
        }
      }
      throw err;
    }
  });

const LayoutShell = lazyPage(() => import("./components/LayoutShell"), "LayoutShell");
const OverviewPage = lazyPage(() => import("./pages/OverviewPage"), "OverviewPage");
const AnalyticsPage = lazyPage(() => import("./pages/MonitoringAnalyticsPages"), "AnalyticsPage");
const ForecastPage = lazyPage(() => import("./pages/MonitoringAnalyticsPages"), "ForecastPage");
const MonitoringPage = lazyPage(() => import("./pages/MonitoringAnalyticsPages"), "MonitoringPage");
const BillsPage = lazyPage(() => import("./pages/BillingTariffsPages"), "BillsPage");
const TariffsPage = lazyPage(() => import("./pages/BillingTariffsPages"), "TariffsPage");
const DeviceAddPage = lazyPage(() => import("./pages/DevicesRoomsPages"), "DeviceAddPage");
const DeviceDetailPage = lazyPage(() => import("./pages/DevicesRoomsPages"), "DeviceDetailPage");
const DevicesPage = lazyPage(() => import("./pages/DevicesRoomsPages"), "DevicesPage");
const RoomsPage = lazyPage(() => import("./pages/DevicesRoomsPages"), "RoomsPage");
const AnomaliesPage = lazyPage(() => import("./pages/AutomationAnomaliesPages"), "AnomaliesPage");
const AutomationPage = lazyPage(() => import("./pages/AutomationAnomaliesPages"), "AutomationPage");
const BatteryPage = lazyPage(() => import("./pages/RenewablesStorageEvPages"), "BatteryPage");
const DigitalTwinPage = lazyPage(() => import("./pages/RenewablesStorageEvPages"), "DigitalTwinPage");
const EvChargingPage = lazyPage(() => import("./pages/RenewablesStorageEvPages"), "EvChargingPage");
const SolarPage = lazyPage(() => import("./pages/RenewablesStorageEvPages"), "SolarPage");
const EnergyTradingPage = lazyPage(() => import("./pages/MicrogridTradingLoadWeatherPages"), "EnergyTradingPage");
const LoadBalancingPage = lazyPage(() => import("./pages/MicrogridTradingLoadWeatherPages"), "LoadBalancingPage");
const MicrogridPage = lazyPage(() => import("./pages/MicrogridTradingLoadWeatherPages"), "MicrogridPage");
const WeatherPage = lazyPage(() => import("./pages/MicrogridTradingLoadWeatherPages"), "WeatherPage");
const CarbonPage = lazyPage(() => import("./pages/AiCarbonGoalsReportsPages"), "CarbonPage");
const GoalsPage = lazyPage(() => import("./pages/AiCarbonGoalsReportsPages"), "GoalsPage");
const NexusAiPage = lazyPage(() => import("./pages/AiCarbonGoalsReportsPages"), "NexusAiPage");
const OptimizationPage = lazyPage(() => import("./pages/AiCarbonGoalsReportsPages"), "OptimizationPage");
const ReportsPage = lazyPage(() => import("./pages/AiCarbonGoalsReportsPages"), "ReportsPage");
const BillAnalyzerPage = lazyPage(() => import("./pages/AdvancedModulesPages"), "BillAnalyzerPage");
const EventReplayPage = lazyPage(() => import("./pages/AdvancedModulesPages"), "EventReplayPage");
const OutageSimulatorPage = lazyPage(() => import("./pages/AdvancedModulesPages"), "OutageSimulatorPage");
const SolarRoiCalculatorPage = lazyPage(() => import("./pages/AdvancedModulesPages"), "SolarRoiCalculatorPage");
const WhatIfSimulatorPage = lazyPage(() => import("./pages/AdvancedModulesPages"), "WhatIfSimulatorPage");
const BadgesPage = lazyPage(() => import("./pages/BadgesProfileAccountPages"), "BadgesPage");
const AdminPage = lazyPage(() => import("./pages/OperationsAdminProfileSettingsPages"), "AdminPage");
const NotificationsPage = lazyPage(() => import("./pages/OperationsAdminProfileSettingsPages"), "NotificationsPage");
const ProfilePage = lazyPage(() => import("./pages/OperationsAdminProfileSettingsPages"), "ProfilePage");
const PropertiesPage = lazyPage(() => import("./pages/OperationsAdminProfileSettingsPages"), "PropertiesPage");
const SettingsPage = lazyPage(() => import("./pages/OperationsAdminProfileSettingsPages"), "SettingsPage");
const SubscriptionPage = lazyPage(() => import("./pages/OperationsAdminProfileSettingsPages"), "SubscriptionPage");
const ForgotPasswordPage = lazyPage(() => import("./pages/AuthPages"), "ForgotPasswordPage");
const LoadingPage = lazyPage(() => import("./pages/AuthPages"), "LoadingPage");
const LoginPage = lazyPage(() => import("./pages/AuthPages"), "LoginPage");
const LoginSuccessPage = lazyPage(() => import("./pages/AuthPages"), "LoginSuccessPage");
const LogoutPage = lazyPage(() => import("./pages/AuthPages"), "LogoutPage");
const RegisterPage = lazyPage(() => import("./pages/AuthPages"), "RegisterPage");
const ResetPasswordPage = lazyPage(() => import("./pages/AuthPages"), "ResetPasswordPage");
const SplashPage = lazyPage(() => import("./pages/AuthPages"), "SplashPage");
const VerifyEmailPage = lazyPage(() => import("./pages/AuthPages"), "VerifyEmailPage");

const RouteFallback: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-light-surface dark:bg-dark-surface text-light-on-surface dark:text-dark-on-surface">
    <div className="flex items-center gap-3 px-4 py-2.5 rounded-full border border-light-outline-variant dark:border-dark-outline-variant bg-light-surface-container-low dark:bg-dark-surface-container-low">
      <span className="w-2.5 h-2.5 rounded-full bg-emerald-green animate-ping" aria-hidden="true" />
      <span className="font-mono text-xs tracking-wide">Loading EcoSync Nexus…</span>
    </div>
  </div>
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10000,
      retry: 1,
    },
  },
});

const DashboardShellRoute: React.FC = () => {
  const location = useLocation();
  return (
    <LayoutShell>
      <RouteErrorBoundary resetKey={location.pathname}>
        <motion.div
          key={location.pathname}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
          className="eco-stagger flex flex-col gap-gutter-md lg:gap-gutter-lg"
        >
          <Outlet />
        </motion.div>
      </RouteErrorBoundary>
    </LayoutShell>
  );
};

export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <QueryClientProvider client={queryClient}>
        <BrowserRouter>
          <AuthProvider>
            <EcoSyncProvider>
              <RouteErrorBoundary>
              <Suspense fallback={<RouteFallback />}>
              <Routes>
                {/* Public Stitch Landing & Auth Screens (Standalone Full-Screen Views) */}
                <Route path="/" element={<WelcomeLandingPage />} />
                <Route path="/welcome" element={<WelcomeLandingPage />} />
                <Route path="/splash" element={<SplashPage />} />
                <Route path="/loading" element={<LoadingPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/verify-email" element={<VerifyEmailPage />} />
                <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />
                <Route path="/login-success" element={<LoginSuccessPage />} />
                <Route path="/logout" element={<LogoutPage />} />

                {/* Authenticated / Demo Dashboard Shell & All 31 Connected Routes */}
                <Route element={<DashboardShellRoute />}>
                  <Route path="/overview" element={<OverviewPage />} />
                  <Route path="/monitoring" element={<MonitoringPage />} />
                  <Route path="/analytics" element={<AnalyticsPage />} />
                  <Route path="/forecast" element={<ForecastPage />} />
                  <Route path="/bills" element={<BillsPage />} />
                  <Route path="/tariffs" element={<TariffsPage />} />
                  <Route path="/devices" element={<DevicesPage />} />
                  <Route path="/devices/add" element={<DeviceAddPage />} />
                  <Route path="/devices/:id" element={<DeviceDetailPage />} />
                  <Route path="/rooms" element={<RoomsPage />} />
                  <Route path="/automation" element={<AutomationPage />} />
                  <Route path="/anomalies" element={<AnomaliesPage />} />
                  <Route path="/solar" element={<SolarPage />} />
                  <Route path="/battery" element={<BatteryPage />} />
                  <Route path="/ev" element={<EvChargingPage />} />
                  <Route path="/digital-twin" element={<DigitalTwinPage />} />
                  <Route path="/microgrid" element={<MicrogridPage />} />
                  <Route path="/energy-trading" element={<EnergyTradingPage />} />
                  <Route path="/load-balancing" element={<LoadBalancingPage />} />
                  <Route path="/weather" element={<WeatherPage />} />
                  <Route path="/nexus-ai" element={<NexusAiPage />} />
                  <Route path="/optimization" element={<OptimizationPage />} />
                  <Route path="/carbon" element={<CarbonPage />} />
                  <Route path="/goals" element={<GoalsPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                  <Route path="/notifications" element={<NotificationsPage />} />
                  <Route path="/properties" element={<PropertiesPage />} />
                  <Route path="/admin" element={<AdminPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                  <Route path="/subscription" element={<SubscriptionPage />} />
                  <Route path="/settings" element={<SettingsPage />} />
                  <Route path="/what-if" element={<WhatIfSimulatorPage />} />
                  <Route path="/solar-roi" element={<SolarRoiCalculatorPage />} />
                  <Route path="/outage-simulator" element={<OutageSimulatorPage />} />
                  <Route path="/event-replay" element={<EventReplayPage />} />
                  <Route path="/bill-analyzer" element={<BillAnalyzerPage />} />
                  <Route path="/badges" element={<BadgesPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/welcome" replace />} />
              </Routes>
              </Suspense>
              </RouteErrorBoundary>
            </EcoSyncProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </MotionConfig>
  );
};

export default App;
