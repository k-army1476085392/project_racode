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

-- 달력에 쓰는 시작일과 마감일 (이미 표가 있으면 칸만 더합니다)
alter table public.projects
  add column if not exists start_date date,
  add column if not exists due_date date;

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

-- ---------------------------------------------------------------------------
-- 마감 알림
-- ---------------------------------------------------------------------------

-- 이 프로젝트만 따로 정한 알림 날 (null 이면 기본 설정, 빈 목록이면 알리지 않음)
alter table public.projects add column if not exists remind_days integer[];

-- 기본 설정: 마감 며칠 전에, 몇 시에 알릴지
create table if not exists public.reminder_settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  days integer[] not null default '{30,7,1}',
  hour integer not null default 9 check (hour between 0 and 23),
  updated_at timestamptz not null default now()
);

-- 알림을 켠 기기
create table if not exists public.push_subscriptions (
  endpoint text primary key check (endpoint like 'https://%'),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);

create index if not exists push_subscriptions_user_id_idx on public.push_subscriptions (user_id);

-- 이미 보낸 알림 (같은 알림을 두 번 보내지 않으려고 적어 둠). 서버만 씁니다.
create table if not exists public.sent_reminders (
  project_id uuid not null references public.projects (id) on delete cascade,
  due_date date not null,
  days integer not null,
  sent_at timestamptz not null default now(),
  primary key (project_id, due_date, days)
);

-- 알림을 보낼 때 쓰는 열쇠 한 쌍. 서버만 씁니다.
create table if not exists public.push_keys (
  id boolean primary key default true check (id),
  public_key text not null,
  private_key text not null
);

alter table public.reminder_settings enable row level security;
alter table public.push_subscriptions enable row level security;

-- 서버만 쓰는 두 표는 규칙도 허락도 없으므로, 로그인한 사용자도 볼 수 없습니다.
alter table public.sent_reminders enable row level security;
alter table public.push_keys enable row level security;
revoke all on public.sent_reminders, public.push_keys from anon, authenticated;

drop policy if exists "reminder_settings_own" on public.reminder_settings;
create policy "reminder_settings_own" on public.reminder_settings
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "push_subscriptions_own" on public.push_subscriptions;
create policy "push_subscriptions_own" on public.push_subscriptions
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete
  on public.reminder_settings, public.push_subscriptions to authenticated;

-- 알림을 보내는 서버(service_role)가 쓰는 표들
grant select on public.projects, public.reminder_settings to service_role;
grant select, delete on public.push_subscriptions to service_role;
grant select, insert, delete on public.sent_reminders to service_role;
grant select, insert on public.push_keys to service_role;

-- ---------------------------------------------------------------------------
-- 로그인한 사용자가 앱에서 이 표들을 쓸 수 있게 허락합니다.
-- (새 Supabase 프로젝트는 이 줄이 없으면 permission denied 오류가 납니다. 누구 기록을 볼 수 있는지는 위 규칙이 정합니다.)
-- ---------------------------------------------------------------------------

grant select, insert, update, delete
  on public.projects, public.notes, public.links to authenticated;

-- 바뀐 표를 앱이 바로 알아보게 합니다.
notify pgrst, 'reload schema';
