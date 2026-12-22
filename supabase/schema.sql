-- Supabase 대시보드 > SQL Editor 에 붙여넣고 한 번 실행하세요.
-- 로그인한 사용자가 자기 프로젝트만 읽고 쓸 수 있도록 설정합니다.

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null,
  status text not null default 'planned'
    check (status in ('planned', 'active', 'on_hold', 'done')),
  priority text not null default 'medium'
    check (priority in ('high', 'medium', 'low')),
  tags text[] not null default '{}',
  progress integer not null default 0 check (progress between 0 and 100),
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists projects_user_id_idx on public.projects (user_id);

alter table public.projects enable row level security;

drop policy if exists "projects_select_own" on public.projects;
create policy "projects_select_own" on public.projects
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "projects_insert_own" on public.projects;
create policy "projects_insert_own" on public.projects
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "projects_update_own" on public.projects;
create policy "projects_update_own" on public.projects
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "projects_delete_own" on public.projects;
create policy "projects_delete_own" on public.projects
  for delete to authenticated using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- 엔지니어링 노트와 참고 자료
-- 프로젝트를 지우면 노트와 참고 자료는 남고, 프로젝트와의 묶음만 풀립니다.
-- ---------------------------------------------------------------------------

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  kind text not null default 'learned'
    check (kind in ('learned', 'log', 'issue')),
  title text not null,
  body text not null default '',
  date date not null default current_date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notes_user_id_idx on public.notes (user_id);
create index if not exists notes_project_id_idx on public.notes (project_id);

alter table public.notes enable row level security;

drop policy if exists "notes_select_own" on public.notes;
create policy "notes_select_own" on public.notes
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "notes_insert_own" on public.notes;
create policy "notes_insert_own" on public.notes
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "notes_update_own" on public.notes;
create policy "notes_update_own" on public.notes
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "notes_delete_own" on public.notes;
create policy "notes_delete_own" on public.notes
  for delete to authenticated using (user_id = auth.uid());

create table if not exists public.links (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  project_id uuid references public.projects (id) on delete set null,
  title text not null,
  url text not null check (url ~* '^https?://'),
  memo text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists links_user_id_idx on public.links (user_id);
create index if not exists links_project_id_idx on public.links (project_id);

alter table public.links enable row level security;

drop policy if exists "links_select_own" on public.links;
create policy "links_select_own" on public.links
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "links_insert_own" on public.links;
create policy "links_insert_own" on public.links
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists "links_update_own" on public.links;
create policy "links_update_own" on public.links
  for update to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "links_delete_own" on public.links;
create policy "links_delete_own" on public.links
  for delete to authenticated using (user_id = auth.uid());
