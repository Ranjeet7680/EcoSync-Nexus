import React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig, motion } from "framer-motion";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation } from "react-router-dom";
import { LayoutShell } from "./components/LayoutShell";
import { AuthProvider } from "./context/AuthContext";
import { EcoSyncProvider } from "./context/EcoSyncContext";
import { OverviewPage } from "./pages/OverviewPage";
import { AnalyticsPage, ForecastPage, MonitoringPage } from "./pages/MonitoringAnalyticsPages";
import { BillsPage, TariffsPage } from "./pages/BillingTariffsPages";
import { DeviceAddPage, DeviceDetailPage, DevicesPage, RoomsPage } from "./pages/DevicesRoomsPages";
import { AnomaliesPage, AutomationPage } from "./pages/AutomationAnomaliesPages";
import { BatteryPage, DigitalTwinPage, EvChargingPage, SolarPage } from "./pages/RenewablesStorageEvPages";
import { EnergyTradingPage, LoadBalancingPage, MicrogridPage, WeatherPage } from "./pages/MicrogridTradingLoadWeatherPages";
import { CarbonPage, GoalsPage, NexusAiPage, OptimizationPage, ReportsPage } from "./pages/AiCarbonGoalsReportsPages";
import {
  AdminPage,
  NotificationsPage,
  ProfilePage,
  PropertiesPage,
  SettingsPage,
  SubscriptionPage,
} from "./pages/OperationsAdminProfileSettingsPages";
import { WelcomeLandingPage } from "./pages/WelcomeLandingPage";
import {
  ForgotPasswordPage,
  LoadingPage,
  LoginPage,
  LoginSuccessPage,
  LogoutPage,
  RegisterPage,
  ResetPasswordPage,
  SplashPage,
  VerifyEmailPage,
} from "./pages/AuthPages";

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
      <motion.div
        key={location.pathname}
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.22, ease: "easeOut" }}
        className="flex flex-col gap-gutter-md lg:gap-gutter-lg"
      >
        <Outlet />
      </motion.div>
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
                </Route>

                <Route path="*" element={<Navigate to="/welcome" replace />} />
              </Routes>
            </EcoSyncProvider>
          </AuthProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </MotionConfig>
  );
};

export default App;
