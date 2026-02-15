import { useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { OnboardingStep } from "@/components/onboarding/onboarding-step";
import { CvUpload } from "@/components/profile/cv-upload";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useProfile } from "@/hooks/use-profile";
import { parseCv } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/hooks/use-auth";
import { Briefcase, Sparkles, X } from "lucide-react";

const POPULAR_STACKS = [
  "JavaScript", "TypeScript", "Python", "React", "Node.js", "Go",
  "Rust", "Java", "C++", "AWS", "GCP", "Docker", "Kubernetes",
  "PostgreSQL", "MongoDB", "GraphQL", "Next.js", "Vue.js",
  "PyTorch", "TensorFlow", "Swift", "Kotlin",
];

const SENIORITY_OPTIONS = [
  { value: "junior", label: "Junior", desc: "0-2 years" },
  { value: "mid", label: "Mid-level", desc: "2-5 years" },
  { value: "senior", label: "Senior", desc: "5-8 years" },
  { value: "staff", label: "Staff", desc: "8-12 years" },
  { value: "principal", label: "Principal", desc: "12+ years" },
] as const;

const REMOTE_OPTIONS = [
  { value: "remote_only", label: "Remote only" },
  { value: "hybrid", label: "Hybrid" },
  { value: "onsite", label: "On-site" },
  { value: "flexible", label: "Flexible / No preference" },
] as const;

const COMPANY_SIZES = ["Startup (1-50)", "Small (50-200)", "Medium (200-1000)", "Large (1000-5000)", "Enterprise (5000+)"];
const INDUSTRIES = ["Tech", "Finance", "Healthcare", "E-commerce", "Gaming", "AI/ML", "Cybersecurity", "Education", "Media", "SaaS"];

