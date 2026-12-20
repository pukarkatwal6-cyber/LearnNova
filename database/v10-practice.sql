-- Personal supplementary evidence only. Never use for credit or course grades.
begin;
create table public.ln_practice_events (
 student uuid not null references auth.users on delete cascade,
 id uuid not null,
 subject text not null check(subject ~ '^[a-z0-9_-]{1,64}$'),
 revision int not null default 1 check(revision=1),
 family int not null check(family between 0 and 10000),
 level text not null check(level in ('guided','challenge')),
 seed int not null check(seed>=0),
 result text not null check(result in ('reflection','correct','choice','misconception','format','calculation')),
 occurred timestamptz not null check(isfinite(occurred)),
 primary key(student,id)
);
create index ln_personal_history on public.ln_practice_events(student,subject,revision,id);
alter table public.ln_practice_events enable row level security;
revoke all on public.ln_practice_events from public,anon,authenticated;
grant select,insert on public.ln_practice_events to authenticated;
create policy personal_history on public.ln_practice_events for select to authenticated
 using(public.ln_account() and student=auth.uid());
create policy personal_attempt on public.ln_practice_events for insert to authenticated
 with check(public.ln_account() and student=auth.uid());
-- Reconstruct per-concept estimates from the latest outcome for each exercise.
-- No independently mutable aggregates or formal grades.
create function public.ln_practice_summary() returns table(
 subject text,revision int,family int,level text,attempts bigint,solved bigint,
 missed int[],practice_accuracy numeric,review_at timestamptz,recommendation text
) language sql stable security invoker set search_path='' as $$
 with ranked as (
  select e.*,row_number() over(partition by e.subject,e.revision,e.family,e.level,e.seed
    order by e.occurred desc,e.id asc) as position
  from public.ln_practice_events e where e.student=auth.uid()
 ), stats as (
  select r.subject,r.revision,r.family,r.level,count(*) as attempts,
   count(*) filter(where position=1 and result='correct') as solved,
   count(*) filter(where position=1 and result<>'reflection') as graded,
   array_agg(seed order by occurred desc) filter(where position=1 and result not in ('correct','reflection')) as missed,
   max(occurred) as last_time
  from ranked r group by r.subject,r.revision,r.family,r.level
 )
 select s.subject,s.revision,s.family,s.level,s.attempts,s.solved,coalesce(s.missed,'{}'::int[]),
  s.solved::numeric/nullif(s.graded,0),
  s.last_time+case when s.missed is not null then interval '24 hours'
   when s.solved>=3 then interval '168 hours' else interval '72 hours' end,
  case when s.missed is not null then 'retry' when s.graded=0 then 'self-review'
   when s.solved>=3 then 'transfer' else 'practice' end
 from stats s
$$;
revoke all on function public.ln_practice_summary() from public,anon;
grant execute on function public.ln_practice_summary() to authenticated;
commit;
