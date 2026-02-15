import { useState, useEffect, useMemo } from "react";
import { CompanyCard } from "@/components/tracking/company-card";
import { AddCompanyForm } from "@/components/tracking/add-company-form";
import { AlertFeed } from "@/components/tracking/alert-feed";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Building2, Bell, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import {
  fetchTrackedCompanies,
  addTrackedCompany,
  removeTrackedCompany,
} from "@/lib/api";
import { toast } from "sonner";
import type { TrackedCompany, CompanyAlert } from "@/types";

export default function TrackingPage() {
  const { session } = useAuth();
  const isDemo = !session;

  const [companies, setCompanies] = useState<TrackedCompany[]>([]);
  const [loading, setLoading] = useState(!isDemo);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (isDemo) return;
    fetchTrackedCompanies()
      .then(setCompanies)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isDemo]);

  const allAlerts = useMemo(() => {
    const alerts: (CompanyAlert & { company_name: string })[] = [];
    for (const company of companies) {
      for (const alert of company.company_alerts ?? []) {
        alerts.push({ ...alert, company_name: company.company_name });
      }
    }
    return alerts.sort(
      (a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }, [companies]);

  const handleAdd = async (name: string, url?: string) => {
    if (isDemo) {
      toast.info("Tracking is disabled in demo mode");
      return;
    }
    setAdding(true);
    try {
      const company = await addTrackedCompany(name, url);
      setCompanies((prev) => [company, ...prev]);
      toast.success(`Now tracking ${name}`);
    } catch {
      toast.error("Failed to track company");
    }
    setAdding(false);
  };

  const handleRemove = async (id: string) => {
    if (isDemo) return;
    try {
      await removeTrackedCompany(id);
      setCompanies((prev) => prev.filter((c) => c.id !== id));
      toast.success("Company removed");
    } catch {
      toast.error("Failed to remove company");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 size={24} className="animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">
          Brand Tracking
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track companies and get alerted when they post new jobs
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Main content */}
        <div className="lg:col-span-2">
          <Tabs defaultValue="companies">
            <TabsList className="mb-4 border border-white/20 bg-white/40 backdrop-blur-sm">
              <TabsTrigger
                value="companies"
                className="gap-1.5 data-[state=active]:bg-white/70"
              >
                <Building2 size={14} />
                Companies ({companies.length})
              </TabsTrigger>
              <TabsTrigger
                value="alerts"
                className="gap-1.5 data-[state=active]:bg-white/70"
              >
                <Bell size={14} />
                Alerts ({allAlerts.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="companies">
              {companies.length === 0 ? (
                <div className="flex flex-col items-center py-16 text-center">
                  <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-foreground/5">
                    <Building2 size={24} className="text-muted-foreground" />
                  </div>
                  <h3 className="mb-2 text-base font-medium">
                    No companies tracked yet
                  </h3>
                  <p className="max-w-sm text-sm text-muted-foreground">
                    Add companies you're interested in and we'll monitor their
                    career pages for new job postings.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {companies.map((company) => (
                    <CompanyCard
                      key={company.id}
                      company={company}
                      onRemove={handleRemove}
                    />
                  ))}
                </div>
              )}
            </TabsContent>

            <TabsContent value="alerts">
              <AlertFeed alerts={allAlerts} />
            </TabsContent>
          </Tabs>
        </div>

        {/* Sidebar */}
        <div>
          <div className="sticky top-8">
            <AddCompanyForm onAdd={handleAdd} isAdding={adding} />
          </div>
        </div>
      </div>
    </div>
  );
}
