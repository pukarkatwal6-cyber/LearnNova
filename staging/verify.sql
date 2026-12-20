-- Staging only. Run as project owner before enabling AI or changing fixtures.
-- Simulates claims to test PostgreSQL policy results. Does not sign in to Auth.
begin read only;
set local search_path=public,pg_catalog;
do $$
begin
 if (select count(*) from auth.users)<>4
    or (select count(*) from auth.users where email in
      ('lnv8-owner@example.com','lnv8-teacher@example.com','lnv8-admin@example.com','lnv8-student@example.com'))<>4
    or (select count(*) from pg_tables where schemaname='public' and rowsecurity
        and (tablename like 'ln\_%' or tablename='student_progress'))<>14
    or not exists(select from storage.buckets where id='ln-v8' and public=false)
    or not exists(select from ln_settings where not tutor and not scanner and platform_daily_limit=100)
    or has_function_privilege('anon','public.ln_reserve(text,uuid)','execute')
    or has_function_privilege('authenticated','public.ln_reserve_account(text,uuid)','execute')
 then raise exception 'Unexpected staging configuration'; end if;
 perform set_config('demo.owner',(select id::text from auth.users where email='lnv8-owner@example.com'),true);
 perform set_config('demo.admin',(select id::text from auth.users where email='lnv8-admin@example.com'),true);
 perform set_config('demo.teacher',(select id::text from auth.users where email='lnv8-teacher@example.com'),true);
 perform set_config('demo.student',(select id::text from auth.users where email='lnv8-student@example.com'),true);
end $$;
set local role authenticated;
do $$
declare item record; uid text;
begin
 for item in select * from (values
   ('owner','super_admin',3,2),('admin','admin',2,1),('teacher','teacher',1,1),('student','student',3,1)
 ) as checks(identity_name,expected,groups_visible,subjects_visible)
 loop
  uid:=current_setting('demo.'||item.identity_name);
  perform set_config('request.jwt.claim.sub',uid,true);
  perform set_config('request.jwt.claims',json_build_object('sub',uid,'role','authenticated','is_anonymous',false)::text,true);
  if ln_portal_role() is distinct from item.expected
    or (select count(*) from ln_groups)<>item.groups_visible
    or (select count(*) from ln_subjects)<>item.subjects_visible
    or (select count(*) from student_progress)<>(case when item.expected='student' then 1 else 0 end)
    or (item.expected<>'super_admin' and exists(select from ln_audit))
  then raise exception 'Unexpected visibility for %',item.expected; end if;
 end loop;
end $$;
select 'PASS - four staging policy scopes' as result;
rollback;
