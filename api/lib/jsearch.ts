interface JSearchParams {
  query: string;
  location?: string;
  remote_only?: boolean;
  employment_types?: string;
  page?: number;
  num_pages?: number;
}

interface JSearchJob {
  job_id: string;
  job_title: string;
  employer_name: string;
  employer_logo: string | null;
  job_city: string;
  job_state: string;
  job_country: string;
  job_description: string;
  job_is_remote: boolean;
  job_employment_type: string;
  job_min_salary: number | null;
  job_max_salary: number | null;
  job_salary_currency: string | null;
  job_salary_period: string | null;
  job_required_skills: string[] | null;
  job_required_experience: {
    no_experience_required: boolean;
    required_experience_in_months: number | null;
    experience_mentioned: boolean;
  } | null;
  job_apply_link: string;
  job_posted_at_datetime_utc: string;
  job_highlights?: {
    Qualifications?: string[];
    Responsibilities?: string[];
    Benefits?: string[];
  };
}

interface JSearchResponse {
  status: string;
  data: JSearchJob[];
}

export async function searchJobs(params: JSearchParams): Promise<JSearchJob[]> {
  const queryParams = new URLSearchParams({
    query: params.query,
    page: String(params.page ?? 1),
    num_pages: String(params.num_pages ?? 1),
  });

  if (params.remote_only) {
    queryParams.set("remote_jobs_only", "true");
  }
  if (params.employment_types) {
    queryParams.set("employment_types", params.employment_types);
  }

  const response = await fetch(
    `https://jsearch.p.rapidapi.com/search?${queryParams.toString()}`,
    {
      headers: {
        "x-rapidapi-host": "jsearch.p.rapidapi.com",
        "x-rapidapi-key": process.env.RAPIDAPI_KEY!,
      },
    }
  );

  if (!response.ok) {
    throw new Error(`JSearch API error: ${response.status}`);
  }

  const data: JSearchResponse = await response.json();
  return data.data ?? [];
}

export type { JSearchJob, JSearchParams };
