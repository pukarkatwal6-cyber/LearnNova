-- Fail the setup transaction if client privileges differ from the intended scope.
do $$
declare t record; rel regclass; op text; actual text[];
begin
 for t in select * from (values
  ('student_progress','*','*',false),
  ('ln_roles','*','institution,role',true),
  ('ln_groups','*','name,teacher',false),
  ('ln_members','*','status',false),
  ('ln_subjects','*','name',false),
  ('ln_resources','*','category,transcript',true),
  ('ln_institutions','*','campus_photo',false),
  ('ln_programs','*','',false),
  ('ln_semesters','*','',false),
  ('ln_chapters','*','name',false),
  ('ln_settings','','daily_limit,enrollment_open,platform_daily_limit,scanner,tutor',false),
  ('ln_usage','','',false),
  ('ln_audit','','',false),
  ('ln_announcements','body,cohort','',true)
 ) as expected(tab,ins,upd,del)
 loop
  rel:=format('public.%I',t.tab)::regclass;
  if not exists(select from pg_catalog.pg_class where oid=rel and relrowsecurity)
     or not exists(select from pg_catalog.pg_policy where polrelid=rel)
     or has_table_privilege('anon',rel,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
     or has_any_column_privilege('anon',rel,'SELECT,INSERT,UPDATE,REFERENCES')
     or not has_table_privilege('authenticated',rel,'SELECT')
     or has_table_privilege('authenticated',rel,'DELETE')<>t.del
     or has_table_privilege('authenticated',rel,'TRUNCATE,REFERENCES,TRIGGER')
     or has_any_column_privilege('authenticated',rel,'REFERENCES')
  then raise exception 'Unexpected RLS or privileges on %',rel; end if;
  foreach op in array array['INSERT','UPDATE'] loop
   select array_agg(attname::text order by attname) into actual from pg_catalog.pg_attribute
    where attrelid=rel and attnum>0 and not attisdropped
      and has_column_privilege('authenticated',rel,attnum,op);
   if (case when op='INSERT' then t.ins else t.upd end) <>
     (case when has_table_privilege('authenticated',rel,op) then '*'
           else coalesce(array_to_string(actual,','),'') end)
   then raise exception 'Unexpected % on %',op,rel; end if;
  end loop;
 end loop;
 if exists(select from pg_catalog.pg_proc p where pronamespace='public'::regnamespace
   and left(proname,3)='ln_' and (has_function_privilege('anon',p.oid,'execute')
     or (proname in ('ln_reserve_account','ln_log','ln_unassign')
       and has_function_privilege('authenticated',p.oid,'execute'))))
 then raise exception 'Unexpected LearnNova function grants'; end if;
end $$;
