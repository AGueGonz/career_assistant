import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, ExternalLink, Trash2, Clock } from "lucide-react";
import type { TrackedCompany } from "@/types";

interface CompanyCardProps {
  company: TrackedCompany;
  onRemove: (id: string) => void;
}

export function CompanyCard({ company, onRemove }: CompanyCardProps) {
  const alertCount = company.company_alerts?.filter((a) => !a.notified).length ?? 0;

  return (
    <div
      className="rounded-2xl border border-white/25 p-5"
      style={{
        background: "var(--glass-bg)",
        backdropFilter: "blur(var(--glass-blur))",
        boxShadow: "var(--glass-shadow)",
      }}
    >
      <div className="mb-3 flex items-start justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground/5">
            <Building2 size={18} className="text-muted-foreground" />
          </div>
          <div>
            <h3 className="text-sm font-semibold">{company.company_name}</h3>
            {company.careers_page_url && (
              <a
                href={company.careers_page_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground"
              >
                <ExternalLink size={10} />
                Careers page
              </a>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {alertCount > 0 && (
            <Badge className="bg-emerald-500/15 text-emerald-700 border-0">
              {alertCount} new
            </Badge>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 text-muted-foreground hover:text-destructive"
            onClick={() => onRemove(company.id)}
          >
            <Trash2 size={14} />
          </Button>
        </div>
      </div>

      {company.last_checked_at && (
        <div className="flex items-center gap-1 text-[11px] text-muted-foreground">
          <Clock size={10} />
          Last checked: {new Date(company.last_checked_at).toLocaleDateString()}
        </div>
      )}

      {/* Recent alerts */}
      {company.company_alerts && company.company_alerts.length > 0 && (
        <div className="mt-3 space-y-1.5">
          {company.company_alerts.slice(0, 3).map((alert) => (
            <div
              key={alert.id}
              className="flex items-center justify-between rounded-lg border border-white/15 bg-white/30 px-3 py-2"
            >
              <div>
                <p className="text-xs font-medium">{alert.job_title}</p>
                <p className="text-[10px] text-muted-foreground">
                  {new Date(alert.created_at).toLocaleDateString()}
                </p>
              </div>
              {alert.match_score && (
                <Badge
                  variant="secondary"
                  className={`border-0 text-[10px] ${
                    alert.match_score >= 80
                      ? "bg-emerald-500/15 text-emerald-700"
                      : "bg-foreground/5"
                  }`}
                >
                  {alert.match_score}%
                </Badge>
              )}
              {alert.job_url && (
                <a
                  href={alert.job_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="ml-2 text-muted-foreground hover:text-foreground"
                >
                  <ExternalLink size={12} />
                </a>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
