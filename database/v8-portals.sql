-- Apply once after v8.sql and v8-admin.sql, before enabling the new frontend.
begin;
alter policy manage on public.ln_roles
 using (user_id<>auth.uid() and public.ln_role()='super_admin')
 with check (user_id<>auth.uid() and public.ln_role()='super_admin');

-- Never fall back to a privileged role when a staff record lacks a scope.
create function public.ln_portal_role() returns text language plpgsql stable security invoker set search_path='' as $$
declare verified text;
begin
 if not public.ln_account() then raise insufficient_privilege; end if;
 verified:=public.ln_role();
 if verified in ('admin','teacher') and not exists(select from public.ln_roles
   where user_id=auth.uid() and institution is not null) then raise insufficient_privilege; end if;
 return verified;
end $$;

-- Report counts run as the caller, subject to the same group policies as the UI.
create function public.ln_report(portal text) returns jsonb language plpgsql stable security invoker set search_path='' as $$
declare verified text:=public.ln_portal_role();
begin
 if not coalesce((portal='super-admin' and verified='super_admin')
   or (portal='admin' and verified in ('admin','teacher')),false)
 then raise insufficient_privilege; end if;
 return jsonb_build_object('role',verified,
   'Groups',(select count(*) from public.ln_groups),
   'Students',(select count(distinct student) from public.ln_members),
   'Pending',(select count(*) from public.ln_members where status='pending'),
   'Verified',(select count(*) from public.ln_members where status='verified'),
   'Suspended',(select count(*) from public.ln_members where status='suspended'),
   'Rejected',(select count(*) from public.ln_members where status='rejected'),
   'Subjects',(select count(*) from public.ln_subjects),
   'Materials',(select count(*) from public.ln_resources));
end $$;

create function public.ln_directory(search_term text default '') returns table(account_id uuid,address text,access_role text)
 language plpgsql stable security definer set search_path='' as $$
begin
 if not public.ln_account() or public.ln_role()<>'super_admin' then raise insufficient_privilege; end if;
 return query select u.id,u.email::text,coalesce(r.role,'student') from auth.users u
 left join public.ln_roles r on u.id=r.user_id
 where u.deleted_at is null and not coalesce(u.is_anonymous,false)
 and (strpos(lower(coalesce(u.email,'')),lower(trim(search_term)))>0 or u.id::text=trim(search_term))
 order by u.email,u.id limit 100;
end $$;

alter table public.ln_settings add column enrollment_open boolean not null default true;
grant update(enrollment_open) on public.ln_settings to authenticated;
create function public.ln_enrolling() returns boolean language sql stable security definer set search_path='' as $$
 select public.ln_account() and enrollment_open from public.ln_settings where singleton
$$;
create policy enrollment_switch on public.ln_members as restrictive for insert to authenticated
 with check(public.ln_enrolling());

create table public.ln_announcements(
 id uuid primary key default gen_random_uuid(),
 cohort uuid not null references public.ln_groups,
 author uuid not null default auth.uid(),
 body text not null check(length(trim(body)) between 1 and 2000),
 published timestamptz not null default now());
alter table public.ln_announcements enable row level security;
revoke all on public.ln_announcements from public,anon,authenticated;
grant select,delete,insert(cohort,body) on public.ln_announcements to authenticated;
create policy read_news on public.ln_announcements for select to authenticated using(
 public.ln_account() and (public.ln_staff(cohort) or exists(select from public.ln_members m
 where m.cohort=ln_announcements.cohort and m.student=auth.uid() and m.status='verified')));
create policy publish_news on public.ln_announcements for insert to authenticated
 with check(public.ln_account() and public.ln_staff(cohort) and author=auth.uid());
create policy withdraw_news on public.ln_announcements for delete to authenticated
 using(public.ln_account() and public.ln_staff(cohort));
create trigger audit after insert or delete on public.ln_announcements for each row execute function public.ln_log();
revoke execute on function public.ln_portal_role(), public.ln_report(text), public.ln_directory(text), public.ln_enrolling() from public,anon;
grant execute on function public.ln_portal_role(), public.ln_report(text), public.ln_directory(text), public.ln_enrolling() to authenticated;
commit;
