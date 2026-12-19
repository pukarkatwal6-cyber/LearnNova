-- Local rehearsal only. Never included in the staging installer.
-- Each cohort gets a separate edition snapshot. Tenant derives from ln_groups.
create table public.ln_v10_editions (
 id uuid primary key default gen_random_uuid(),
 cohort uuid not null references public.ln_groups(id),
 version text not null check (length(trim(version)) between 1 and 80),
 state text not null default 'draft' check (state in ('draft','review','published','retired')),
 unique(cohort,version)
);
create unique index ln_v10_active on public.ln_v10_editions(cohort) where state='published';
create table public.ln_v10_lessons (
 edition uuid references public.ln_v10_editions(id),
 logical_id uuid not null,
 title text not null check (length(trim(title)) between 1 and 200),
 primary key (edition,logical_id)
);
alter table public.ln_v10_editions enable row level security;
alter table public.ln_v10_lessons enable row level security;
revoke all on public.ln_v10_editions,public.ln_v10_lessons from public,anon,authenticated;
grant select on public.ln_v10_editions,public.ln_v10_lessons to authenticated;
create policy scoped_edition on public.ln_v10_editions for select to authenticated using (
 public.ln_account() and (
 public.ln_staff(cohort) or (
 state='published' and public.ln_role()='student' and exists(
 select 1 from public.ln_members m where m.cohort=ln_v10_editions.cohort
 and m.student=auth.uid() and m.status='verified'
 ))));
create policy scoped_lesson on public.ln_v10_lessons for select to authenticated using (
 exists(select 1 from public.ln_v10_editions e where e.id=ln_v10_lessons.edition)
);
