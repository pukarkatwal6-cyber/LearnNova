-- Stand-ins for isolated local tests only. Never run on Supabase.
create role anon;
create role authenticated;
create schema auth;
create schema storage;
create table auth.users(id uuid primary key default gen_random_uuid(), email text unique,
 email_confirmed_at timestamptz default now(), is_anonymous boolean default false,
 deleted_at timestamptz, banned_until timestamptz);
insert into auth.users(email) select 'lnv8-'||name||'@example.com'
 from unnest(array['owner','admin','teacher','student']) as name;
create function auth.uid() returns uuid language sql stable as
 $$select coalesce(nullif(current_setting('request.jwt.claim.sub',true),''),nullif(current_setting('test.uid',true),''))::uuid$$;
create function auth.jwt() returns jsonb language sql stable as
 $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$;
create table storage.buckets(id text primary key,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
create table storage.objects(bucket_id text,name text);
alter table storage.objects enable row level security;
alter table storage.buckets enable row level security;
-- Model explicit API grants found on older Supabase projects.
alter default privileges in schema public grant all on tables to anon,authenticated;
alter default privileges in schema public grant execute on functions to anon,authenticated;
grant usage on schema auth,storage to authenticated;
grant select,insert on storage.objects to authenticated;
