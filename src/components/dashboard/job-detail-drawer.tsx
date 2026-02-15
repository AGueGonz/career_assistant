import { Drawer } from "vaul";
import type { Job } from "@/types";
import { MatchRing } from "./match-ring";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  MapPin,
  DollarSign,
  Clock,
  Check,
  X,
  ExternalLink,
  Bookmark,
  BookmarkCheck,
  XCircle,
} from "lucide-react";
import { useToggleBookmark, useDismissJob } from "@/hooks/use-jobs";
import { useAuth } from "@/hooks/use-auth";
import { toast } from "sonner";

interface JobDetailDrawerProps {
  job: Job | null;
  open: boolean;
  onClose: () => void;
}

export function JobDetailDrawer({ job, open, onClose }: JobDetailDrawerProps) {
  const { session } = useAuth();
  const isDemo = !session;
  const bookmarkMutation = useToggleBookmark();
  const dismissMutation = useDismissJob();

  if (!job) return null;

  const handleBookmark = () => {
    if (isDemo) {
      toast.info("Bookmarking is disabled in demo mode");
      return;
    }
    bookmarkMutation.mutate({
      jobId: job.id,
      bookmarked: !job.is_bookmarked,
    });
    toast.success(job.is_bookmarked ? "Bookmark removed" : "Job bookmarked");
  };

  const handleDismiss = () => {
    if (isDemo) return;
    dismissMutation.mutate(job.id);
    toast.success("Job dismissed");
    onClose();
  };

  const handleApply = () => {
    if (job.apply_url) {
      window.open(job.apply_url, "_blank", "noopener,noreferrer");
    }
  };

  return (
    <Drawer.Root
      open={open}
      onOpenChange={(o) => !o && onClose()}
      direction="right"
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm" />
        <Drawer.Content
          className="fixed right-0 top-0 z-50 flex h-full w-full max-w-lg flex-col overflow-hidden border-l border-white/20 outline-none"
          style={{
            background:
              "linear-gradient(135deg, rgba(255,255,255,0.85), rgba(255,255,255,0.75))",
            backdropFilter: "blur(24px)",
          }}
        >
          <Drawer.Title className="sr-only">
            {job.title} at {job.company}
          </Drawer.Title>

          <div className="flex justify-center py-3">
            <div className="h-1 w-10 rounded-full bg-foreground/10" />
          </div>

          <div className="flex-1 overflow-y-auto px-6 pb-8">
            {/* Header */}
            <div className="mb-6 flex items-start gap-4">
              <div className="flex-1">
                <h2 className="text-xl font-semibold tracking-tight">
                  {job.title}
                </h2>
                <p className="mt-0.5 text-base text-muted-foreground">
                  {job.company}
                </p>
              </div>
              <MatchRing percent={job.matchPercent} size={64} />
            </div>

            {/* Meta badges */}
            <div className="mb-6 flex flex-wrap gap-2">
              <Badge
                variant="secondary"
                className="gap-1 border-0 bg-foreground/5"
              >
                <MapPin size={12} />
                {job.location}
              </Badge>
              <Badge
                variant="secondary"
                className="gap-1 border-0 bg-foreground/5"
              >
                <DollarSign size={12} />
                {job.salary}
              </Badge>
              <Badge
                variant="secondary"
                className="gap-1 border-0 bg-foreground/5"
              >
                <Clock size={12} />
                {job.type}
              </Badge>
            </div>

            {/* Score comparison */}
            <div className="mb-6 grid grid-cols-2 gap-3">
              <div
                className="rounded-xl border border-white/20 p-4"
                style={{
                  background: "rgba(255,255,255,0.4)",
                  backdropFilter: "blur(8px)",
                }}
              >
                <p className="text-xs text-muted-foreground">Career Score</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {job.careerScore}
                </p>
                {job.career_explanation ? (
                  <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                    {job.career_explanation}
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Industry prestige & growth
                  </p>
                )}
              </div>
              <div
                className="rounded-xl border border-white/20 p-4"
                style={{
                  background: "rgba(255,255,255,0.4)",
                  backdropFilter: "blur(8px)",
                }}
              >
                <p className="text-xs text-muted-foreground">Personal Score</p>
                <p className="mt-1 text-2xl font-semibold tabular-nums">
                  {job.personalScore}
                </p>
                {job.personal_explanation ? (
                  <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
                    {job.personal_explanation}
                  </p>
                ) : (
                  <p className="text-[11px] text-muted-foreground">
                    Stack fit & salary match
                  </p>
                )}
              </div>
            </div>

            {/* Description */}
            <div className="mb-6">
              <h3 className="mb-2 text-sm font-medium">About this role</h3>
              <p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">
                {job.description}
              </p>
            </div>

            {/* Tech Stack */}
            <div className="mb-6">
              <h3 className="mb-2 text-sm font-medium">Tech Stack</h3>
              <div className="flex flex-wrap gap-1.5">
                {job.techStack.map((tech) => (
                  <Badge
                    key={tech}
                    variant="outline"
                    className="border-white/30 bg-white/30 text-xs"
                  >
                    {tech}
                  </Badge>
                ))}
              </div>
            </div>

            {/* Requirements */}
            <div className="mb-6">
              <h3 className="mb-2 text-sm font-medium">Requirements Match</h3>
              <div className="space-y-2">
                {job.requirements.map((req) => (
                  <div
                    key={req.label}
                    className="flex items-center gap-2.5 rounded-lg border border-white/15 bg-white/30 px-3 py-2"
                  >
                    {req.met ? (
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500/15">
                        <Check size={12} className="text-emerald-600" />
                      </div>
                    ) : (
                      <div className="flex h-5 w-5 items-center justify-center rounded-full bg-red-500/10">
                        <X size={12} className="text-red-400" />
                      </div>
                    )}
                    <span className="text-sm">{req.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Benefits */}
            {job.benefits.length > 0 && (
              <div className="mb-6">
                <h3 className="mb-2 text-sm font-medium">Benefits</h3>
                <div className="flex flex-wrap gap-1.5">
                  {job.benefits.map((benefit) => (
                    <Badge
                      key={benefit}
                      variant="secondary"
                      className="border-0 bg-primary/5 text-xs"
                    >
                      {benefit}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sticky actions */}
          <div
            className="border-t border-white/20 px-6 py-4"
            style={{
              background: "rgba(255,255,255,0.6)",
              backdropFilter: "blur(16px)",
            }}
          >
            <div className="flex gap-3">
              <Button className="flex-1 gap-2" onClick={handleApply}>
                <ExternalLink size={14} />
                Apply Now
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="border-white/30 bg-white/40"
                onClick={handleBookmark}
              >
                {job.is_bookmarked ? (
                  <BookmarkCheck size={16} className="text-foreground" />
                ) : (
                  <Bookmark size={16} />
                )}
              </Button>
              {!isDemo && (
                <Button
                  variant="outline"
                  size="icon"
                  className="border-white/30 bg-white/40"
                  onClick={handleDismiss}
                  title="Dismiss"
                >
                  <XCircle size={16} />
                </Button>
              )}
            </div>
          </div>
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
