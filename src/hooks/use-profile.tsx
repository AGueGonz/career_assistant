import {
  createContext,
  useContext,
  type ReactNode,
} from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { fetchProfile, updateProfile } from "@/lib/api";
import { useAuth } from "./use-auth";
import type { UserProfile } from "@/types";

interface ProfileContextType {
  profile: UserProfile | null;
  isLoading: boolean;
  error: Error | null;
  updateProfileData: (updates: Partial<UserProfile>) => Promise<void>;
  refetch: () => void;
  isDemo: boolean;
}

const ProfileContext = createContext<ProfileContextType | undefined>(undefined);

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const qc = useQueryClient();
  const isDemo = !session;

  const {
    data: profile,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["profile"],
    queryFn: fetchProfile,
    enabled: !!session,
  });

  const mutation = useMutation({
    mutationFn: (updates: Partial<UserProfile>) => updateProfile(updates),
    onSuccess: (data) => {
      qc.setQueryData(["profile"], data);
    },
  });

  const updateProfileData = async (updates: Partial<UserProfile>) => {
    await mutation.mutateAsync(updates);
  };

  return (
    <ProfileContext.Provider
      value={{
        profile: profile ?? null,
        isLoading,
        error: error as Error | null,
        updateProfileData,
        refetch,
        isDemo,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useProfile() {
  const context = useContext(ProfileContext);
  if (!context) {
    throw new Error("useProfile must be used within a ProfileProvider");
  }
  return context;
}
