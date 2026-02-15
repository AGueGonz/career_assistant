import { useState, useMemo } from "react";
import { mockJobs } from "@/data/mock-jobs";
import { JobCard } from "@/components/dashboard/job-card";
import { JobDetailDrawer } from "@/components/dashboard/job-detail-drawer";
import { SearchFilters } from "@/components/dashboard/search-filters";
import { JobSkeleton } from "@/components/dashboard/job-skeleton";
import { EmptyState } from "@/components/dashboard/empty-state";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { TrendingUp, Heart } from "lucide-react";
import { useJobs, useSearchJobs } from "@/hooks/use-jobs";
import { useProfile } from "@/hooks/use-profile";
import type { Job } from "@/types";

type SortMode = "career" | "personal";

export default function DashboardPage() {
  const [sortMode, setSortMode] = useState<SortMode>("career");
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const { profile, isDemo } = useProfile();
  const { jobs: liveJobs, isLoading, isDemo: jobsDemo } = useJobs(sortMode);
  const searchMutation = useSearchJobs();

  const displayJobs = useMemo(() => {
    if (isDemo || jobsDemo) {
      const jobs = [...mockJobs];
      if (sortMode === "career") {
        jobs.sort((a, b) => b.careerScore - a.careerScore);
      } else {
        jobs.sort((a, b) => b.personalScore - a.personalScore);
      }
      return jobs;
    }
    return liveJobs;
  }, [isDemo, jobsDemo, liveJobs, sortMode]);

  const handleSelectJob = (job: Job) => {
    setSelectedJob(job);
    setDrawerOpen(true);
  };

  const handleSearch = (params: {
    query?: string;
    location?: string;
    remote_only?: boolean;
  }) => {
    if (isDemo) return;
    searchMutation.mutate(params);
  };

  const showLoading = isLoading || searchMutation.isPending;
  const jobCount = displayJobs.length;

  return (
    <div>
      {/* Page header */}
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">
          Your Top Matches
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {jobCount > 0
            ? `${jobCount} jobs ranked by AI analysis of your profile and preferences`
            : "Search for jobs to get AI-powered matches"}
        </p>
      </div>

      {/* Search filters */}
      {!isDemo && (
        <SearchFilters
          onSearch={handleSearch}
          isSearching={searchMutation.isPending}
        />
      )}

      {/* Sort tabs */}
      <Tabs
        value={sortMode}
        onValueChange={(v) => setSortMode(v as SortMode)}
        className="mb-6"
      >
        <TabsList className="border border-white/20 bg-white/40 backdrop-blur-sm">
          <TabsTrigger
            value="career"
            className="gap-1.5 data-[state=active]:bg-white/70 data-[state=active]:shadow-sm"
          >
            <TrendingUp size={14} />
            Career Match
          </TabsTrigger>
          <TabsTrigger
            value="personal"
            className="gap-1.5 data-[state=active]:bg-white/70 data-[state=active]:shadow-sm"
          >
            <Heart size={14} />
            Personal Match
          </TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Loading */}
      {showLoading && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <JobSkeleton key={i} />
          ))}
        </div>
      )}

      {/* Empty state */}
      {!showLoading && displayJobs.length === 0 && (
        <EmptyState
          hasProfile={!!profile?.onboarding_completed}
          onSearch={() => handleSearch({})}
        />
      )}

      {/* Job grid */}
      {!showLoading && displayJobs.length > 0 && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {displayJobs.map((job, index) => (
            <div
              key={job.id}
              className="animate-in fade-in slide-in-from-bottom-2"
              style={{
                animationDelay: `${index * 40}ms`,
                animationFillMode: "both",
              }}
            >
              <JobCard job={job} onSelect={handleSelectJob} />
            </div>
          ))}
        </div>
      )}

      {/* Job detail drawer */}
      <JobDetailDrawer
        job={selectedJob}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
      />
    </div>
  );
}
