import type { VercelRequest, VercelResponse } from "@vercel/node";
import { authenticateRequest } from "../lib/auth.js";
import { supabaseAdmin } from "../lib/supabase-admin.js";
import { openai } from "../lib/openai.js";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const user = await authenticateRequest(req);
  if (!user) return res.status(401).json({ error: "Unauthorized" });

  const { cv_path } = req.body;
  if (!cv_path) return res.status(400).json({ error: "cv_path is required" });

  // Download PDF from Supabase Storage
  const { data: fileData, error: downloadError } = await supabaseAdmin.storage
    .from("cvs")
    .download(cv_path);

  if (downloadError || !fileData) {
    return res.status(500).json({ error: "Failed to download CV" });
  }

  // Convert to text using the PDF buffer
  const buffer = Buffer.from(await fileData.arrayBuffer());
  let pdfText: string;

  try {
    const pdfParse = (await import("pdf-parse")).default;
    const parsed = await pdfParse(buffer);
    pdfText = parsed.text;
  } catch {
    return res.status(500).json({ error: "Failed to parse PDF" });
  }

  // Use GPT-4 to extract structured data
  const response = await openai.chat.completions.create({
    model: "gpt-4o",
    messages: [
      {
        role: "system",
        content: `You are a CV/resume parser. Extract structured data from the resume text and return a JSON object with these fields:
- full_name (string)
- title (string, current or most recent job title)
- experience_years (number, estimated total years of professional experience)
- technologies (string array, all technologies/languages/frameworks mentioned)
- seniority_level (one of: "junior", "mid", "senior", "staff", "principal")
- industries (string array, industries the person has worked in)
- education (string, highest degree and institution)
- summary (string, 2-3 sentence professional summary)

Only return valid JSON, no markdown.`,
      },
      { role: "user", content: pdfText.slice(0, 8000) },
    ],
    temperature: 0.2,
    response_format: { type: "json_object" },
  });

  const content = response.choices[0]?.message?.content;
  if (!content) return res.status(500).json({ error: "Failed to parse CV with AI" });

  let parsedData: Record<string, unknown>;
  try {
    parsedData = JSON.parse(content);
  } catch {
    return res.status(500).json({ error: "Invalid AI response" });
  }

  // Update profile with parsed data
  const { error: updateError } = await supabaseAdmin
    .from("profiles")
    .update({
      cv_url: cv_path,
      cv_parsed_data: parsedData,
      full_name: parsedData.full_name || undefined,
      title: parsedData.title || undefined,
      experience_years: parsedData.experience_years || undefined,
      preferred_stack: parsedData.technologies || undefined,
      seniority_level: parsedData.seniority_level || undefined,
    })
    .eq("id", user.id);

  if (updateError) {
    return res.status(500).json({ error: updateError.message });
  }

  return res.json({ parsed: parsedData });
}
