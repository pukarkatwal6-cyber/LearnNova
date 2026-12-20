-- Apply once after v8-portals.sql. Existing records stay in place.
begin;
-- Staff may have older memberships. Keep those rows for a future return to
-- student status, but do not mix them into staff reports and file access.
alter policy roster on public.ln_members
 using ((student=auth.uid() and public.ln_role()='student') or public.ln_staff(cohort));

alter table public.ln_settings add column platform_daily_limit int not null default 100
 check(platform_daily_limit between 1 and 100000);
grant update(platform_daily_limit) on public.ln_settings to authenticated;
create index ln_usage_day on public.ln_usage(day);

-- Keep the original per-account atomic reservation private. Serialize the
-- global check on the singleton row before reading current usage.
alter function public.ln_reserve(text,uuid) rename to ln_reserve_account;
revoke all on function public.ln_reserve_account(text,uuid) from public,anon,authenticated;
create function public.ln_reserve(feature text, material uuid default null) returns boolean
 language plpgsql security definer set search_path='' as $$
declare cap int; caller text;
begin
 if not public.ln_account() or feature is null or feature not in ('scanner','tutor') then return false; end if;
 caller := public.ln_role();
 if caller <> 'student' and feature='tutor' then
  if material is not null and not exists(
    select from public.ln_resources r join public.ln_subjects s on r.subject=s.id
    where r.id=material and public.ln_staff(s.cohort)) then return false; end if;
  if material is null and caller='teacher' and not exists(
    select from public.ln_groups g where public.ln_staff(g.id)) then return false; end if;
  if caller='admin' and not exists(select from public.ln_roles where user_id=auth.uid()
    and institution is not null) then return false; end if;
 end if;
 select platform_daily_limit into cap from public.ln_settings
  where singleton and (case when feature='scanner' then scanner else tutor end) for update;
 if cap is null or (select coalesce(sum(requests),0) from public.ln_usage
    where day=(now() at time zone 'UTC')::date)>=cap then return false; end if;
 return public.ln_reserve_account(feature,material);
end $$;
revoke execute on function public.ln_reserve(text,uuid) from public,anon;
grant execute on function public.ln_reserve(text,uuid) to authenticated;
commit;
