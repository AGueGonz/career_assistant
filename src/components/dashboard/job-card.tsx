import type { Job } from "@/types";
import { MatchRing } from "./match-ring";
import { Badge } from "@/components/ui/badge";
import { MapPin, Check, X, Bookmark } from "lucide-react";

interface JobCardProps {
  job: Job;
  onSelect: (job: Job) => void;
}

export function JobCard({ job, onSelect }: JobCardProps) {
  return (
    <button
      onClick={() => onSelect(job)}
      className="group relative w-full cursor-pointer rounded-2xl border border-white/25 p-5 text-left transition-all duration-300 hover:border-white/40 hover:shadow-lg hover:-translate-y-0.5"
      style={{
        background: "var(--glass-bg)",
        backdropFilter: "blur(var(--glass-blur))",
        boxShadow: "var(--glass-shadow)",
      }}
    >
      {/* Bookmark indicator */}
      {job.is_bookmarked && (
        <div className="absolute right-3 top-3">
          <Bookmark size={14} className="fill-foreground text-foreground" />
        </div>
      )}

      {/* Header */}
      <div className="mb-3 flex items-start justify-between">
        <div className="flex-1 pr-3">
          <h3 className="text-sm font-semibold leading-snug text-foreground group-hover:text-primary transition-colors">
            {job.title}
          </h3>
          <p className="mt-0.5 text-sm text-muted-foreground">{job.company}</p>
        </div>
        <MatchRing percent={job.matchPercent} />
      </div>

      {/* Meta */}
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <span className="flex items-center gap-1 text-xs text-muted-foreground">
          <MapPin size={12} />
          {job.location}
        </span>
        <Badge
          variant="secondary"
          className="border-0 bg-foreground/5 text-[11px] font-medium"
        >
          {job.salary}
        </Badge>
        <Badge
          variant="secondary"
          className="border-0 bg-foreground/5 text-[11px] font-medium"
        >
          {job.type}
        </Badge>
      </div>

      {/* Requirements checklist */}
      <div className="space-y-1.5">
        {job.requirements.slice(0, 5).map((req) => (
          <div key={req.label} className="flex items-center gap-2">
            {req.met ? (
              <div className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500/15">
                <Check size={10} className="text-emerald-600" />
              </div>
            ) : (
              <div className="flex h-4 w-4 items-center justify-center rounded-full bg-red-500/10">
                <X size={10} className="text-red-400" />
              </div>
            )}
            <span
              className={`text-xs ${req.met ? "text-foreground/80" : "text-muted-foreground"}`}
            >
              {req.label}
            </span>
          </div>
        ))}
      </div>

      {/* Posted date */}
      <p className="mt-3 text-[11px] text-muted-foreground/70">
        Posted {job.postedDate}
      </p>
    </button>
  );
}
