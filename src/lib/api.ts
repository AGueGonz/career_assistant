import { supabase } from "./supabase";
import type {
  UserProfile,
  Job,
  ChatMessage,
  TrackedCompany,
  NotificationPreferences,
} from "@/types";

const API_BASE = "/api";

async function getAuthHeaders(): Promise<Record<string, string>> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session?.access_token) return {};
  return {
    Authorization: `Bearer ${session.access_token}`,
    "Content-Type": "application/json",
  };
}

async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const headers = await getAuthHeaders();
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: { ...headers, ...options?.headers },
  });

  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: "Request failed" }));
    throw new Error(body.error ?? `API error: ${res.status}`);
  }

  return res.json();
}

// Profile
export async function fetchProfile(): Promise<UserProfile> {
  const { profile } = await apiFetch<{ profile: UserProfile }>("/profile");
  return profile;
}

export async function updateProfile(
  updates: Partial<UserProfile>
): Promise<UserProfile> {
  const { profile } = await apiFetch<{ profile: UserProfile }>("/profile", {
    method: "PUT",
    body: JSON.stringify(updates),
  });
  return profile;
}

export async function parseCv(cvPath: string) {
  return apiFetch<{ parsed: Record<string, unknown> }>("/profile/parse-cv", {
    method: "POST",
    body: JSON.stringify({ cv_path: cvPath }),
  });
}

// Jobs
export async function searchJobs(params?: {
  query?: string;
  location?: string;
  remote_only?: boolean;
}): Promise<Job[]> {
  const { jobs } = await apiFetch<{ jobs: RawMatchedJob[]; total: number }>(
    "/jobs/search",
    { method: "POST", body: JSON.stringify(params ?? {}) }
  );
  return jobs.map(normalizeJob);
}

export async function fetchMatchedJobs(): Promise<Job[]> {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return [];

  const { data } = await supabase
    .from("matched_jobs")
    .select("*")
    .eq("is_dismissed", false)
    .order("match_percent", { ascending: false });

  return (data ?? []).map(normalizeJob);
}

export async function toggleBookmark(jobId: string, bookmarked: boolean) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;

  await supabase
    .from("matched_jobs")
    .update({ is_bookmarked: bookmarked })
    .eq("id", jobId);
}

export async function dismissJob(jobId: string) {
  const {
    data: { session },
  } = await supabase.auth.getSession();
  if (!session) return;

  await supabase
    .from("matched_jobs")
    .update({ is_dismissed: true })
    .eq("id", jobId);
}

// Chat
export async function sendChatMessage(
  message: string
): Promise<{ message: string }> {
  return apiFetch<{ message: string }>("/chat", {
    method: "POST",
    body: JSON.stringify({ message }),
  });
}

export async function fetchChatHistory(): Promise<ChatMessage[]> {
  const { messages } = await apiFetch<{ messages: ChatMessage[] }>(
    "/chat/history"
  );
  return messages;
}

// Companies
export async function fetchTrackedCompanies(): Promise<TrackedCompany[]> {
  const { companies } = await apiFetch<{ companies: TrackedCompany[] }>(
    "/companies"
  );
  return companies;
}

export async function addTrackedCompany(
  company_name: string,
  careers_page_url?: string
): Promise<TrackedCompany> {
  const { company } = await apiFetch<{ company: TrackedCompany }>("/companies", {
    method: "POST",
    body: JSON.stringify({ company_name, careers_page_url }),
  });
  return company;
}

export async function removeTrackedCompany(id: string) {
  return apiFetch("/companies", {
    method: "DELETE",
    body: JSON.stringify({ id }),
  });
}

// Notifications
export async function fetchNotificationPrefs(): Promise<NotificationPreferences> {
  const { preferences } = await apiFetch<{
    preferences: NotificationPreferences;
  }>("/notifications/preferences");
  return preferences;
}

export async function updateNotificationPrefs(
  updates: Partial<NotificationPreferences>
): Promise<NotificationPreferences> {
  const { preferences } = await apiFetch<{
    preferences: NotificationPreferences;
  }>("/notifications/preferences", {
    method: "PUT",
    body: JSON.stringify(updates),
  });
  return preferences;
}

// Test digest
export async function sendTestDigest() {
  return apiFetch("/cron/daily-digest", {
    method: "GET",
    headers: { Authorization: `Bearer ${import.meta.env.VITE_CRON_SECRET ?? ""}` },
  });
}

// Normalize raw matched_job from DB to frontend Job type
interface RawMatchedJob {
  id: string;
  external_job_id: string;
  title: string;
  company: string;
  location: string;
  salary_min: number | null;
  salary_max: number | null;
  salary_text: string;
  job_type: string;
  career_score: number;
  personal_score: number;
  match_percent: number;
  career_explanation: string;
  personal_explanation: string;
  requirements: { label: string; met: boolean }[];
  tech_stack: string[];
  description: string;
  benefits: string[];
  apply_url: string;
  posted_date: string;
  is_bookmarked: boolean;
  is_dismissed: boolean;
}

function normalizeJob(raw: RawMatchedJob): Job {
  return {
    id: raw.id ?? raw.external_job_id,
    external_job_id: raw.external_job_id,
    title: raw.title,
    company: raw.company,
    location: raw.location ?? "Unknown",
    salary: raw.salary_text ?? "Not specified",
    salary_min: raw.salary_min,
    salary_max: raw.salary_max,
    salary_text: raw.salary_text,
    matchPercent: raw.match_percent,
    careerScore: raw.career_score,
    personalScore: raw.personal_score,
    career_explanation: raw.career_explanation,
    personal_explanation: raw.personal_explanation,
    requirements: raw.requirements ?? [],
    description: raw.description ?? "",
    techStack: raw.tech_stack ?? [],
    benefits: raw.benefits ?? [],
    postedDate: raw.posted_date ?? "Recent",
    type: raw.job_type ?? "Full-time",
    apply_url: raw.apply_url,
    is_bookmarked: raw.is_bookmarked,
    is_dismissed: raw.is_dismissed,
  };
}
