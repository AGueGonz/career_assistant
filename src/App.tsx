import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/use-auth";
import { ProfileProvider } from "@/hooks/use-profile";
import { ProtectedRoute } from "@/components/shared/protected-route";
import { ErrorBoundary } from "@/components/shared/error-boundary";
import { AppLayout } from "@/components/layout/app-layout";
import { Toaster } from "sonner";
import LoginPage from "@/pages/login";
import DashboardPage from "@/pages/dashboard";
import ProfilePage from "@/pages/profile";
import SettingsPage from "@/pages/settings";
import OnboardingPage from "@/pages/onboarding";
import TrackingPage from "@/pages/tracking";

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ProfileProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/onboarding" element={<OnboardingPage />} />
              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="profile" element={<ProfilePage />} />
                <Route path="settings" element={<SettingsPage />} />
                <Route path="tracking" element={<TrackingPage />} />
              </Route>
            </Routes>
          </BrowserRouter>
          <Toaster position="bottom-right" richColors />
        </ProfileProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
