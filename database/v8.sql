begin;
create table public.ln_roles (
 user_id uuid primary key references auth.users on delete cascade,
 role text not null check(role in ('teacher','admin','super_admin'))
);
create table public.ln_groups (
 id uuid primary key default gen_random_uuid(),
 institution text not null, program text not null default 'BIT' check(program='BIT'),
 name text not null, teacher uuid references auth.users,
 unique(institution,program,name)
);
create table public.ln_members (
 student uuid references auth.users on delete cascade,
 cohort uuid references public.ln_groups,
 registration text not null check(length(trim(registration)) between 1 and 80),
 status text not null default 'pending' check(status in ('pending','verified','rejected')),
 primary key(student,cohort)
);
create unique index ln_verified on public.ln_members(cohort,lower(trim(registration))) where status='verified';
create table public.ln_subjects (
 id uuid primary key default gen_random_uuid(), cohort uuid not null references public.ln_groups,
 name text not null, unique(cohort,name)
);
create table public.ln_resources (
 id uuid primary key default gen_random_uuid(), subject uuid not null references public.ln_subjects,
 title text not null, owner_id uuid not null default auth.uid() references auth.users,
 category text, transcript text
);
create function public.ln_role() returns text language sql stable security definer set search_path='' as $$
 select coalesce((select role from public.ln_roles where user_id=auth.uid()),'student')
$$;
create function public.ln_staff(g uuid) returns boolean language sql stable security definer set search_path='' as $$
 select public.ln_role() in ('admin','super_admin') or
 (public.ln_role()='teacher' and exists(select from public.ln_groups where id=g and teacher=auth.uid()))
$$;
do $$
declare t text;
begin
 foreach t in array array['ln_roles','ln_groups','ln_members','ln_subjects','ln_resources'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant select,insert on public.%I to authenticated',t);
 end loop;
end $$;
grant update(role),delete on public.ln_roles to authenticated;
grant update(name,teacher) on public.ln_groups to authenticated;
grant update(status) on public.ln_members to authenticated;
grant update(name) on public.ln_subjects to authenticated;
grant update(category,transcript),delete on public.ln_resources to authenticated;
create policy own on public.ln_roles for select using(user_id=auth.uid() or public.ln_role() in ('admin','super_admin'));
create policy manage on public.ln_roles for all using(public.ln_role()='super_admin' and user_id<>auth.uid()) with check(public.ln_role()='super_admin' and user_id<>auth.uid());
create policy browse on public.ln_groups for select to authenticated using(true);
create policy manage on public.ln_groups for all using(public.ln_role() in ('admin','super_admin'));
create policy roster on public.ln_members for select using(student=auth.uid() or public.ln_staff(cohort));
create policy apply on public.ln_members for insert with check(student=auth.uid() and status='pending' and public.ln_role()='student');
create policy verify on public.ln_members for update using(public.ln_staff(cohort) and student<>auth.uid());
create policy study on public.ln_subjects for select using(exists(select from public.ln_members where cohort=ln_subjects.cohort and student=auth.uid() and status='verified'));
create policy manage on public.ln_subjects for all using(public.ln_staff(cohort));
create policy study on public.ln_resources for select using(exists(select from public.ln_subjects where id=subject));
create policy manage on public.ln_resources for all using(exists(select from public.ln_subjects where id=subject and public.ln_staff(cohort))) with check(owner_id=auth.uid() and exists(select from public.ln_subjects where id=subject and public.ln_staff(cohort)));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('ln-v8','ln-v8',false,10485760,array['application/pdf','image/jpeg','image/png']);
create policy ln_download on storage.objects for select to authenticated using(bucket_id='ln-v8' and exists(select from public.ln_resources r where r.id::text=storage.objects.name));
create policy ln_upload on storage.objects for insert to authenticated with check(bucket_id='ln-v8' and exists(select from public.ln_resources r join public.ln_subjects s on s.id=r.subject where r.id::text=storage.objects.name and r.owner_id=auth.uid() and public.ln_staff(s.cohort)));
commit;
