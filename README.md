# Career Assistant

> Full-stack AI-powered career matching platform that searches, scores, and ranks job listings against a user's profile using GPT-4o. Features real-time job aggregation, CV parsing, natural language preference tuning, company brand monitoring, and automated email digests.

Built with React 19, TypeScript, Vercel Serverless Functions, Supabase, and OpenAI.

---

## Architecture

```
┌─────────────────────────────────┐
│  React 19 SPA (Vite / Vercel)   │
│  Tailwind 4 · shadcn/ui · Vaul  │
└──────────────┬──────────────────┘
               │ JWT (Supabase Auth)
               ▼
┌─────────────────────────────────┐
│  Vercel Serverless Functions     │
│  /api/* endpoints                │
├─────────┬───────────┬───────────┤
│ OpenAI  │  JSearch   │ Firecrawl │
│ GPT-4o  │ (RapidAPI) │ Scraping  │
└─────────┴─────┬─────┴───────────┘
                │
                ▼
┌─────────────────────────────────┐
│  Supabase                        │
│  PostgreSQL · Auth · Storage     │
│  RLS · Triggers · Indexes        │
└─────────────────────────────────┘
                │
                ▼
┌─────────────────────────────────┐
│  Resend (Transactional Email)    │
└─────────────────────────────────┘
```

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | React 19, TypeScript 5.9 | UI with strict type safety |
| **Build** | Vite 7 | HMR, ESBuild bundling, Tailwind plugin |
| **Styling** | Tailwind CSS 4 | Utility-first CSS with custom glassmorphism design tokens |
| **Components** | shadcn/ui, Radix UI, Vaul | Accessible primitives — buttons, inputs, tabs, drawers |
| **State** | React Query (TanStack) | Server state caching, mutations, optimistic updates |
| **Routing** | React Router 7 | Client-side routing with protected route guards |
| **Auth** | Supabase Auth | Email/password, JWT sessions, auto-refresh |
| **Database** | Supabase PostgreSQL | 8 tables, RLS policies, triggers, partial indexes |
| **Storage** | Supabase Storage | PDF CV uploads (user-scoped paths, 10MB limit) |
| **API Layer** | Vercel Serverless Functions | Node.js endpoints with JWT verification middleware |
| **AI/ML** | OpenAI GPT-4o | Job scoring, CV parsing, preference extraction from chat |
| **Job Data** | JSearch via RapidAPI | Aggregates LinkedIn, Indeed, Glassdoor, ZipRecruiter |
| **Email** | Resend | HTML digest emails with match scores and explanations |
| **Scraping** | Firecrawl | Career page monitoring with content-hash change detection |
| **Notifications** | Sonner | Client-side toast system |

## Features

### AI Job Matching Engine
GPT-4o scores each job on two dimensions:
- **Career Score (0-100):** Company reputation, skill development potential, resume value, role progression
- **Personal Score (0-100):** Tech stack overlap, salary range match, location/remote fit, industry preference
- **Match Percent:** Configurable weighted average (default 40% career / 60% personal)

Filtering rules enforced before scoring:
- **Location: strict** — excludes non-matching jobs unless remote-friendly
- **Experience: flexible** — allows up to +2 years over candidate experience, blocks senior titles for junior candidates
- **Field: strict** — must match or be adjacent to desired field

Each match includes 1-2 sentence explanations for both career and personal dimensions.

### CV Parsing
Upload a PDF resume → Supabase Storage → server extracts text with `pdf-parse` → GPT-4o returns structured JSON (name, title, years of experience, technologies, seniority level, industries) → auto-populates profile fields.

### Preferences Chat
Natural language interface backed by GPT-4o with system prompt containing the user's full profile. When the user mentions preferences ("I want to work remotely", "I'm targeting $200k+"), the model extracts structured updates and writes them directly to the database via `<profile_updates>` tags.

### Brand Tracking
Users add companies to track → Firecrawl scrapes their careers page → content is hashed → on subsequent cron runs, if the hash changes, GPT-4o extracts new job listings from the page diff → matches are scored and users are emailed.

### Email Digests
Cron job respects per-user frequency settings (daily/weekly/biweekly/monthly). Fetches top 5 matches above the user's minimum score threshold. HTML email template with match percentages, score explanations, and direct apply links. Sent via Resend.

## API Endpoints

