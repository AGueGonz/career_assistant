import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authenticateRequest } from "../lib/auth.js";
import { supabaseAdmin } from "../lib/supabase-admin.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const user = await authenticateRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  if (req.method === "GET") {
    const { data, error } = await supabaseAdmin
      .from("notification_preferences")
      .select("*")
      .eq("user_id", user.id)
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ preferences: data });
  }

  if (req.method === "PUT") {
    const updates = req.body;
    delete updates.id;
    delete updates.user_id;

    const { data, error } = await supabaseAdmin
      .from("notification_preferences")
      .update(updates)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) return res.status(500).json({ error: error.message });
    return res.json({ preferences: data });
  }

  return res.status(405).json({ error: "Method not allowed" });
}
