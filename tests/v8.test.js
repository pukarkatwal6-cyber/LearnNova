import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
test('local Postgres RLS gates verification and files',async t=>{
 const db=new PGlite()
 t.after(()=>db.close())
 const run=sql=>db.exec(sql)
 const [a,b,g,s,r]=Array.from({length:5},()=>crypto.randomUUID())
 await run(`create role authenticated; create role anon; create schema auth; create schema storage;
 create table auth.users(id uuid primary key); insert into auth.users values ('${a}'),('${b}');
 create function auth.uid() returns uuid language sql as $$select current_setting('test.uid')::uuid$$;
 create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text); alter table storage.objects enable row level security;
 grant usage on schema auth,storage to authenticated; grant select,insert on storage.objects to authenticated;`)
 await run(await readFile('database/v8.sql','utf8'))
 await run(`insert into ln_roles values ('${a}','teacher');
 insert into ln_groups(id,institution,name,teacher) values ('${g}','Campus','I','${a}');
 set role authenticated; set test.uid='${a}';
 insert into ln_subjects values ('${s}','${g}','Math');
 insert into ln_resources(id,subject,title) values ('${r}','${s}','Notes');
 insert into storage.objects values ('ln-v8','${r}');
 set test.uid='${b}'; insert into ln_members(student,cohort,registration) values ('${b}','${g}','12');
 update ln_members set status='verified';`)
 await assert.rejects(run(`insert into ln_roles values ('${b}','admin')`),/row-level security/)
 const count=async()=> (await db.query('select * from storage.objects')).rows.length
 assert.equal(await count(),0)
 await run(`set test.uid='${a}'; update ln_members set status='verified'; set test.uid='${b}'`)
 assert.equal(await count(),1)
})
