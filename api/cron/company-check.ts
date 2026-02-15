import type { VercelRequest, VercelResponse } from "@vercel/node";
import { supabaseAdmin } from "../lib/supabase-admin.js";
import { scrapeUrl, hashContent } from "../lib/firecrawl.js";
import { openai } from "../lib/openai.js";
import { resend } from "../lib/resend.js";
import { buildBrandAlertEmail } from "../lib/email-templates.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  const authHeader = req.headers.authorization;
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return res.status(401).json({ error: "Unauthorized" });
  }

  // Get all active tracked companies
  const { data: companies } = await supabaseAdmin
    .from("tracked_companies")
    .select("*, profiles!inner(id, full_name, desired_field, preferred_stack)")
    .eq("is_active", true)
    .not("careers_page_url", "is", null);

  if (!companies || companies.length === 0) {
    return res.json({ checked: 0, alerts: 0 });
  }

  let alertCount = 0;

  for (const company of companies) {
    if (!company.careers_page_url) continue;

    try {
      const { content } = await scrapeUrl(company.careers_page_url);
      const newHash = hashContent(content);

      // Skip if content hasn't changed
      if (newHash === company.last_content_hash) {
        await supabaseAdmin
          .from("tracked_companies")
          .update({ last_checked_at: new Date().toISOString() })
          .eq("id", company.id);
        continue;
      }

      // Content changed — extract jobs with GPT-4
      const response = await openai.chat.completions.create({
        model: "gpt-4o",
        messages: [
          {
            role: "system",
            content: `Extract job listings from this career page content. Return a JSON object with a "jobs" array, each having: title (string), url (string or null), description (string, brief).
Only include technical/engineering roles. Return {"jobs": []} if no jobs found. No markdown.`,
          },
          { role: "user", content: content.slice(0, 6000) },
        ],
        temperature: 0.2,
        response_format: { type: "json_object" },
      });

      const parsed = JSON.parse(response.choices[0]?.message?.content ?? '{"jobs": []}');
      const newJobs = parsed.jobs ?? [];

      if (newJobs.length > 0) {
        // Simple scoring based on profile match
        const profile = company.profiles as unknown as {
          id: string;
          full_name: string;
          desired_field: string;
          preferred_stack: string[];
        };

        const alerts = newJobs.map((job: { title: string; url: string; description: string }) => {
          const titleMatch = profile.desired_field
            ? job.title.toLowerCase().includes(profile.desired_field.toLowerCase())
            : false;
          const score = titleMatch ? 80 : 60;

          return {
            user_id: company.user_id,
            tracked_company_id: company.id,
            job_title: job.title,
            job_url: job.url,
            match_score: score,
          };
        });

        await supabaseAdmin.from("company_alerts").insert(alerts);
        alertCount += alerts.length;

        // Send email if user has brand alerts enabled
        const { data: notifPrefs } = await supabaseAdmin
          .from("notification_preferences")
          .select("brand_alerts_email")
          .eq("user_id", company.user_id)
          .single();

        if (notifPrefs?.brand_alerts_email) {
          const { data: authUser } = await supabaseAdmin.auth.admin.getUserById(
            company.user_id
          );

          if (authUser?.user?.email) {
            const { subject, html } = buildBrandAlertEmail(
              profile.full_name ?? "there",
              company.company_name,
              alerts
            );

            await resend.emails.send({
              from: "Career Assistant <alerts@career-assistant.com>",
              to: authUser.user.email,
              subject,
              html,
            });
          }
        }
      }

      // Update hash and last checked
      await supabaseAdmin
        .from("tracked_companies")
        .update({
          last_content_hash: newHash,
          last_checked_at: new Date().toISOString(),
        })
        .eq("id", company.id);
    } catch {
      // Continue with other companies on error
    }
  }

  return res.json({ checked: companies.length, alerts: alertCount });
}
