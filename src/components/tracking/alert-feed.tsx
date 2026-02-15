import { Badge } from "@/components/ui/badge";
import { ExternalLink, Bell } from "lucide-react";
import type { CompanyAlert } from "@/types";

interface AlertFeedProps {
  alerts: (CompanyAlert & { company_name: string })[];
}

export function AlertFeed({ alerts }: AlertFeedProps) {
  if (alerts.length === 0) {
    return (
      <div className="flex flex-col items-center py-12 text-center">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-foreground/5">
          <Bell size={20} className="text-muted-foreground" />
        </div>
        <p className="text-sm text-muted-foreground">
          No alerts yet. Start tracking companies to see new job postings here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {alerts.map((alert) => (
        <div
          key={alert.id}
          className="flex items-center justify-between rounded-xl border border-white/20 bg-white/30 px-4 py-3"
        >
          <div>
            <p className="text-sm font-medium">{alert.job_title}</p>
            <p className="text-xs text-muted-foreground">
              {alert.company_name} &middot;{" "}
              {new Date(alert.created_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {alert.match_score && (
              <Badge
                variant="secondary"
                className={`border-0 text-xs ${
                  alert.match_score >= 80
                    ? "bg-emerald-500/15 text-emerald-700"
                    : "bg-foreground/5"
                }`}
              >
                {alert.match_score}% match
              </Badge>
            )}
            {alert.job_url && (
              <a
                href={alert.job_url}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-lg p-1.5 text-muted-foreground hover:bg-foreground/5 hover:text-foreground"
              >
                <ExternalLink size={14} />
              </a>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
