begin isolation level repeatable read read only;
set local statement_timeout='20s';
set local lock_timeout='3s';
set local row_security=off;
with checks as (
select
 current_setting('transaction_read_only')='on' as read_only,
 current_database()='postgres' and current_user='postgres' and current_setting('server_version_num')::int between 170000 and 179999 as target_version,
 exists(select from pg_constraint where conrelid='public.ln_groups'::regclass and conname='ln_groups_program_check' and convalidated and pg_get_constraintdef(oid)=$g$CHECK ((program = 'BIT'::text))$g$) as bit_check,
 exists(select from pg_constraint where conrelid='public.ln_institutions'::regclass and conname='ln_institutions_campus_photo_check' and convalidated and pg_get_constraintdef(oid)=$p$CHECK (((length(campus_photo) <= 2048) AND (campus_photo ~ '^https://[^[:space:]]+$'::text)))$p$) as photo_check,
 exists(select from pg_constraint where conrelid='public.ln_groups'::regclass and confrelid='public.ln_semesters'::regclass and convalidated and pg_get_constraintdef(oid) in ('FOREIGN KEY (institution, program, semester) REFERENCES ln_semesters(institution, program, name)','FOREIGN KEY (institution, program, semester) REFERENCES public.ln_semesters(institution, program, name)')) as semester_fk,
 (select count(*)=3 from pg_attribute where attrelid='public.ln_groups'::regclass and attname in ('institution','program','semester') and attnotnull) as required_group_fields,
 not exists(select from public.ln_groups g where g.program<>'BIT' or not exists(select from public.ln_semesters s where (s.institution,s.program,s.name)=(g.institution,g.program,g.semester))) as groups_valid,
 not exists(select from public.ln_institutions where campus_photo is not null and not (length(campus_photo)<=2048 and campus_photo ~ '^https://[^[:space:]]+$')) as photos_valid,
 (select count(*)=1 and bool_and(id='ln-v8' and not public) from storage.buckets) and not exists(select from storage.objects) as storage_matches_backup,
 not exists(select from pg_proc where pronamespace='public'::regnamespace and proname in ('ln_photo_admin','ln_photo_visible')) as helpers_absent,
 (select count(*)=3 and bool_and(has_function_privilege('authenticated',oid,'execute')) from pg_proc where oid in ('public.ln_account()'::regprocedure,'public.ln_role()'::regprocedure,'public.ln_my_campuses()'::regprocedure)) and not has_function_privilege('anon','public.ln_my_campuses()','execute') as helpers,
 (select count(*)=2 from pg_roles where rolname in ('anon','authenticated') and not rolbypassrls and not rolsuper) as api_roles,
 (select count(*)=4 and bool_and(relrowsecurity) from pg_class where oid in ('storage.objects'::regclass,'storage.buckets'::regclass,'public.ln_groups'::regclass,'public.ln_institutions'::regclass)) as rls,
 (select count(*)=7 and count(*) filter(where polname in ('ln_download','ln_upload') and polpermissive)=2 and count(*) filter(where polname in ('ln_no_guests','ln_read_guard','ln_insert_guard','ln_delete_guard','ln_update_guard') and not polpermissive and coalesce(pg_get_expr(polqual,polrelid),'')||coalesce(pg_get_expr(polwithcheck,polrelid),'') like '%<> ''ln-v8''%')=5 from pg_policy where polrelid='storage.objects'::regclass) as storage_policies,
 exists(select from pg_policies where schemaname='public' and tablename='ln_institutions' and policyname='platform_photo' and cmd='UPDATE' and qual like '%super_admin%' and with_check like '%super_admin%') as photo_policy,
 has_schema_privilege('public','create') and pg_has_role((select relowner from pg_class where oid='public.ln_groups'::regclass),'USAGE') and pg_has_role((select relowner from pg_class where oid='public.ln_institutions'::regclass),'USAGE')
 and (pg_has_role((select relowner from pg_class where oid='storage.objects'::regclass),'USAGE') or coalesce((nullif(current_setting('supautils.policy_grants',true),'')::jsonb -> current_user::text) ? 'storage.objects',false)) as ddl_access,
 has_column_privilege('authenticated','public.ln_institutions','campus_photo','update') and has_column_privilege('authenticated','public.ln_institutions','campus_photo','select') and has_schema_privilege('authenticated','storage','usage') and has_table_privilege('authenticated','storage.objects','select') and has_table_privilege('authenticated','storage.objects','insert') and has_table_privilege('authenticated','storage.objects','delete') as api_access,
 (select count(*)=5 from information_schema.columns where table_schema='storage' and table_name='buckets' and column_name in ('id','name','public','file_size_limit','allowed_mime_types')) as bucket_columns
)
select row_to_json(checks) from checks;
rollback;
