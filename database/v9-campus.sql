-- Incremental migration after v9.sql. Existing program/semester foreign key stays in force.
begin;
alter table public.ln_groups drop constraint ln_groups_program_check;
alter table public.ln_institutions drop constraint ln_institutions_campus_photo_check,
 add constraint ln_institutions_campus_photo_check check (
   (length(campus_photo)<=2048 and campus_photo ~ '^https://[^[:space:]]+$')
   or campus_photo ~ '^campus/[0-9a-f-]{36}[.](jpg|png|webp)$');
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('ln-campus','ln-campus',false,5242880,array['image/jpeg','image/png','image/webp']);
create function public.ln_photo_admin() returns boolean language sql stable security invoker set search_path='' as $$
 select public.ln_account() and public.ln_role()='super_admin'
$$;
create function public.ln_photo_visible(path text) returns boolean language sql stable security invoker set search_path='' as $$
 select public.ln_photo_admin() or exists(select from public.ln_my_campuses() c where c.campus_photo=path)
$$;
revoke execute on function public.ln_photo_admin(),public.ln_photo_visible(text) from public,anon;
grant execute on function public.ln_photo_admin(),public.ln_photo_visible(text) to authenticated;
create policy campus_private on storage.objects as restrictive for all to anon
 using(bucket_id<>'ln-campus') with check(bucket_id<>'ln-campus');
create policy campus_read on storage.objects for select to authenticated
 using(bucket_id='ln-campus' and public.ln_photo_visible(name));
create policy campus_read_limit on storage.objects as restrictive for select to authenticated
 using(bucket_id<>'ln-campus' or public.ln_photo_visible(name));
create policy campus_insert on storage.objects for insert to authenticated
 with check(bucket_id='ln-campus' and public.ln_photo_admin());
create policy campus_insert_limit on storage.objects as restrictive for insert to authenticated
 with check(bucket_id<>'ln-campus' or (public.ln_photo_admin() and name ~ '^campus/[0-9a-f-]{36}[.](jpg|png|webp)$'));
create policy campus_immutable on storage.objects as restrictive for update to authenticated
 using(bucket_id<>'ln-campus') with check(bucket_id<>'ln-campus');
create policy campus_delete on storage.objects for delete to authenticated
 using(bucket_id='ln-campus' and public.ln_photo_admin());
create policy campus_delete_limit on storage.objects as restrictive for delete to authenticated
 using(bucket_id<>'ln-campus' or (public.ln_photo_admin() and not exists(
  select from public.ln_institutions i where i.campus_photo=storage.objects.name)));
commit;
