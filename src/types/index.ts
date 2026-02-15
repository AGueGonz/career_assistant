export interface JobRequirement {
  label: string;
  met: boolean;
}

export interface Job {
  id: string;
  external_job_id?: string;
  title: string;
  company: string;
  location: string;
  salary: string;
  salary_min?: number | null;
  salary_max?: number | null;
  salary_text?: string;
  matchPercent: number;
  careerScore: number;
  personalScore: number;
  career_explanation?: string;
  personal_explanation?: string;
  requirements: JobRequirement[];
  description: string;
  techStack: string[];
  benefits: string[];
  postedDate: string;
  type: "Full-time" | "Part-time" | "Contract" | "Remote" | string;
  apply_url?: string;
  is_bookmarked?: boolean;
  is_dismissed?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string | null;
  title: string | null;
  experience_years: number | null;
  desired_field: string | null;
  preferred_locations: string[];
  remote_preference: "remote_only" | "hybrid" | "onsite" | "flexible";
  preferred_stack: string[];
  seniority_level: "junior" | "mid" | "senior" | "staff" | "principal";
  desired_salary_min: number | null;
  desired_salary_max: number | null;
  preferred_company_sizes: string[];
  preferred_industries: string[];
  cv_url: string | null;
  cv_parsed_data: CVParsedData | null;
  profile_completeness: number;
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface CVParsedData {
  full_name?: string;
  title?: string;
  experience_years?: number;
  technologies?: string[];
  seniority_level?: string;
  industries?: string[];
  education?: string;
  summary?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: Date | string;
}

export interface TrackedCompany {
  id: string;
  company_name: string;
  careers_page_url: string | null;
  last_checked_at: string | null;
  is_active: boolean;
  created_at: string;
  company_alerts?: CompanyAlert[];
}

export interface CompanyAlert {
  id: string;
  job_title: string;
  job_url: string | null;
  match_score: number | null;
  notified: boolean;
  created_at: string;
}

export interface NotificationPreferences {
  id: string;
  user_id: string;
  email_enabled: boolean;
  email_frequency: "daily" | "weekly" | "biweekly" | "monthly";
  min_match_score: number;
  brand_alerts_email: boolean;
}

// Legacy compat
export interface UserPreferences {
  desiredRole: string;
  desiredSalary: string;
  preferredStack: string[];
  remoteOnly: boolean;
  industries: string[];
}
