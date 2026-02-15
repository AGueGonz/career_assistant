import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Bell, Mail, Shield, Globe, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { fetchNotificationPrefs, updateNotificationPrefs } from "@/lib/api";
import { toast } from "sonner";
import type { NotificationPreferences } from "@/types";

const FREQUENCY_OPTIONS = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Every 2 weeks" },
  { value: "monthly", label: "Monthly" },
] as const;

export default function SettingsPage() {
  const { session } = useAuth();
  const isDemo = !session;

  const [loading, setLoading] = useState(!isDemo);
  const [saving, setSaving] = useState(false);

  // Local state for form
  const [emailEnabled, setEmailEnabled] = useState(true);
  const [emailFrequency, setEmailFrequency] = useState<string>("weekly");
  const [minMatchScore, setMinMatchScore] = useState(70);
  const [brandAlertsEmail, setBrandAlertsEmail] = useState(true);

  useEffect(() => {
    if (isDemo) return;
    fetchNotificationPrefs()
      .then((data) => {
        setEmailEnabled(data.email_enabled);
        setEmailFrequency(data.email_frequency);
        setMinMatchScore(data.min_match_score);
        setBrandAlertsEmail(data.brand_alerts_email);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [isDemo]);

  const handleSave = async () => {
    if (isDemo) {
      toast.info("Saving is disabled in demo mode");
      return;
    }
    setSaving(true);
    try {
      await updateNotificationPrefs({
        email_enabled: emailEnabled,
        email_frequency: emailFrequency as NotificationPreferences["email_frequency"],
        min_match_score: minMatchScore,
        brand_alerts_email: brandAlertsEmail,
      });
      toast.success("Settings saved");
    } catch {
      toast.error("Failed to save settings");
    }
    setSaving(false);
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
        <h1 className="text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Configure notifications and preferences
        </p>
      </div>

      <div className="max-w-2xl space-y-6">
        {/* Email Digest */}
        <div
          className="rounded-2xl border border-white/25 p-6"
          style={{
            background: "var(--glass-bg)",
            backdropFilter: "blur(var(--glass-blur))",
            boxShadow: "var(--glass-shadow)",
          }}
        >
          <div className="mb-4 flex items-center gap-2">
            <Mail size={16} />
            <h3 className="text-sm font-medium">Email Digest</h3>
          </div>

          <div className="space-y-4">
            <ToggleRow
              label="Enable email digest"
              description="Receive periodic summaries of your top job matches"
              checked={emailEnabled}
              onChange={setEmailEnabled}
            />

            {emailEnabled && (
              <>
                <div>
                  <label className="mb-2 block text-xs font-medium text-muted-foreground">
                    Frequency
                  </label>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                    {FREQUENCY_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => setEmailFrequency(opt.value)}
                        className={`rounded-lg border px-3 py-2 text-xs font-medium transition-all ${
                          emailFrequency === opt.value
                            ? "border-foreground bg-foreground/5"
                            : "border-white/20 bg-white/30 hover:border-white/40"
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-muted-foreground">
                    Minimum match score: {minMatchScore}%
                  </label>
                  <input
                    type="range"
                    min={50}
                    max={95}
                    step={5}
                    value={minMatchScore}
                    onChange={(e) => setMinMatchScore(Number(e.target.value))}
                    className="w-full accent-foreground"
                  />
                  <div className="flex justify-between text-[10px] text-muted-foreground">
                    <span>50%</span>
                    <span>95%</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Brand Alerts */}
        <div
          className="rounded-2xl border border-white/25 p-6"
          style={{
            background: "var(--glass-bg)",
            backdropFilter: "blur(var(--glass-blur))",
            boxShadow: "var(--glass-shadow)",
          }}
        >
          <div className="mb-4 flex items-center gap-2">
            <Bell size={16} />
            <h3 className="text-sm font-medium">Brand Alerts</h3>
          </div>

          <ToggleRow
            label="Email alerts for tracked companies"
            description="Get notified when companies you track post new jobs"
            checked={brandAlertsEmail}
            onChange={setBrandAlertsEmail}
          />
        </div>

        {/* Processing info */}
        <div
          className="rounded-2xl border border-white/25 p-6"
          style={{
            background: "var(--glass-bg)",
            backdropFilter: "blur(var(--glass-blur))",
            boxShadow: "var(--glass-shadow)",
          }}
        >
          <div className="mb-4 flex items-center gap-2">
            <Globe size={16} />
            <h3 className="text-sm font-medium">Processing</h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            All AI matching and notifications are processed via Vercel Serverless
            Functions. Job data is sourced from JSearch (aggregating LinkedIn,
            Indeed, Glassdoor, and more).
          </p>
          <div className="mt-3 flex items-center gap-2 rounded-lg border border-white/15 bg-white/30 px-3 py-2">
            <Shield size={14} className="text-emerald-600" />
            <span className="text-xs text-muted-foreground">
              Your data stays within Supabase's secure infrastructure
            </span>
          </div>
        </div>

        {/* Save */}
        <Button onClick={handleSave} disabled={saving} className="gap-1">
          {saving && <Loader2 size={14} className="animate-spin" />}
          Save Settings
        </Button>
      </div>
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div>
        <p className="text-sm">{label}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </div>
      <button
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
          checked ? "bg-foreground" : "bg-foreground/15"
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
            checked ? "translate-x-5" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
}
