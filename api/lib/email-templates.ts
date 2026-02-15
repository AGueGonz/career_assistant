interface DigestJob {
  title: string;
  company: string;
  match_percent: number;
  career_score: number;
  personal_score: number;
  career_explanation: string;
  personal_explanation: string;
  apply_url: string;
  salary_text: string;
  location: string;
}

export function buildDigestEmail(
  userName: string,
  jobs: DigestJob[]
): { subject: string; html: string } {
  const subject = `Your Top ${jobs.length} Job Matches - Career Assistant`;

  const jobRows = jobs
    .map(
      (job) => `
    <tr>
      <td style="padding: 20px; border-bottom: 1px solid #f0f0f0;">
        <div style="display: flex; justify-content: space-between; align-items: start;">
          <div>
            <h3 style="margin: 0 0 4px; font-size: 16px; color: #1a1a1a;">${job.title}</h3>
            <p style="margin: 0 0 8px; font-size: 14px; color: #666;">${job.company} &middot; ${job.location}</p>
            <p style="margin: 0 0 4px; font-size: 13px; color: #888;">${job.salary_text}</p>
          </div>
          <div style="text-align: center; min-width: 60px;">
            <div style="font-size: 24px; font-weight: 700; color: ${job.match_percent >= 85 ? "#22c55e" : job.match_percent >= 70 ? "#eab308" : "#ef4444"};">
              ${job.match_percent}%
            </div>
            <div style="font-size: 11px; color: #999;">match</div>
          </div>
        </div>
        <div style="margin-top: 12px; padding: 12px; background: #f9fafb; border-radius: 8px;">
          <p style="margin: 0 0 6px; font-size: 12px;"><strong>Career:</strong> ${job.career_explanation} (${job.career_score}/100)</p>
          <p style="margin: 0; font-size: 12px;"><strong>Personal:</strong> ${job.personal_explanation} (${job.personal_score}/100)</p>
        </div>
        <a href="${job.apply_url}" style="display: inline-block; margin-top: 12px; padding: 8px 16px; background: #1a1a1a; color: white; text-decoration: none; border-radius: 6px; font-size: 13px;">
          Apply Now
        </a>
      </td>
    </tr>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <div style="background: white; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 24px rgba(0,0,0,0.06);">
      <div style="padding: 32px; background: linear-gradient(135deg, #1a1a1a, #333); color: white;">
        <h1 style="margin: 0 0 8px; font-size: 22px;">Your Job Matches</h1>
        <p style="margin: 0; font-size: 14px; opacity: 0.8;">Hi ${userName}, here are your top ${jobs.length} matches this period.</p>
      </div>
      <table style="width: 100%; border-collapse: collapse;">
        ${jobRows}
      </table>
      <div style="padding: 24px; text-align: center; border-top: 1px solid #f0f0f0;">
        <p style="margin: 0; font-size: 12px; color: #999;">
          You're receiving this because you enabled email digests.
          <br>Manage your preferences in the Career Assistant settings.
        </p>
      </div>
    </div>
  </div>
</body>
</html>`;

  return { subject, html };
}

export function buildBrandAlertEmail(
  userName: string,
  companyName: string,
  jobs: { title: string; url: string; match_score: number }[]
): { subject: string; html: string } {
  const subject = `New jobs at ${companyName} - Career Assistant`;

  const jobList = jobs
    .map(
      (job) =>
        `<li style="margin-bottom: 8px;"><a href="${job.url}" style="color: #1a1a1a; font-weight: 500;">${job.title}</a> (${job.match_score}% match)</li>`
    )
    .join("");

  const html = `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5;">
  <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
    <div style="background: white; border-radius: 16px; padding: 32px; box-shadow: 0 4px 24px rgba(0,0,0,0.06);">
      <h1 style="margin: 0 0 8px; font-size: 20px;">New Jobs at ${companyName}</h1>
      <p style="margin: 0 0 20px; color: #666; font-size: 14px;">Hi ${userName}, we found new job postings at a company you're tracking.</p>
      <ul style="padding-left: 20px; font-size: 14px;">
        ${jobList}
      </ul>
    </div>
  </div>
</body>
</html>`;

  return { subject, html };
}