| Endpoint | Method | Auth | Description |
|----------|--------|------|-------------|
| `/api/profile` | `GET` | JWT | Fetch authenticated user's profile |
| `/api/profile` | `PUT` | JWT | Update profile fields, auto-calculates completeness % |
| `/api/profile/parse-cv` | `POST` | JWT | Download PDF from Supabase Storage → extract text → GPT-4o structured parse → update profile |
| `/api/jobs/search` | `POST` | JWT | Build query from profile, check 6hr cache, call JSearch, score with GPT-4o, upsert to `matched_jobs` |
| `/api/chat` | `POST` | JWT | Send message to GPT-4o career advisor, extract profile updates, persist both messages |
| `/api/chat/history` | `GET` | JWT | Fetch last 50 chat messages ordered chronologically |
| `/api/companies` | `GET` | JWT | List active tracked companies with their alerts |
| `/api/companies` | `POST` | JWT | Add company to tracking (name + optional careers URL) |
| `/api/companies` | `DELETE` | JWT | Soft-delete tracked company (sets `is_active = false`) |
| `/api/notifications/preferences` | `GET` | JWT | Fetch notification settings |
| `/api/notifications/preferences` | `PUT` | JWT | Update email frequency, min score, brand alerts toggle |
| `/api/cron/daily-digest` | `GET` | Cron secret | Send email digests to eligible users (respects frequency) |
| `/api/cron/company-check` | `GET` | Cron secret | Scrape tracked career pages, detect changes, create alerts, email users |

### JSearch Integration
The `/api/jobs/search` endpoint builds a search query from the user's profile automatically:

```
query = "{desired_field || title} {seniority_level}"
location = preferred_locations[0]
remote_jobs_only = (remote_preference === "remote_only")
num_pages = 2
```

Results are cached in the `job_searches` table with a 6-hour TTL. On cache miss, the JSearch API is called, raw results are stored, then passed through the AI matcher in batches of 5.

### AI Matcher Pipeline
```
Raw JSearch results (20-40 jobs)
    → Batch into groups of 5
    → GPT-4o scores each batch (career_score, personal_score, match_percent)
    → Extract 5 requirements per job with met/unmet status
    → Generate explanation text for both dimensions
    → Sort by match_percent descending
    → Upsert into matched_jobs (deduped by external_job_id)
```

## Database Schema

8 tables with Row Level Security — users can only access their own data.

| Table | Rows per user | Purpose |
|-------|--------------|---------|
| `profiles` | 1 | Extends auth.users — name, title, experience, stack, locations, salary range, seniority, CV data |
| `chat_messages` | N | Preferences chat history (role, content, metadata) |
| `job_searches` | N | Cached JSearch API responses (query_params JSONB, 6hr TTL) |
| `matched_jobs` | N | AI-scored jobs (scores, explanations, requirements JSONB, bookmark/dismiss state) |
| `tracked_companies` | N | Brand monitoring (company name, careers URL, content hash) |
| `company_alerts` | N | New jobs found at tracked companies (title, URL, match score) |
| `notification_preferences` | 1 | Email frequency, min score threshold, brand alerts toggle |
| `email_digests` | N | Sent digest records (jobs_included JSONB, sent_at) |

**Triggers:**
- `on_auth_user_created` → auto-inserts `profiles` + `notification_preferences` row
- `set_updated_at` → auto-updates `updated_at` timestamp on profiles, matched_jobs, notification_preferences

**Indexes:** Partial indexes on bookmark state, active companies, unnotified alerts. Composite indexes on user_id + sort columns for efficient queries.

## Project Structure

