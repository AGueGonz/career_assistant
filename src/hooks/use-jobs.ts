import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  searchJobs,
  fetchMatchedJobs,
  toggleBookmark,
  dismissJob,
} from "@/lib/api";
import { useAuth } from "./use-auth";

interface SearchParams {
  query?: string;
  location?: string;
  remote_only?: boolean;
}

export function useJobs(sortBy: "career" | "personal" = "career") {
  const { session } = useAuth();
  const isDemo = !session;

  const {
    data: jobs,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["matched-jobs"],
    queryFn: fetchMatchedJobs,
    enabled: !isDemo,
  });

  const sorted = [...(jobs ?? [])].sort((a, b) =>
    sortBy === "career"
      ? b.careerScore - a.careerScore
      : b.personalScore - a.personalScore
  );

  return { jobs: sorted, isLoading, error, refetch, isDemo };
}

export function useSearchJobs() {
  const qc = useQueryClient();

  return useMutation({
    mutationFn: (params: SearchParams) => searchJobs(params),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["matched-jobs"] });
    },
  });
}

export function useToggleBookmark() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ jobId, bookmarked }: { jobId: string; bookmarked: boolean }) =>
      toggleBookmark(jobId, bookmarked),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["matched-jobs"] });
    },
  });
}

export function useDismissJob() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (jobId: string) => dismissJob(jobId),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["matched-jobs"] });
    },
  });
}