export default function OnboardingPage() {
  const navigate = useNavigate();
  const { updateProfileData, isDemo } = useProfile();
  const { user } = useAuth();
  const [step, setStep] = useState(0);
  const [parsing, setParsing] = useState(false);

  const [formData, setFormData] = useState({
    full_name: "",
    title: "",
    experience_years: null as number | null,
    desired_field: "",
    seniority_level: "mid" as "junior" | "mid" | "senior" | "staff" | "principal",
    preferred_stack: [] as string[],
    preferred_locations: [] as string[],
    remote_preference: "flexible" as "remote_only" | "hybrid" | "onsite" | "flexible",
    desired_salary_min: null as number | null,
    desired_salary_max: null as number | null,
    preferred_company_sizes: [] as string[],
    preferred_industries: [] as string[],
  });

  const [locationInput, setLocationInput] = useState("");
  const [customStack, setCustomStack] = useState("");

  const update = useCallback(
    <K extends keyof typeof formData>(key: K, value: (typeof formData)[K]) => {
      setFormData((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const toggleArrayItem = useCallback(
    (key: "preferred_stack" | "preferred_locations" | "preferred_company_sizes" | "preferred_industries", item: string) => {
      setFormData((prev) => {
        const arr = prev[key] as string[];
        return {
          ...prev,
          [key]: arr.includes(item) ? arr.filter((i) => i !== item) : [...arr, item],
        };
      });
    },
    []
  );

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
        setFormData((prev) => ({
          ...prev,
          full_name: (parsed.full_name as string) || prev.full_name,
          title: (parsed.title as string) || prev.title,
          experience_years: (parsed.experience_years as number) || prev.experience_years,
          preferred_stack: (parsed.technologies as string[]) || prev.preferred_stack,
          seniority_level: (parsed.seniority_level as typeof prev.seniority_level) || prev.seniority_level,
          preferred_industries: (parsed.industries as string[]) || prev.preferred_industries,
        }));
      } catch {
        // Continue without parsed data
      }
    }
    setParsing(false);
  };

  const addLocation = () => {
    if (locationInput.trim() && !formData.preferred_locations.includes(locationInput.trim())) {
      update("preferred_locations", [...formData.preferred_locations, locationInput.trim()]);
      setLocationInput("");
    }
  };

  const addCustomStack = () => {
    if (customStack.trim() && !formData.preferred_stack.includes(customStack.trim())) {
      update("preferred_stack", [...formData.preferred_stack, customStack.trim()]);
      setCustomStack("");
    }
  };

  const handleFinish = async () => {
    if (!isDemo) {
      await updateProfileData({
        ...formData,
        onboarding_completed: true,
      });
    }
    navigate("/");
  };

  const totalSteps = 9;

  const saveAndNext = async () => {
    if (!isDemo && step > 0) {
      // Incrementally save
      await updateProfileData(formData).catch(() => {});
    }
    setStep((s) => s + 1);
  };

  const steps = [
    // Step 0: Welcome
    <OnboardingStep
      key={0}
      step={0}
      totalSteps={totalSteps}
      title="Welcome to Career Assistant"
      subtitle="Let's set up your profile to find the best job matches. This takes about 2 minutes."
      onNext={saveAndNext}
      nextLabel="Get Started"
    >
      <div className="flex flex-col items-center gap-6 py-8">
        <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-foreground text-primary-foreground">
          <Briefcase size={36} />
        </div>
        <p className="max-w-sm text-center text-sm text-muted-foreground">
          Upload your CV first for auto-fill, or skip and fill in manually.
        </p>
      </div>
    </OnboardingStep>,

    // Step 1: CV Upload
    <OnboardingStep
      key={1}
      step={1}
      totalSteps={totalSteps}
      title="Upload your CV"
      subtitle="We'll parse your resume to pre-fill your profile. Skip if you prefer to enter manually."
      onNext={saveAndNext}
      onBack={() => setStep((s) => s - 1)}
      nextLabel={parsing ? "Parsing..." : "Continue"}
      nextDisabled={parsing}
    >
      <div className="space-y-4">
        <CvUpload onFileSelect={handleCvUpload} />
        {parsing && (
          <div className="flex items-center gap-2 rounded-xl border border-white/20 bg-white/40 p-3">
            <Sparkles size={16} className="animate-pulse text-amber-500" />
            <span className="text-sm text-muted-foreground">
              AI is parsing your resume...
            </span>
          </div>
        )}
        <button
          onClick={saveAndNext}
          className="text-sm text-muted-foreground underline-offset-4 hover:underline"
        >
          Skip — I'll fill in manually
        </button>
      </div>
    </OnboardingStep>,

    // Step 2: Basic Info
    <OnboardingStep
      key={2}
      step={2}
      totalSteps={totalSteps}
      title="Tell us about yourself"
      subtitle="Basic information to get started"
      onNext={saveAndNext}
      onBack={() => setStep((s) => s - 1)}
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Full Name</label>
          <Input
            value={formData.full_name}
            onChange={(e) => update("full_name", e.target.value)}
            placeholder="Your name"
            className="bg-white/40"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Current Title</label>
          <Input
            value={formData.title ?? ""}
            onChange={(e) => update("title", e.target.value)}
            placeholder="e.g. Software Engineer"
            className="bg-white/40"
          />
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Years of Experience</label>
          <Input
            type="number"
            min={0}
            max={40}
            value={formData.experience_years ?? ""}
            onChange={(e) => update("experience_years", e.target.value ? Number(e.target.value) : null)}
            placeholder="e.g. 5"
            className="bg-white/40"
          />
        </div>
      </div>
    </OnboardingStep>,

    // Step 3: Career Direction
    <OnboardingStep
      key={3}
      step={3}
      totalSteps={totalSteps}
      title="Career direction"
      subtitle="What kind of role are you targeting?"
      onNext={saveAndNext}
      onBack={() => setStep((s) => s - 1)}
    >
      <div className="space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Desired Field / Role</label>
          <Input
            value={formData.desired_field ?? ""}
            onChange={(e) => update("desired_field", e.target.value)}
            placeholder="e.g. Machine Learning, Frontend, DevOps"
            className="bg-white/40"
          />
        </div>
        <div>
          <label className="mb-3 block text-xs font-medium text-muted-foreground">Target Seniority</label>
          <div className="grid grid-cols-2 gap-2">
            {SENIORITY_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => update("seniority_level", opt.value)}
                className={`rounded-xl border p-3 text-left transition-all ${
                  formData.seniority_level === opt.value
                    ? "border-foreground bg-foreground/5"
                    : "border-white/20 bg-white/30 hover:border-white/40"
                }`}
              >
                <p className="text-sm font-medium">{opt.label}</p>
                <p className="text-xs text-muted-foreground">{opt.desc}</p>
              </button>
            ))}
          </div>
        </div>
      </div>
    </OnboardingStep>,

    // Step 4: Tech Stack
    <OnboardingStep
      key={4}
      step={4}
      totalSteps={totalSteps}
      title="Your tech stack"
      subtitle="Select technologies you work with or want to work with"
      onNext={saveAndNext}
      onBack={() => setStep((s) => s - 1)}
    >
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {POPULAR_STACKS.map((tech) => (
            <button
              key={tech}
              onClick={() => toggleArrayItem("preferred_stack", tech)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                formData.preferred_stack.includes(tech)
                  ? "bg-foreground text-primary-foreground"
                  : "border border-white/20 bg-white/30 hover:border-white/40"
              }`}
            >
              {tech}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Input
            value={customStack}
            onChange={(e) => setCustomStack(e.target.value)}
            placeholder="Add custom technology..."
            className="bg-white/40 text-xs"
            onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addCustomStack())}
          />
          <Button size="sm" variant="outline" onClick={addCustomStack}>
            Add
          </Button>
        </div>
        {formData.preferred_stack.filter((t) => !POPULAR_STACKS.includes(t)).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {formData.preferred_stack
              .filter((t) => !POPULAR_STACKS.includes(t))
              .map((tech) => (
                <Badge key={tech} variant="secondary" className="gap-1 bg-foreground/5">
                  {tech}
                  <button onClick={() => toggleArrayItem("preferred_stack", tech)}>
                    <X size={10} />
                  </button>
                </Badge>
              ))}
          </div>
        )}
      </div>
    </OnboardingStep>,

    // Step 5: Location
    <OnboardingStep
      key={5}
      step={5}
      totalSteps={totalSteps}
      title="Location preferences"
      subtitle="Where do you want to work?"
      onNext={saveAndNext}
      onBack={() => setStep((s) => s - 1)}
    >
      <div className="space-y-4">
        <div>
          <label className="mb-3 block text-xs font-medium text-muted-foreground">Remote Preference</label>
          <div className="grid grid-cols-2 gap-2">
            {REMOTE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                onClick={() => update("remote_preference", opt.value)}
                className={`rounded-xl border p-3 text-left text-sm transition-all ${
                  formData.remote_preference === opt.value
                    ? "border-foreground bg-foreground/5 font-medium"
                    : "border-white/20 bg-white/30 hover:border-white/40"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Preferred Locations</label>
          <div className="flex gap-2">
            <Input
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="e.g. San Francisco, London"
              className="bg-white/40 text-xs"
              onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addLocation())}
            />
            <Button size="sm" variant="outline" onClick={addLocation}>
              Add
            </Button>
          </div>
          {formData.preferred_locations.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {formData.preferred_locations.map((loc) => (
                <Badge key={loc} variant="secondary" className="gap-1 bg-foreground/5">
                  {loc}
                  <button onClick={() => toggleArrayItem("preferred_locations", loc)}>
                    <X size={10} />
                  </button>
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>
    </OnboardingStep>,

    // Step 6: Salary
    <OnboardingStep
      key={6}
      step={6}
      totalSteps={totalSteps}
      title="Salary expectations"
      subtitle="This helps us filter jobs within your range"
      onNext={saveAndNext}
      onBack={() => setStep((s) => s - 1)}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Minimum (USD/year)</label>
            <Input
              type="number"
              value={formData.desired_salary_min ?? ""}
              onChange={(e) => update("desired_salary_min", e.target.value ? Number(e.target.value) : null)}
              placeholder="e.g. 150000"
              className="bg-white/40"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-medium text-muted-foreground">Maximum (USD/year)</label>
            <Input
              type="number"
              value={formData.desired_salary_max ?? ""}
              onChange={(e) => update("desired_salary_max", e.target.value ? Number(e.target.value) : null)}
              placeholder="e.g. 250000"
              className="bg-white/40"
            />
          </div>
        </div>
        {formData.desired_salary_min && formData.desired_salary_max && (
          <p className="text-sm text-muted-foreground">
            Range: ${(formData.desired_salary_min / 1000).toFixed(0)}k - ${(formData.desired_salary_max / 1000).toFixed(0)}k
          </p>
        )}
      </div>
    </OnboardingStep>,

    // Step 7: Company Preferences
    <OnboardingStep
      key={7}
      step={7}
      totalSteps={totalSteps}
      title="Company preferences"
      subtitle="What kind of companies interest you?"
      onNext={saveAndNext}
      onBack={() => setStep((s) => s - 1)}
    >
      <div className="space-y-6">
        <div>
          <label className="mb-3 block text-xs font-medium text-muted-foreground">Company Size</label>
          <div className="flex flex-wrap gap-2">
            {COMPANY_SIZES.map((size) => (
              <button
                key={size}
                onClick={() => toggleArrayItem("preferred_company_sizes", size)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  formData.preferred_company_sizes.includes(size)
                    ? "bg-foreground text-primary-foreground"
                    : "border border-white/20 bg-white/30 hover:border-white/40"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="mb-3 block text-xs font-medium text-muted-foreground">Industries</label>
          <div className="flex flex-wrap gap-2">
            {INDUSTRIES.map((ind) => (
              <button
                key={ind}
                onClick={() => toggleArrayItem("preferred_industries", ind)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                  formData.preferred_industries.includes(ind)
                    ? "bg-foreground text-primary-foreground"
                    : "border border-white/20 bg-white/30 hover:border-white/40"
                }`}
              >
                {ind}
              </button>
            ))}
          </div>
        </div>
      </div>
    </OnboardingStep>,

    // Step 8: Review
    <OnboardingStep
      key={8}
      step={8}
      totalSteps={totalSteps}
      title="Review your profile"
      subtitle="Make sure everything looks good before we start matching"
      onNext={handleFinish}
      onBack={() => setStep((s) => s - 1)}
      nextLabel="Finish"
    >
      <div className="space-y-4">
        <ReviewRow label="Name" value={formData.full_name || "Not set"} />
        <ReviewRow label="Title" value={formData.title || "Not set"} />
        <ReviewRow label="Experience" value={formData.experience_years ? `${formData.experience_years} years` : "Not set"} />
        <ReviewRow label="Desired Field" value={formData.desired_field || "Not set"} />
        <ReviewRow label="Seniority" value={formData.seniority_level} />
        <ReviewRow label="Remote" value={formData.remote_preference.replace("_", " ")} />
        <ReviewRow
          label="Tech Stack"
          value={formData.preferred_stack.length > 0 ? formData.preferred_stack.join(", ") : "Not set"}
        />
        <ReviewRow
          label="Locations"
          value={formData.preferred_locations.length > 0 ? formData.preferred_locations.join(", ") : "Any"}
        />
        <ReviewRow
          label="Salary"
          value={
            formData.desired_salary_min
              ? `$${(formData.desired_salary_min / 1000).toFixed(0)}k - $${((formData.desired_salary_max ?? 0) / 1000).toFixed(0)}k`
              : "Not set"
          }
        />
      </div>
    </OnboardingStep>,
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100">
      <div className="fixed -top-40 -right-40 h-96 w-96 rounded-full bg-indigo-200/40 blur-3xl" />
      <div className="fixed -bottom-40 -left-40 h-96 w-96 rounded-full bg-blue-200/40 blur-3xl" />
      <div className="relative z-10">{steps[step]}</div>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between rounded-xl border border-white/20 bg-white/30 px-4 py-3">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <span className="text-sm font-medium">{value}</span>
    </div>
  );
}
