import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authenticateRequest } from "../lib/auth.js";
import { supabaseAdmin } from "../lib/supabase-admin.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await authenticateRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  if (req.method === "GET") {
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("*")
      .eq("id", user.id)
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ profile: { ...data, email: user.email } });
  }

  if (req.method === "PUT") {
    const updates = req.body;
    delete updates.id;
    delete updates.created_at;

    const completeness = calculateCompleteness(updates);
    updates.profile_completeness = completeness;

    const { data, error } = await supabaseAdmin
      .from("profiles")
      .update(updates)
      .eq("id", user.id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ profile: { ...data, email: user.email } });
  }

  return res.status(405).json({ error: "Method not allowed" });
}

function calculateCompleteness(profile: Record<string, unknown>): number {
  const fields = [
    "full_name",
    "title",
    "experience_years",
    "desired_field",
    "seniority_level",
    "desired_salary_min",
  ];
  const arrayFields = ["preferred_locations", "preferred_stack"];

  let filled = 0;
  const total = fields.length + arrayFields.length;

  for (const field of fields) {
    if (profile[field] !== null && profile[field] !== undefined && profile[field] !== "") {
      filled++;
    }
  }
  for (const field of arrayFields) {
    const arr = profile[field];
    if (Array.isArray(arr) && arr.length > 0) {
      filled++;
    }
  }

  return Math.round((filled / total) * 100);
}
