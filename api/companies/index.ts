import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authenticateRequest } from "../lib/auth.js";
import { supabaseAdmin } from "../lib/supabase-admin.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await authenticateRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  if (req.method === "GET") {
    const { data, error } = await supabaseAdmin
      .from("tracked_companies")
      .select("*, company_alerts(id, job_title, job_url, match_score, notified, created_at)")
      .eq("user_id", user.id)
      .eq("is_active", true)
      .order("created_at", { ascending: false });

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ companies: data });
  }

  if (req.method === "POST") {
    const { company_name, careers_page_url } = req.body;
    if (!company_name) return res.status(400).json({ error: "company_name is required" });

    const { data, error } = await supabaseAdmin
      .from("tracked_companies")
      .insert({
        user_id: user.id,
        company_name,
        careers_page_url,
      })
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.status(201).json({ company: data });
  }

  if (req.method === "DELETE") {
    const { id } = req.body;
    if (!id) return res.status(400).json({ error: "id is required" });

    const { error } = await supabaseAdmin
      .from("tracked_companies")
      .update({ is_active: false })
      .eq("id", id)
      .eq("user_id", user.id);

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ success: true });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
