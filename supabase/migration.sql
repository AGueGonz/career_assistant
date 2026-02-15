-- Career Assistant Database Schema
-- Run this in Supabase SQL Editor

-- 1. Profiles table (extends auth.users)
create table public.profiles (
  id uuid references auth.users on delete cascade primary key,
  full_name text,
  title text,
  experience_years integer,
  desired_field text,
  preferred_locations text[] default '{}',
  remote_preference text default 'flexible' check (remote_preference in ('remote_only', 'hybrid', 'onsite', 'flexible')),
  preferred_stack text[] default '{}',
  seniority_level text default 'mid' check (seniority_level in ('junior', 'mid', 'senior', 'staff', 'principal')),
  desired_salary_min integer,
  desired_salary_max integer,
  preferred_company_sizes text[] default '{}',
  preferred_industries text[] default '{}',
  cv_url text,
  cv_parsed_data jsonb,
  profile_completeness integer default 0,
  onboarding_completed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 2. Chat messages table
create table public.chat_messages (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles on delete cascade not null,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  metadata jsonb,
  created_at timestamptz default now()
);

-- 3. Job searches cache
create table public.job_searches (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles on delete cascade not null,
  query_params jsonb not null,
  results jsonb not null,
  created_at timestamptz default now(),
  expires_at timestamptz not null
);

-- 4. Matched jobs
create table public.matched_jobs (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles on delete cascade not null,
  external_job_id text not null,
  title text not null,
  company text not null,
  location text,
  salary_min integer,
  salary_max integer,
  salary_text text,
  job_type text,
  career_score integer not null,
  personal_score integer not null,
  match_percent integer not null,
  career_explanation text,
  personal_explanation text,
  requirements jsonb default '[]',
  tech_stack text[] default '{}',
  description text,
  benefits text[] default '{}',
  apply_url text,
  posted_date text,
  is_bookmarked boolean default false,
  is_dismissed boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique(user_id, external_job_id)
);

-- 5. Tracked companies
create table public.tracked_companies (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles on delete cascade not null,
  company_name text not null,
  careers_page_url text,
  last_content_hash text,
  last_checked_at timestamptz,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 6. Company alerts
create table public.company_alerts (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles on delete cascade not null,
  tracked_company_id uuid references public.tracked_companies on delete cascade not null,
  job_title text not null,
  job_url text,
  match_score integer,
  notified boolean default false,
  created_at timestamptz default now()
);

-- 7. Notification preferences
create table public.notification_preferences (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles on delete cascade unique not null,
  email_enabled boolean default true,
  email_frequency text default 'weekly' check (email_frequency in ('daily', 'weekly', 'biweekly', 'monthly')),
  min_match_score integer default 70,
  brand_alerts_email boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- 8. Email digests
create table public.email_digests (
  id uuid default gen_random_uuid() primary key,
  user_id uuid references public.profiles on delete cascade not null,
  jobs_included jsonb not null,
  sent_at timestamptz default now()
);

-- Row Level Security
alter table public.profiles enable row level security;
alter table public.chat_messages enable row level security;
alter table public.job_searches enable row level security;
alter table public.matched_jobs enable row level security;
alter table public.tracked_companies enable row level security;
alter table public.company_alerts enable row level security;
alter table public.notification_preferences enable row level security;
alter table public.email_digests enable row level security;

-- RLS Policies
create policy "Users can view own profile" on public.profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on public.profiles for update using (auth.uid() = id);
create policy "Users can insert own profile" on public.profiles for insert with check (auth.uid() = id);

create policy "Users can view own chat messages" on public.chat_messages for select using (auth.uid() = user_id);
create policy "Users can insert own chat messages" on public.chat_messages for insert with check (auth.uid() = user_id);

create policy "Users can view own job searches" on public.job_searches for select using (auth.uid() = user_id);
create policy "Users can insert own job searches" on public.job_searches for insert with check (auth.uid() = user_id);

create policy "Users can view own matched jobs" on public.matched_jobs for select using (auth.uid() = user_id);
create policy "Users can insert own matched jobs" on public.matched_jobs for insert with check (auth.uid() = user_id);
create policy "Users can update own matched jobs" on public.matched_jobs for update using (auth.uid() = user_id);

create policy "Users can view own tracked companies" on public.tracked_companies for select using (auth.uid() = user_id);
create policy "Users can insert own tracked companies" on public.tracked_companies for insert with check (auth.uid() = user_id);
create policy "Users can update own tracked companies" on public.tracked_companies for update using (auth.uid() = user_id);
create policy "Users can delete own tracked companies" on public.tracked_companies for delete using (auth.uid() = user_id);

create policy "Users can view own company alerts" on public.company_alerts for select using (auth.uid() = user_id);

create policy "Users can view own notification prefs" on public.notification_preferences for select using (auth.uid() = user_id);
create policy "Users can update own notification prefs" on public.notification_preferences for update using (auth.uid() = user_id);
create policy "Users can insert own notification prefs" on public.notification_preferences for insert with check (auth.uid() = user_id);

create policy "Users can view own email digests" on public.email_digests for select using (auth.uid() = user_id);

-- Trigger: auto-create profile + notification preferences on signup
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id)
  values (new.id);
  insert into public.notification_preferences (user_id)
  values (new.id);
  return new;
end;
$$ language plpgsql security definer;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Indexes
create index idx_chat_messages_user on public.chat_messages(user_id, created_at desc);
create index idx_matched_jobs_user on public.matched_jobs(user_id, match_percent desc);
create index idx_matched_jobs_bookmark on public.matched_jobs(user_id, is_bookmarked) where is_bookmarked = true;
create index idx_job_searches_expiry on public.job_searches(expires_at);
create index idx_tracked_companies_user on public.tracked_companies(user_id, is_active) where is_active = true;
create index idx_company_alerts_user on public.company_alerts(user_id, notified) where notified = false;

-- Storage bucket for CVs (run this in Supabase dashboard > Storage)
-- Create bucket named 'cvs' with:
--   - Public: false
--   - File size limit: 10MB
--   - Allowed mime types: application/pdf
-- Then add this RLS policy:
-- create policy "Users can upload own CV" on storage.objects for insert with check (bucket_id = 'cvs' and auth.uid()::text = (storage.foldername(name))[1]);
-- create policy "Users can read own CV" on storage.objects for select using (bucket_id = 'cvs' and auth.uid()::text = (storage.foldername(name))[1]);
-- create policy "Users can delete own CV" on storage.objects for delete using (bucket_id = 'cvs' and auth.uid()::text = (storage.foldername(name))[1]);

-- Updated_at trigger
create or replace function public.update_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_updated_at before update on public.profiles for each row execute function public.update_updated_at();
create trigger set_updated_at before update on public.matched_jobs for each row execute function public.update_updated_at();
create trigger set_updated_at before update on public.notification_preferences for each row execute function public.update_updated_at();
