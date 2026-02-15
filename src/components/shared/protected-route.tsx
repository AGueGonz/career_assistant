import { Navigate } from "react-router-dom";
import { useAuth } from "@/hooks/use-auth";
import { useProfile } from "@/hooks/use-profile";

export function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { session, loading } = useAuth();
  const { profile, isLoading: profileLoading, isDemo } = useProfile();

  if (loading || (session && profileLoading)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary border-t-transparent" />
      </div>
    );
  }

  // Allow demo mode through
  if (!session && !isDemo) {
    return <Navigate to="/login" replace />;
  }

  // Redirect to onboarding if profile exists but onboarding not completed
  if (session && profile && !profile.onboarding_completed) {
    return <Navigate to="/onboarding" replace />;
  }

  return <>{children}</>;
}
