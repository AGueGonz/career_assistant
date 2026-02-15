import { openai } from "./openai.js";
import type { JSearchJob } from "./jsearch.js";

interface UserProfile {
  full_name: string | null;
  title: string | null;
  experience_years: number | null;
  desired_field: string | null;
  preferred_locations: string[];
  remote_preference: string;
  preferred_stack: string[];
  seniority_level: string;
  desired_salary_min: number | null;
  desired_salary_max: number | null;
  preferred_company_sizes: string[];
  preferred_industries: string[];
}

export interface ScoredJob {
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
}

function formatSalary(job: JSearchJob): string {
  if (job.job_min_salary && job.job_max_salary) {
    const currency = job.job_salary_currency ?? "USD";
    const min = Math.round(job.job_min_salary / 1000);
    const max = Math.round(job.job_max_salary / 1000);
    return `${currency === "USD" ? "$" : currency}${min}k - ${currency === "USD" ? "$" : ""}${max}k`;
  }
  return "Not specified";
}

function formatJobType(type: string): string {
  const map: Record<string, string> = {
    FULLTIME: "Full-time",
    PARTTIME: "Part-time",
    CONTRACTOR: "Contract",
    INTERN: "Intern",
  };
  return map[type] ?? type;
}

export async function scoreJobs(
  profile: UserProfile,
  jobs: JSearchJob[],
  careerWeight = 0.4,
  personalWeight = 0.6
): Promise<ScoredJob[]> {
  if (jobs.length === 0) return [];

  const batchSize = 5;
  const results: ScoredJob[] = [];

  for (let i = 0; i < jobs.length; i += batchSize) {
    const batch = jobs.slice(i, i + batchSize);
    const batchResults = await scoreBatch(profile, batch, careerWeight, personalWeight);
    results.push(...batchResults);
  }

  return results.sort((a, b) => b.match_percent - a.match_percent);
}

async function scoreBatch(
  profile: UserProfile,
  jobs: JSearchJob[],
  careerWeight: number,
  personalWeight: number
): Promise<ScoredJob[]> {
  const jobSummaries = jobs.map((job, idx) => ({
    index: idx,
    title: job.job_title,
    company: job.employer_name,
    location: job.job_is_remote
      ? "Remote"
      : [job.job_city, job.job_state, job.job_country].filter(Boolean).join(", "),
    description: job.job_description?.slice(0, 500),
    skills: job.job_required_skills ?? [],
    experience_months: job.job_required_experience?.required_experience_in_months,
    salary_min: job.job_min_salary,
    salary_max: job.job_max_salary,
    employment_type: job.job_employment_type,
    qualifications: job.job_highlights?.Qualifications?.slice(0, 5) ?? [],
    benefits: job.job_highlights?.Benefits?.slice(0, 5) ?? [],
  }));

  const prompt = `You are a career matching AI. Score each job for the candidate below.

CANDIDATE PROFILE:
- Current title: ${profile.title ?? "Not specified"}
- Experience: ${profile.experience_years ?? "Unknown"} years
- Desired field: ${profile.desired_field ?? "Open to opportunities"}
- Preferred locations: ${profile.preferred_locations.length > 0 ? profile.preferred_locations.join(", ") : "Any"}
- Remote preference: ${profile.remote_preference}
- Tech stack: ${profile.preferred_stack.join(", ") || "Not specified"}
- Seniority target: ${profile.seniority_level}
- Salary range: ${profile.desired_salary_min ? `$${profile.desired_salary_min / 1000}k` : "?"} - ${profile.desired_salary_max ? `$${profile.desired_salary_max / 1000}k` : "?"}
- Preferred industries: ${profile.preferred_industries.join(", ") || "Any"}

JOBS TO SCORE:
${JSON.stringify(jobSummaries, null, 2)}

SCORING RULES:
- career_score (0-100): company reputation, skill development opportunity, resume value, role progression potential
- personal_score (0-100): tech stack overlap, salary match, location match, remote preference match, industry match
- match_percent: weighted average (${Math.round(careerWeight * 100)}% career, ${Math.round(personalWeight * 100)}% personal)
- requirements: extract 5 key requirements from each job and indicate whether the candidate likely meets them based on their profile
- tech_stack: extract the main technologies mentioned

FILTERING RULES (apply these STRICTLY):
- Location: If job location doesn't match any preferred location AND is not remote (when user accepts remote), give very low scores
- Experience: Candidate has ${profile.experience_years ?? 0} years. Jobs requiring significantly more experience should score lower.
- If candidate has <= 2 years experience, Senior/Staff/Principal titles should get very low career_score

Respond with a JSON array (no markdown formatting) of objects with these fields:
- index (number): the job index from the input
- career_score (number 0-100)
- personal_score (number 0-100)
- match_percent (number 0-100)
- career_explanation (string, 1-2 sentences)
- personal_explanation (string, 1-2 sentences)
- requirements (array of {label: string, met: boolean}, exactly 5 items)
- tech_stack (string array, 4-6 items)`;

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [{ role: "user", content: prompt }],
    temperature: 0.3,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) return [];

  let parsed: { jobs?: Array<{
    index: number;
    career_score: number;
    personal_score: number;
    match_percent: number;
    career_explanation: string;
    personal_explanation: string;
    requirements: { label: string; met: boolean }[];
    tech_stack: string[];
  }> };

  try {
    parsed = JSON.parse(content);
  } catch {
    return [];
  }

  const scoredJobs = parsed.jobs ?? [];

  return scoredJobs.map((scored) => {
    const job = jobs[scored.index];
    if (!job) return null;

    const location = job.job_is_remote
      ? "Remote"
      : [job.job_city, job.job_state].filter(Boolean).join(", ") || "Unknown";

    return {
      external_job_id: job.job_id,
      title: job.job_title,
      company: job.employer_name,
      location,
      salary_min: job.job_min_salary,
      salary_max: job.job_max_salary,
      salary_text: formatSalary(job),
      job_type: formatJobType(job.job_employment_type),
      career_score: scored.career_score,
      personal_score: scored.personal_score,
      match_percent: scored.match_percent,
      career_explanation: scored.career_explanation,
      personal_explanation: scored.personal_explanation,
      requirements: scored.requirements,
      tech_stack: scored.tech_stack,
      description: job.job_description?.slice(0, 1000) ?? "",
      benefits: job.job_highlights?.Benefits ?? [],
      apply_url: job.job_apply_link,
      posted_date: job.job_posted_at_datetime_utc
        ? new Date(job.job_posted_at_datetime_utc).toLocaleDateString()
        : "Recent",
    };
  }).filter((j): j is ScoredJob => j !== null);
}
