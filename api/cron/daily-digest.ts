import type { VercelRequest, VercelResponse } from "@vercel/node";
import { supabaseAdmin } from "../lib/supabase-admin.js";
import { resend } from "../lib/resend.js";
import { buildDigestEmail } from "../lib/email-templates.js";

const FREQUENCY_DAYS: Record<string, number> = {
  daily: 1,
  weekly: 7,
  biweekly: 14,
  monthly: 30,
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  // Verify cron secret
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Get all users with email enabled
  const { data: prefs } = await supabaseAdmin
    .from("notification_preferences")
    .select("user_id, email_frequency, min_match_score")
    .eq("email_enabled", true);

  if (!prefs || prefs.length === 0) {
    return res.json({ sent: 0 });
  }

  let sentCount = 0;

  for (const pref of prefs) {
    // Check if enough time has passed since last digest
    const { data: lastDigest } = await supabaseAdmin
      .from("email_digests")
      .select("sent_at")
      .eq("user_id", pref.user_id)
      .order("sent_at", { ascending: false })
      .limit(1)
      .single();

    if (lastDigest) {
      const daysSinceLast =
        (Date.now() - new Date(lastDigest.sent_at).getTime()) / (1000 * 60 * 60 * 24);
      const requiredDays = FREQUENCY_DAYS[pref.email_frequency] ?? 7;
      if (daysSinceLast < requiredDays) continue;
    }

    // Get user profile
    const { data: profile } = await supabaseAdmin
      .from("profiles")
      .select("id, full_name")
      .eq("id", pref.user_id)
      .single();

    if (!profile) continue;

    // Get user email from auth
    const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(pref.user_id);
    if (!authUser?.user?.email) continue;

    // Get top matched jobs above min score
    const { data: jobs } = await supabaseAdmin
      .from("matched_jobs")
      .select("*")
      .eq("user_id", pref.user_id)
      .eq("is_dismissed", false)
      .gte("match_percent", pref.min_match_score)
      .order("match_percent", { ascending: false })
      .limit(5);

    if (!jobs || jobs.length === 0) continue;

    const { subject, html } = buildDigestEmail(
      profile.full_name ?? "there",
      jobs
    );

    try {
      await resend.emails.send({
        from: "Career Assistant <digest@career-assistant.com>",
        to: authUser.user.email,
        subject,
        html,
      });

      // Record the digest
      await supabaseAdmin.from("email_digests").insert({
        user_id: pref.user_id,
        jobs_included: jobs.map((j) => ({
          id: j.id,
          title: j.title,
          company: j.company,
          match_percent: j.match_percent,
        })),
      });

      sentCount++;
    } catch {
      // Continue with other users on error
    }
  }

  return res.json({ sent: sentCount });
}
