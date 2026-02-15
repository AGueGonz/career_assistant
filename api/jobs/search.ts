import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authenticateRequest } from "../lib/auth.js";
import { supabaseAdmin } from "../lib/supabase-admin.js";
import { searchJobs } from "../lib/jsearch.js";
import { scoreJobs } from "../lib/matcher.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const user = await authenticateRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { query, location, remote_only } = req.body ?? {};

  // Fetch user profile
  const { data: profile, error: profileError } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (profileError || !profile) {
    return res.status(400).json({ error: "Profile not found. Complete onboarding first." });
  }

  // Build search query from profile + request
  const searchQuery =
    query ||
    `${profile.desired_field ?? profile.title ?? "software engineer"} ${profile.seniority_level ?? ""}`.trim();

  const searchLocation =
    location || (profile.preferred_locations?.length > 0 ? profile.preferred_locations[0] : undefined);

  const isRemote = remote_only ?? profile.remote_preference === "remote_only";

  // Check cache
  const cacheKey = JSON.stringify({ searchQuery, searchLocation, isRemote });
  const { data: cached } = await supabaseAdmin
    .from("job_searches")
    .select("results")
    .eq("user_id", user.id)
    .eq("query_params", cacheKey)
    .gt("expires_at", new Date().toISOString())
    .order("created_at", { ascending: false })
    .limit(1)
    .single();

  let rawJobs;
  if (cached) {
    rawJobs = cached.results;
  } else {
    // Call JSearch API
    rawJobs = await searchJobs({
      query: searchQuery,
      location: searchLocation,
      remote_only: isRemote,
      num_pages: 2,
    });

    // Cache results with 6-hour TTL
    const expiresAt = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
    await supabaseAdmin.from("job_searches").insert({
      user_id: user.id,
      query_params: cacheKey,
      results: rawJobs,
      expires_at: expiresAt,
    });
  }

  // Score jobs with AI
  const scoredJobs = await scoreJobs(profile, rawJobs);

  // Upsert matched jobs
  for (const job of scoredJobs) {
    await supabaseAdmin.from("matched_jobs").upsert(
      {
        user_id: user.id,
        ...job,
      },
      { onConflict: "user_id,external_job_id" }
    );
  }

  return res.json({ jobs: scoredJobs, total: scoredJobs.length });
}
