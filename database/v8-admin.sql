begin;
-- Apply once after database/v8.sql. Legacy staff remain inactive until scoped.
create table public.ln_institutions(name text primary key check(length(trim(name)) between 1 and 100));
create table public.ln_programs(
 institution text references public.ln_institutions, name text check(length(trim(name)) between 1 and 60),
 primary key(institution,name));
create table public.ln_semesters(
 institution text, program text, name text check(length(trim(name)) between 1 and 60),
 primary key(institution,program,name),
 foreign key(institution,program) references public.ln_programs);
insert into public.ln_institutions select distinct institution from public.ln_groups;
insert into public.ln_programs select distinct institution,program from public.ln_groups;
insert into public.ln_semesters select institution,name,'Legacy' from public.ln_programs;
alter table public.ln_groups add column semester text not null default 'Legacy',
 add foreign key(institution,program,semester) references public.ln_semesters,
 drop constraint ln_groups_institution_program_name_key,
 add unique(institution,program,semester,name);
alter table public.ln_groups alter column semester drop default;
alter table public.ln_roles add column institution text references public.ln_institutions,
 add constraint ln_scope check((role='super_admin')=(institution is null)) not valid;
alter table public.ln_members drop constraint ln_members_status_check,
 add check(status in ('pending','verified','rejected','suspended'));
create table public.ln_chapters(
 id uuid primary key default gen_random_uuid(),subject uuid not null references public.ln_subjects,
 name text not null check(length(trim(name)) between 1 and 120),unique(subject,name),unique(subject,id));
alter table public.ln_resources add column chapter uuid,
 add foreign key(subject,chapter) references public.ln_chapters(subject,id);

create function public.ln_admin(i text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.ln_roles where user_id=auth.uid() and
 (role='super_admin' or (role='admin' and institution=i)))
$$;
create or replace function public.ln_staff(g uuid) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select from public.ln_groups x where x.id=g and (public.ln_admin(x.institution)
 or (teacher=auth.uid() and exists(select from public.ln_roles r where r.user_id=auth.uid()
 and r.role='teacher' and r.institution=x.institution))))
$$;
create function public.ln_teacher(t uuid,i text) returns boolean language sql stable security definer set search_path='' as $$
 select public.ln_admin(i) and (t is null or exists(select from public.ln_roles
 where user_id=t and institution=i and role='teacher'))
$$;
alter policy own on public.ln_roles using(user_id=auth.uid() or public.ln_admin(institution));
alter policy manage on public.ln_roles using(user_id<>auth.uid() and
 (public.ln_role()='super_admin' or (role='teacher' and public.ln_admin(institution))))
 with check(user_id<>auth.uid() and (public.ln_role()='super_admin' or (role='teacher' and public.ln_admin(institution))));
grant update(institution) on public.ln_roles to authenticated;
alter policy manage on public.ln_groups using(public.ln_admin(institution))
 with check(public.ln_teacher(teacher,institution));
alter policy browse on public.ln_groups using(public.ln_role()='student' or public.ln_staff(id));
-- Re-granting a former teacher must not restore old assignments.
create function public.ln_unassign() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if old.role='teacher' then
 update public.ln_groups set teacher=null where teacher=old.user_id;
 end if;
 return old;
end $$;
create trigger unassign after delete or update on public.ln_roles for each row execute function public.ln_unassign();

create table public.ln_settings(
 singleton boolean primary key default true check(singleton),
 tutor boolean not null default false, scanner boolean not null default false,
 daily_limit int not null default 20 check(daily_limit between 1 and 500));
insert into public.ln_settings default values;
create table public.ln_usage(
 account uuid, day date, kind text check(kind in ('tutor','scanner')), requests int not null,
 primary key(account,day,kind));
create table public.ln_audit(
 event bigint generated always as identity primary key, occurred timestamptz default clock_timestamp(),
 actor uuid, entity text, operation text, previous jsonb, current_record jsonb);
