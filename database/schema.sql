-- Already executed? No need to repeat. Run in your own Supabase SQL Editor.
begin;
create table if not exists public.student_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  progress jsonb not null default '{}'::jsonb check (jsonb_typeof(progress)='object'),
  updated_at timestamptz not null default now()
);
alter table public.student_progress enable row level security;
revoke all on public.student_progress from public, anon, authenticated;
grant select, insert, update on public.student_progress to authenticated;
drop policy if exists "Students manage own progress" on public.student_progress;
create policy "Students manage own progress"
on public.student_progress for all to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);
commit;
