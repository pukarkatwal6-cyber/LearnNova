-- Synthetic fixtures only. Requires the staging guard and all migrations.
do $$
declare
 admin_id uuid := (select id from auth.users where email='lnv8-admin@example.com');
 teacher_id uuid := (select id from auth.users where email='lnv8-teacher@example.com');
 student_id uuid := (select id from auth.users where email='lnv8-student@example.com');
 north uuid := gen_random_uuid();
 south uuid := gen_random_uuid();
 math uuid := gen_random_uuid();
begin
 if (select count(*) from public.ln_roles)<>1 or
    not exists(select from public.ln_roles r join auth.users u on r.user_id=u.id
               where u.email='lnv8-owner@example.com' and r.role='super_admin')
 then raise exception 'Missing staging owner'; end if;
 insert into public.ln_institutions values ('Demo North'),('Demo South');
 insert into public.ln_programs values ('Demo North','BIT'),('Demo South','BIT');
 insert into public.ln_semesters values ('Demo North','BIT','I'),('Demo South','BIT','I');
 insert into public.ln_roles values (admin_id,'admin','Demo North'),(teacher_id,'teacher','Demo North');
 insert into public.ln_groups(id,institution,name,teacher,semester) values
   (north,'Demo North','Alpha',teacher_id,'I'),
   (south,'Demo South','Beta',null,'I'),
   (gen_random_uuid(),'Demo North','Gamma',null,'I');
 insert into public.ln_members values (student_id,north,'TEST-001','verified'),(student_id,south,'TEST-002','pending');
 insert into public.ln_subjects(id,cohort,name) values (math,north,'Demo calculus'),(gen_random_uuid(),south,'South only');
 insert into public.ln_chapters(subject,name) values (math,'Integration');
 insert into public.ln_announcements(cohort,author,body) values (north,teacher_id,'Alpha study session');
 insert into public.student_progress(user_id,progress) values (student_id,'{"name":"Demo learner"}');
 if not exists(select from storage.buckets where id='ln-v8' and public=false)
    or not exists(select from public.ln_settings where not tutor and not scanner and enrollment_open)
 then raise exception 'Unexpected staging defaults'; end if;
end $$;
