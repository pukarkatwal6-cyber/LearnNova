-- ONE TIME. Trusted database owner only. Use an unsaved SQL Editor copy.
-- Replace both placeholders with the same existing user's verified details.
begin;
lock table public.ln_roles in share row exclusive mode;
do $$
declare
 target uuid := 'REPLACE_ACCOUNT_UUID'::uuid;
 expected_email text := 'REPLACE_VERIFIED_EMAIL';
begin
 if auth.uid() is not null or current_user in ('anon','authenticated') then
  raise exception 'Use an unimpersonated database owner session';
 end if;
 if exists(select from public.ln_roles where role='super_admin') then
  raise exception 'Platform administrator already exists';
 end if;
 if not exists(select from auth.users where id=target and lower(email)=lower(expected_email)
   and email_confirmed_at is not null and deleted_at is null and not coalesce(is_anonymous,false)
   and (banned_until is null or banned_until<now())) then
  raise exception 'Expected active verified account not found';
 end if;
 insert into public.ln_roles(user_id,role,institution) values(target,'super_admin',null)
 on conflict(user_id) do update set role='super_admin',institution=null;
end $$;
commit;