```
├── api/                          # Vercel serverless functions (Node.js)
│   ├── lib/
│   │   ├── auth.ts               # JWT verification middleware
│   │   ├── supabase-admin.ts     # Service-role Supabase client (bypasses RLS)
│   │   ├── openai.ts             # OpenAI SDK singleton
│   │   ├── jsearch.ts            # JSearch RapidAPI wrapper (typed response)
│   │   ├── matcher.ts            # GPT-4o scoring engine (batch processing)
│   │   ├── resend.ts             # Resend email client
│   │   ├── firecrawl.ts          # Firecrawl scraper + content hashing
│   │   └── email-templates.ts    # Digest + brand alert HTML templates
│   ├── jobs/search.ts            # Job search → score → cache pipeline
│   ├── profile/index.ts          # Profile CRUD with completeness calculation
│   ├── profile/parse-cv.ts       # PDF → text → GPT-4o → structured data
│   ├── chat/index.ts             # AI chat with profile update extraction
│   ├── chat/history.ts           # Chat history retrieval
│   ├── companies/index.ts        # Tracked company CRUD
│   ├── notifications/preferences.ts  # Notification settings CRUD
│   ├── cron/daily-digest.ts      # Scheduled email digest sender
│   └── cron/company-check.ts     # Scheduled career page monitor
├── src/
│   ├── components/
│   │   ├── dashboard/            # JobCard, JobDetailDrawer, MatchRing, SearchFilters, JobSkeleton, EmptyState
│   │   ├── layout/               # Sidebar (responsive), AppLayout, ThemeToggle
│   │   ├── onboarding/           # OnboardingStep wrapper (progress bar, navigation)
│   │   ├── profile/              # CvUpload (drag-drop), PreferencesChat (real-time AI)
│   │   ├── tracking/             # CompanyCard, AddCompanyForm, AlertFeed
│   │   ├── shared/               # ProtectedRoute (auth + onboarding guard), ErrorBoundary
│   │   └── ui/                   # shadcn/ui primitives (Button, Input, Badge, Tabs, Avatar)
│   ├── data/mock-jobs.ts         # 15 realistic mock jobs for demo mode
│   ├── hooks/
│   │   ├── use-auth.tsx          # Auth context (session, signIn, signUp, signOut)
│   │   ├── use-profile.tsx       # Profile context + React Query (fetch, update, cache)
│   │   └── use-jobs.ts           # Job hooks (search mutation, bookmark, dismiss)
│   ├── lib/
│   │   ├── api.ts                # Typed API client (auto-attaches JWT, normalizes responses)
│   │   ├── query-client.ts       # React Query config (5min stale time, 1 retry)
│   │   ├── supabase.ts           # Browser Supabase client (anon key)
│   │   └── utils.ts              # cn() — clsx + tailwind-merge
│   ├── pages/
│   │   ├── dashboard.tsx         # Job grid with sort tabs, search, loading/empty states
│   │   ├── login.tsx             # Auth form with demo mode bypass
│   │   ├── onboarding.tsx        # 9-step wizard (CV upload, info, stack, location, salary, review)
│   │   ├── profile.tsx           # Editable profile with skill tags, CV upload, AI chat sidebar
│   │   ├── settings.tsx          # Email digest controls, frequency, min score, brand alerts
│   │   └── tracking.tsx          # Tracked companies list, add form, alert feed
│   ├── types/index.ts            # TypeScript interfaces (Job, UserProfile, CVParsedData, etc.)
│   ├── App.tsx                   # Route definitions + provider tree
│   ├── main.tsx                  # Entry point (StrictMode, QueryClientProvider)
│   └── index.css                 # Tailwind config, design tokens, glassmorphism variables
├── supabase/migration.sql        # Full database schema (tables, RLS, triggers, indexes)
├── vercel.json                   # Cron schedules (digest 9am UTC, company check every 6h)
├── .env.example                  # Required environment variables template
└── .env.local                    # Actual secrets (gitignored)
```

## Design System

Glassmorphism-based UI with CSS custom properties:

```css
--glass-bg: rgba(255, 255, 255, 0.6)    /* Card backgrounds */
--glass-blur: 16px                        /* Backdrop blur */
--glass-shadow: 0 8px 32px rgba(0,0,0,0.06)
--match-high: oklch(0.65 0.2 145)        /* Green, 85%+ match */
--match-medium: oklch(0.7 0.15 85)       /* Yellow, 70-84% */
--match-low: oklch(0.6 0.2 25)           /* Red, <70% */
```

Dark mode supported via `.dark` class toggle with localStorage persistence. All glass tokens have dark variants.

## Setup

### Prerequisites
- Node.js 18+
- Supabase account (free tier)
- API keys: OpenAI, RapidAPI (JSearch), Resend, Firecrawl

### 1. Install dependencies

```bash
npm install
```

### 2. Create Supabase project

1. Go to [supabase.com](https://supabase.com) → **New Project**
2. Go to **Settings → API** and copy:
   - **Project URL** → `VITE_SUPABASE_URL`
   - **anon / public key** → `VITE_SUPABASE_ANON_KEY`
   - **service_role / secret key** → `SUPABASE_SERVICE_ROLE_KEY`

### 3. Run database migration

1. In Supabase dashboard → **SQL Editor**
2. Paste the contents of `supabase/migration.sql`
3. Click **Run**

### 4. Create storage bucket

1. **Storage** → **New Bucket** → name: `cvs`, public: off

### 5. Configure environment

```bash
cp .env.example .env.local
# Fill in all values
```

### 6. Run

```bash
npm run dev
# Opens at http://localhost:5173
```

Demo mode available on login page — works without any API keys.

### Deploy to Vercel

1. Push to GitHub
2. Import in Vercel dashboard
3. Add all env vars from `.env.local`
4. Deploy — auto-detects Vite + `/api` serverless functions
5. Crons activate automatically from `vercel.json`

## Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start dev server (port 5173) |
| `npm run build` | TypeScript check + Vite production build |
| `npm run preview` | Preview production build locally |
| `npm run lint` | ESLint with TypeScript rules |

## License

MIT
