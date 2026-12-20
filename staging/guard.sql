-- Part of the generated staging transaction only.
do $$
begin
 if auth.uid() is not null or current_user in ('anon','authenticated')
    or to_regclass('public.student_progress') is not null
    or exists(select from pg_catalog.pg_proc where pronamespace='public'::regnamespace
              and left(proname,3)='ln_')
    or exists(select from pg_catalog.pg_class where relnamespace='public'::regnamespace
              and relkind in ('r','p','v','m','f'))
    or exists(select from storage.buckets)
    or exists(select from storage.objects)
    or not exists(select from pg_catalog.pg_class where oid='storage.buckets'::regclass and relrowsecurity)
    or exists(select from pg_catalog.pg_policies where schemaname='storage'
              and tablename='buckets' and permissive='PERMISSIVE' and cmd<>'SELECT')
    or not exists(select from pg_catalog.pg_class where oid='storage.objects'::regclass and relrowsecurity)
 then raise exception 'Requires an empty staging project with Storage RLS'; end if;
 if (select count(*) from auth.users)<>4 or
    (select count(distinct email) from auth.users where
       email in ('lnv8-owner@example.com','lnv8-admin@example.com',
                 'lnv8-teacher@example.com','lnv8-student@example.com')
       and email_confirmed_at is not null and deleted_at is null
       and not coalesce(is_anonymous,false) and (banned_until is null or banned_until<now()))<>4
 then raise exception 'Requires exactly the four confirmed staging accounts'; end if;
end $$;
