import { useState } from "react";
import { CvUpload } from "@/components/profile/cv-upload";
import { PreferencesChat } from "@/components/profile/preferences-chat";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useProfile } from "@/hooks/use-profile";
import { parseCv } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/use-auth";
import { X, Sparkles, Loader2 } from "lucide-react";
import { toast } from "sonner";

export default function ProfilePage() {
  const { profile, updateProfileData, isDemo } = useProfile();
  const { user } = useAuth();
  const [saving, setSaving] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [newSkill, setNewSkill] = useState("");

  const [formData, setFormData] = useState({
    full_name: profile?.full_name ?? "",
    title: profile?.title ?? "",
    desired_salary_min: profile?.desired_salary_min ?? null,
    desired_salary_max: profile?.desired_salary_max ?? null,
  });

  const [skills, setSkills] = useState<string[]>(
    profile?.preferred_stack ?? []
  );

  const handleSave = async () => {
    if (isDemo) {
      toast.info("Saving is disabled in demo mode");
      return;
    }
    setSaving(true);
    try {
      await updateProfileData({
        ...formData,
        preferred_stack: skills,
      });
      toast.success("Profile saved");
    } catch {
      toast.error("Failed to save profile");
    }
    setSaving(false);
  };

  const addSkill = () => {
    if (newSkill.trim() && !skills.includes(newSkill.trim())) {
      setSkills((prev) => [...prev, newSkill.trim()]);
      setNewSkill("");
    }
  };

  const removeSkill = (skill: string) => {
    setSkills((prev) => prev.filter((s) => s !== skill));
  };

  const handleCvUpload = async (file: File) => {
    if (isDemo || !user) return;
    setParsing(true);

    const path = `${user.id}/${file.name}`;
    const { error } = await supabase.storage
      .from("cvs")
      .upload(path, file, { upsert: true });

    if (!error) {
      try {
        const { parsed } = await parseCv(path);
        if (parsed.full_name) setFormData((prev) => ({ ...prev, full_name: parsed.full_name as string }));
        if (parsed.title) setFormData((prev) => ({ ...prev, title: parsed.title as string }));
        if (parsed.technologies) setSkills(parsed.technologies as string[]);
        toast.success("CV parsed successfully");
      } catch {
        toast.error("Failed to parse CV");
      }
    }
    setParsing(false);
  };

  const salaryDisplay = formData.desired_salary_min && formData.desired_salary_max
    ? `$${(formData.desired_salary_min / 1000).toFixed(0)}k - $${(formData.desired_salary_max / 1000).toFixed(0)}k`
    : "";

  return (
    <div>
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your career profile and preferences
        </p>
        {profile && (
          <div className="mt-2 flex items-center gap-2">
            <div className="h-1.5 flex-1 rounded-full bg-foreground/10">
              <div
                className="h-full rounded-full bg-foreground transition-all"
                style={{ width: `${profile.profile_completeness}%` }}
              />
            </div>
            <span className="text-xs text-muted-foreground">
              {profile.profile_completeness}% complete
            </span>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {/* Personal info card */}
          <div
            className="rounded-2xl border border-white/25 p-6"
            style={{
              background: "var(--glass-bg)",
              backdropFilter: "blur(var(--glass-blur))",
              boxShadow: "var(--glass-shadow)",
            }}
          >
            <h3 className="mb-4 text-sm font-medium">Personal Information</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Full Name
                </label>
                <Input
                  value={formData.full_name ?? ""}
                  onChange={(e) => setFormData((prev) => ({ ...prev, full_name: e.target.value }))}
                  className="bg-white/40"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Email
                </label>
                <Input
                  value={profile?.email ?? user?.email ?? ""}
                  disabled
                  className="bg-white/40"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Current Title
                </label>
                <Input
                  value={formData.title ?? ""}
                  onChange={(e) => setFormData((prev) => ({ ...prev, title: e.target.value }))}
                  className="bg-white/40"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-medium text-muted-foreground">
                  Desired Salary
                </label>
                <Input
                  value={salaryDisplay}
                  disabled
                  placeholder="Set via onboarding"
                  className="bg-white/40"
                />
              </div>
            </div>
            <Button
              className="mt-4 gap-1"
              size="sm"
              onClick={handleSave}
              disabled={saving}
            >
              {saving && <Loader2 size={14} className="animate-spin" />}
              Save Changes
            </Button>
          </div>

          {/* Skills */}
          <div
            className="rounded-2xl border border-white/25 p-6"
            style={{
              background: "var(--glass-bg)",
              backdropFilter: "blur(var(--glass-blur))",
              boxShadow: "var(--glass-shadow)",
            }}
          >
            <h3 className="mb-4 text-sm font-medium">Tech Stack</h3>
            <div className="flex flex-wrap gap-2">
              {skills.map((skill) => (
                <Badge
                  key={skill}
                  variant="secondary"
                  className="gap-1 border-0 bg-foreground/5 px-3 py-1 text-xs"
                >
                  {skill}
                  <button
                    onClick={() => removeSkill(skill)}
                    className="ml-0.5 hover:text-destructive"
                  >
                    <X size={10} />
                  </button>
                </Badge>
              ))}
              <div className="flex gap-1">
                <Input
                  value={newSkill}
                  onChange={(e) => setNewSkill(e.target.value)}
                  placeholder="Add skill..."
                  className="h-7 w-28 bg-white/40 text-xs"
                  onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addSkill())}
                />
                <Button size="sm" variant="ghost" onClick={addSkill} className="h-7 px-2 text-xs">
                  +
                </Button>
              </div>
            </div>
          </div>

          {/* CV Upload */}
          <CvUpload onFileSelect={handleCvUpload} />
          {parsing && (
            <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/40 p-3">
              <Sparkles size={16} className="animate-pulse text-amber-500" />
              <span className="text-sm text-muted-foreground">
                AI is parsing your resume...
              </span>
            </div>
          )}
        </div>

        {/* Sidebar chat */}
        <div className="lg:col-span-1">
          <div className="sticky top-8 h-[600px]">
            <PreferencesChat />
          </div>
        </div>
      </div>
    </div>
  );
}
