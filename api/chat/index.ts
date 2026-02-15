import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authenticateRequest } from "../lib/auth.js";
import { supabaseAdmin } from "../lib/supabase-admin.js";
import { openai } from "../lib/openai.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const user = await authenticateRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { message } = req.body;
  if (!message) return res.status(400).json({ error: "message is required" });

  // Fetch current profile
  const { data: profile } = await supabaseAdmin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  // Fetch recent chat history
  const { data: history } = await supabaseAdmin
    .from("chat_messages")
    .select("role, content")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(10);

  const chatHistory = (history ?? []).reverse();

  // Save user message
  await supabaseAdmin.from("chat_messages").insert({
    user_id: user.id,
    role: "user",
    content: message,
  });

  const systemPrompt = `You are a career advisor AI assistant. You help users refine their career preferences and goals.

Current user profile:
- Name: ${profile?.full_name ?? "Not set"}
- Title: ${profile?.title ?? "Not set"}
- Experience: ${profile?.experience_years ?? "Unknown"} years
- Desired field: ${profile?.desired_field ?? "Not set"}
- Preferred locations: ${(profile?.preferred_locations ?? []).join(", ") || "Not set"}
- Remote preference: ${profile?.remote_preference ?? "flexible"}
- Tech stack: ${(profile?.preferred_stack ?? []).join(", ") || "Not set"}
- Seniority target: ${profile?.seniority_level ?? "Not set"}
- Salary range: ${profile?.desired_salary_min ? `$${profile.desired_salary_min / 1000}k` : "?"} - ${profile?.desired_salary_max ? `$${profile.desired_salary_max / 1000}k` : "?"}

When the user mentions career preferences, extract them and include a JSON block at the end of your response (not visible to user) like:
<profile_updates>{"desired_field": "Machine Learning", "preferred_stack": ["Python", "PyTorch"]}</profile_updates>

Only include fields that the user explicitly mentions wanting to change. Valid fields:
- desired_field (string)
- preferred_locations (string array)
- remote_preference ("remote_only" | "hybrid" | "onsite" | "flexible")
- preferred_stack (string array)
- seniority_level ("junior" | "mid" | "senior" | "staff" | "principal")
- desired_salary_min (number)
- desired_salary_max (number)
- preferred_company_sizes (string array)
- preferred_industries (string array)

Keep responses concise (2-4 sentences). Be encouraging and specific.`;

  const messages = [
    { role: "system" as const, content: systemPrompt },
    ...chatHistory.map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    })),
    { role: "user" as const, content: message },
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages,
    temperature: 0.7,
    max_tokens: 500,
  });

  let assistantContent = response.choices[0]?.message?.content ?? "I couldn't process that. Can you try rephrasing?";

  // Extract profile updates if present
  const updateMatch = assistantContent.match(/<profile_updates>(.*?)<\/profile_updates>/s);
  if (updateMatch) {
    try {
      const updates = JSON.parse(updateMatch[1]);
      await supabaseAdmin
        .from("profiles")
        .update(updates)
        .eq("id", user.id);
    } catch {
      // Ignore parse errors
    }
    assistantContent = assistantContent.replace(/<profile_updates>.*?<\/profile_updates>/s, "").trim();
  }

  // Save assistant message
  await supabaseAdmin.from("chat_messages").insert({
    user_id: user.id,
    role: "assistant",
    content: assistantContent,
  });

  return res.json({ message: assistantContent });
}