do $$
declare t text;
begin
 foreach t in array array['ln_institutions','ln_programs','ln_semesters','ln_chapters','ln_settings','ln_usage','ln_audit'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select on public.%I to authenticated',t);
 end loop;
end $$;
grant insert on public.ln_institutions,public.ln_programs,public.ln_semesters,public.ln_chapters to authenticated;
grant update(name) on public.ln_chapters to authenticated;
grant update(tutor,scanner,daily_limit) on public.ln_settings to authenticated;
create policy directory on public.ln_institutions for select using(public.ln_admin(name));
create policy create_institution on public.ln_institutions for insert with check(public.ln_role()='super_admin');
create policy programs on public.ln_programs for all using(public.ln_admin(institution));
create policy terms on public.ln_semesters for all using(public.ln_admin(institution));
create policy read_chapter on public.ln_chapters for select using(exists(select from public.ln_subjects where id=subject));
create policy write_chapter on public.ln_chapters for all using(exists(select from public.ln_subjects where id=subject and public.ln_staff(cohort)));
create policy settings on public.ln_settings for all using(public.ln_role()='super_admin');
create policy usage_report on public.ln_usage for select using(public.ln_role()='super_admin');
create policy audit_report on public.ln_audit for select using(public.ln_role()='super_admin');

create function public.ln_log() returns trigger language plpgsql security definer set search_path='' as $$
begin
 insert into public.ln_audit(actor,entity,operation,previous,current_record)
 values(auth.uid(),tg_table_name,tg_op,
 to_jsonb(old)-'registration'-'transcript',to_jsonb(new)-'registration'-'transcript');
 return null;
end $$;
do $$
declare t text;
begin
 foreach t in array array['ln_roles','ln_institutions','ln_programs','ln_semesters','ln_groups','ln_members','ln_subjects','ln_chapters','ln_resources','ln_settings'] loop
 execute format('create trigger audit after insert or update or delete on public.%I for each row execute function public.ln_log()',t);
 end loop;
end $$;

-- Supabase anonymous sign-ins also use the authenticated database role.
create function public.ln_account() returns boolean language sql stable set search_path='' as $$
 select auth.uid() is not null and not coalesce((auth.jwt()->>'is_anonymous')::boolean,false)
$$;
revoke execute on function public.ln_account() from public,anon;
grant execute on function public.ln_account() to authenticated;
do $$
declare t text;
begin
 foreach t in array array['ln_roles','ln_groups','ln_members','ln_subjects','ln_resources','ln_institutions','ln_programs','ln_semesters','ln_chapters','ln_settings','ln_usage','ln_audit'] loop
 execute format('create policy require_account on public.%I as restrictive for all to authenticated using(public.ln_account()) with check(public.ln_account())',t);
 end loop;
end $$;
-- Existing permissive Storage policies must not grant access to this bucket.
create policy ln_no_guests on storage.objects as restrictive for all to anon
 using(bucket_id<>'ln-v8') with check(bucket_id<>'ln-v8');
create policy ln_read_guard on storage.objects as restrictive for select to authenticated
 using(bucket_id<>'ln-v8' or exists(select from public.ln_resources r
 where r.subject::text||'/'||r.id::text=storage.objects.name));
create policy ln_insert_guard on storage.objects as restrictive for insert to authenticated
 with check(bucket_id<>'ln-v8' or exists(select from public.ln_resources r
 join public.ln_subjects s on r.subject=s.id where r.subject::text||'/'||r.id::text=storage.objects.name
 and r.owner_id=auth.uid() and public.ln_staff(s.cohort)));
create policy ln_update_guard on storage.objects as restrictive for update to authenticated
 using(bucket_id<>'ln-v8') with check(bucket_id<>'ln-v8');
create policy ln_delete_guard on storage.objects as restrictive for delete to authenticated
 using(bucket_id<>'ln-v8');

-- Atomic daily reservations per account and feature. No keys or prompts stored.
create function public.ln_reserve(feature text, material uuid default null) returns boolean
 language plpgsql security definer set search_path='' as $$
declare cap int; u uuid:=auth.uid(); d date:=(now() at time zone 'UTC')::date;
begin
 if not public.ln_account() then return false; end if;
 if feature='scanner' then
  if not exists(select from public.ln_resources r join public.ln_subjects s on s.id=r.subject
    where r.id=material and r.owner_id=u and public.ln_staff(s.cohort)) then return false; end if;
 elsif feature='tutor' then
  if material is null then
   if not (public.ln_role()='super_admin' or exists(select from public.ln_roles where user_id=u and role='admin' and institution is not null)
    or exists(select from public.ln_groups g where public.ln_staff(g.id))
    or exists(select from public.ln_members where student=u and status='verified')) then return false; end if;
  elsif not exists(select from public.ln_resources r join public.ln_subjects s on r.subject=s.id
    where r.id=material and (public.ln_staff(s.cohort) or exists(select from public.ln_members m
      where m.student=u and m.cohort=s.cohort and m.status='verified'))) then return false; end if;
 else return false;
 end if;
 select daily_limit into cap from public.ln_settings where case when feature='scanner' then scanner else tutor end;
 if cap is null then return false; end if;
 insert into public.ln_usage as usage(account,day,kind,requests) values(u,d,feature,1)
 on conflict(account,day,kind) do update set requests=usage.requests+1 where usage.requests<cap;
 return found;
end $$;
revoke execute on function public.ln_reserve(text,uuid),public.ln_teacher(uuid,text),public.ln_admin(text),public.ln_staff(uuid),public.ln_role(),public.ln_log(),public.ln_unassign() from public,anon;
grant execute on function public.ln_reserve(text,uuid),public.ln_teacher(uuid,text),public.ln_admin(text),public.ln_staff(uuid),public.ln_role() to authenticated;
commit;
