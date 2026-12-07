-- ============================================================================
-- FE Track — Frontend Developer Work Progress Tracker
-- Supabase PostgreSQL Schema + Storage Bucket Setup
-- Jalankan script ini di Supabase SQL Editor (https://supabase.com/dashboard)
-- ============================================================================

-- 1. Enable UUID extension
create extension if not exists "pgcrypto";

-- ============================================================================
-- TABLE: projects (Master Repo / Project)
-- Menyimpan daftar project & repository agar tidak perlu input ulang di tiap task
-- ============================================================================
create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  project_name text not null,
  repo_name text not null,
  repo_url text not null,
  sandbox_url text,
  live_url text,
  platform_type text check (platform_type in ('web', 'app', 'both')),
  framework text check (framework in ('angular', 'angular_ionic')),
  angular_version text,
  ionic_version text,
  last_pr_number integer,
  description text,
  accent_color text default '#38bdf8',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- TABLE: backend_devs (Daftar PIC Backend Developer)
-- ============================================================================
create table if not exists public.backend_devs (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  created_at timestamptz not null default now()
);

-- ============================================================================
-- TABLE: tasks (Catatan Progres Kerja Frontend)
-- ============================================================================
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects(id) on delete cascade,
  be_dev_id uuid references public.backend_devs(id) on delete set null,
  task_type text not null default 'feature'
    check (task_type in ('feature', 'bugfix', 'ui_fix')),
  title text not null,
  description text,
  figma_url text,
  branch_name text not null,
  pr_url text,
  start_date date not null default current_date,
  end_date date,
  current_stage text not null default 'briefing'
    check (current_stage in ('briefing', 'slicing', 'waiting_be', 'integration', 'sandbox_deploy', 'pr_merge', 'done')),
  is_deployed_sandbox boolean not null default false,
  sandbox_deployed_at date,
  is_merged_main boolean not null default false,
  merged_main_at date,
  screenshots jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ============================================================================
-- TABLE: task_stages (Tanggal & Catatan per Tahap Progres)
-- Contoh:
--   slicing:    start 2026-11-02 -> end 2026-11-05
--   waiting_be: start 2026-11-05 -> end 2026-11-08 (atau status 'skipped' jika BE sudah ready)
-- ============================================================================
create table if not exists public.task_stages (
  id uuid primary key default gen_random_uuid(),
  task_id uuid not null references public.tasks(id) on delete cascade,
  stage_key text not null
    check (stage_key in ('briefing', 'slicing', 'waiting_be', 'integration', 'sandbox_deploy', 'pr_merge')),
  status text not null default 'pending'
    check (status in ('pending', 'in_progress', 'completed', 'skipped')),
  start_date date,
  end_date date,
  notes text,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now(),
  unique(task_id, stage_key)
);

-- ============================================================================
-- INDEXES
-- ============================================================================
create index if not exists idx_tasks_project_id on public.tasks(project_id);
create index if not exists idx_tasks_current_stage on public.tasks(current_stage);
create index if not exists idx_tasks_start_date on public.tasks(start_date desc);
create index if not exists idx_task_stages_task_id on public.task_stages(task_id);

-- ============================================================================
-- AUTO-UPDATE updated_at TRIGGER
-- ============================================================================
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_projects_updated_at on public.projects;
create trigger trg_projects_updated_at
  before update on public.projects
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_tasks_updated_at on public.tasks;
create trigger trg_tasks_updated_at
  before update on public.tasks
  for each row execute function public.handle_updated_at();

drop trigger if exists trg_task_stages_updated_at on public.task_stages;
create trigger trg_task_stages_updated_at
  before update on public.task_stages
  for each row execute function public.handle_updated_at();

-- ============================================================================
-- TABLE GRANTS (Wajib agar role anon & authenticated bisa akses tabel)
-- ============================================================================
grant usage on schema public to anon, authenticated;
grant all on table public.projects to anon, authenticated;
grant all on table public.backend_devs to anon, authenticated;
grant all on table public.tasks to anon, authenticated;
grant all on table public.task_stages to anon, authenticated;

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Mode Personal Tracker (tanpa login): mengizinkan akses anon penuh.
-- Jika nanti ingin menambahkan Supabase Auth, ubah policy menjadi auth.uid().
-- ============================================================================
alter table public.projects enable row level security;
alter table public.backend_devs enable row level security;
alter table public.tasks enable row level security;
alter table public.task_stages enable row level security;

drop policy if exists "Allow all access on projects" on public.projects;
create policy "Allow all access on projects"
  on public.projects for all
  using (true) with check (true);

drop policy if exists "Allow all access on backend_devs" on public.backend_devs;
create policy "Allow all access on backend_devs"
  on public.backend_devs for all
  using (true) with check (true);

drop policy if exists "Allow all access on tasks" on public.tasks;
create policy "Allow all access on tasks"
  on public.tasks for all
  using (true) with check (true);

drop policy if exists "Allow all access on task_stages" on public.task_stages;
create policy "Allow all access on task_stages"
  on public.task_stages for all
  using (true) with check (true);

-- ============================================================================
-- STORAGE BUCKET: task-screenshots (Untuk upload screenshot opsional)
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('task-screenshots', 'task-screenshots', true)
on conflict (id) do nothing;

drop policy if exists "Public read screenshots" on storage.objects;
create policy "Public read screenshots"
  on storage.objects for select
  using (bucket_id = 'task-screenshots');

drop policy if exists "Allow upload screenshots" on storage.objects;
create policy "Allow upload screenshots"
  on storage.objects for insert
  with check (bucket_id = 'task-screenshots');

drop policy if exists "Allow delete screenshots" on storage.objects;
create policy "Allow delete screenshots"
  on storage.objects for delete
  using (bucket_id = 'task-screenshots');
