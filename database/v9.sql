begin;
-- Supabase anonymous sessions also use the authenticated database role.
create policy require_account on public.student_progress as restrictive
 for all to authenticated using(public.ln_account()) with check(public.ln_account());
revoke execute on function public.ln_log(),public.ln_unassign() from authenticated;
alter table public.ln_institutions add column campus_photo text
 check (length(campus_photo)<=2048 and campus_photo ~ '^https://[^[:space:]]+$');
grant update(campus_photo) on public.ln_institutions to authenticated;
create policy platform_photo on public.ln_institutions for update
 using(public.ln_role()='super_admin') with check(public.ln_role()='super_admin');

create function public.ln_my_campuses() returns table(name text,campus_photo text)
language sql stable security definer set search_path='' as $$
 select i.name,i.campus_photo from public.ln_institutions i
 where public.ln_account() and (
   (public.ln_role()='student' and exists (
     select 1 from public.ln_members m join public.ln_groups g on g.id=m.cohort
     where m.student=auth.uid() and m.status='verified' and g.institution=i.name))
   or exists (select 1 from public.ln_roles r where r.user_id=auth.uid()
     and r.role in ('teacher','admin') and r.institution=i.name))
 order by i.name
$$;
revoke all on function public.ln_my_campuses() from public,anon;
grant execute on function public.ln_my_campuses() to authenticated;
commit;
