import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
test('local Postgres RLS gates verification and files', async (t) => {
  const db = new PGlite()
  t.after(() => db.close())
  const run = (sql) => db.exec(sql)
  const [a, b, g, s, r] = Array.from({ length: 5 }, () => crypto.randomUUID())
  await run(`create role authenticated; create role anon; create schema auth; create schema storage;
 create table auth.users(id uuid primary key); insert into auth.users values ('${a}'),('${b}');
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
 create function auth.jwt() returns jsonb language sql as $$select coalesce(nullif(current_setting('test.jwt',true),''),'{}')::jsonb$$;
 create table storage.buckets(id text,name text,public boolean,file_size_limit int,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text); alter table storage.objects enable row level security;
 grant usage on schema auth,storage to authenticated; grant select,insert on storage.objects to authenticated;`)
  await run(await readFile('database/v8.sql', 'utf8'))
  await run(`insert into ln_roles values ('${a}','teacher');
 insert into ln_groups(id,institution,name,teacher) values ('${g}','Campus','I','${a}');
 set role authenticated; set test.uid='${a}';
 insert into ln_subjects values ('${s}','${g}','Math');
 insert into ln_resources(id,subject,title) values ('${r}','${s}','Notes');
 update ln_resources set transcript=repeat('a',1050)||'integral calculus' where id='${r}';
 insert into storage.objects values ('ln-v8','${s}/${r}');
 set test.uid='${b}'; insert into ln_members(student,cohort,registration) values ('${b}','${g}','12');
 update ln_members set status='verified';`)
  await assert.rejects(
    run(`insert into ln_roles values ('${b}','admin')`),
    /row-level security/,
  )
  const count = async () =>
    (await db.query('select * from storage.objects')).rows.length
  const search = async () =>
    (
      await db.query(
        `select * from ln_passages('${r}',array['integral','calculus'])`,
      )
    ).rows
  assert.deepEqual(await search(), [])
  assert.equal(await count(), 0)
  await run(
    `set test.uid='${a}'; update ln_members set status='verified'; set test.uid='${b}'`,
  )
  assert.equal(await count(), 1)
  assert.ok((await search())[0].passage.includes('integral'))
  await assert.rejects(
    run("insert into storage.objects values ('ln-v8','other')"),
    /row-level security/,
  )
  await run(
    `set test.uid='${a}'; update ln_members set status='rejected'; set test.uid='${b}'`,
  )
  assert.equal(await count(), 0)
  assert.deepEqual(await search(), [])
  const [root, admin, other] = Array.from({ length: 3 }, () =>
    crypto.randomUUID(),
  )
  await run(
    `reset role; set test.uid='${root}'; insert into auth.users values ('${root}'),('${admin}'),('${other}')`,
  )
  await run(await readFile('database/v8-admin.sql', 'utf8'))
  const as = (id) => run(`set test.uid='${id}'`)
  const rows = async (sql) => (await db.query(sql)).rows
  const reserve = async () =>
    (await rows("select ln_reserve('tutor') ok"))[0].ok
  const denied = (sql) =>
    assert.rejects(run(sql), /row-level security|permission denied/)
  await run(`set test.uid=''; alter table auth.users add email text, add email_confirmed_at timestamptz, add is_anonymous boolean, add deleted_at timestamptz, add banned_until timestamptz;
 update auth.users set email='owner@example.invalid',email_confirmed_at=now() where id='${root}';
 create policy permissive_storage on storage.objects for all to authenticated using(true) with check(true);`)
  const boot = (await readFile('database/first-platform-admin.sql', 'utf8'))
    .replace('REPLACE_ACCOUNT_UUID', root)
    .replace('REPLACE_VERIFIED_EMAIL', 'owner@example.invalid')
  await assert.rejects(
    run(boot.replace('owner@', 'other@')),
    /verified account/,
  )
  await run('rollback')
  await run(boot)
  await assert.rejects(run(boot), /already exists/)
  await run('rollback')
  await run(`set test.uid='${root}'; set role authenticated;
 insert into ln_institutions values ('Other');
 insert into ln_programs values ('Other','BIT');
 insert into ln_semesters values ('Other','BIT','I');
 insert into ln_groups(institution,semester,name) values ('Other','I','East');
 insert into ln_roles values ('${admin}','admin','Campus');
 update ln_roles set institution='Campus' where user_id='${a}';
 update ln_settings set tutor=true,scanner=true,daily_limit=1;`)
  await as(admin)
  assert.equal((await rows('select * from ln_groups')).length, 1)
  await denied(
    "insert into ln_groups(institution,semester,name) values ('Other','I','Denied')",
  )
  await denied(`insert into ln_roles values ('${other}','super_admin',null)`)
  await run(
    `update ln_roles set role='super_admin',institution=null where user_id='${admin}'`,
  )
  assert.equal((await rows('select ln_role() role'))[0].role, 'admin')
  await run(
    `delete from ln_roles where user_id='${a}'; insert into ln_roles values ('${a}','teacher','Campus')`,
  )
  await as(a)
  assert.equal((await rows('select * from ln_subjects')).length, 0)
  await as(admin)
  await run(`update ln_groups set teacher='${a}' where id='${g}'`)
  await as(a)
  await run(
    `insert into ln_chapters(subject,name) values ('${s}','Vectors'); update ln_members set status='verified'`,
  )
  assert.ok((await rows(`select ln_reserve('scanner','${r}') ok`))[0].ok)
  await as(b)
  await run(`set test.jwt='{"is_anonymous":true}'`)
  assert.equal(await count(), 0)
  assert.equal(await reserve(), false)
  await run("set test.jwt='{}'")
  assert.ok(await reserve())
  assert.equal(await reserve(), false)
  assert.equal((await rows('select * from ln_chapters')).length, 1)
  await denied(`insert into ln_roles values ('${b}','super_admin',null)`)
  await denied(`insert into ln_chapters(subject,name) values ('${s}','Denied')`)
  await denied('delete from ln_audit')
  assert.deepEqual(await rows('select * from ln_audit'), [])
  await as(a)
  await run("update ln_members set status='suspended'")
  await as(b)
  assert.equal(await count(), 0)
  assert.deepEqual(await search(), [])
  assert.equal((await rows('select * from ln_chapters')).length, 0)
  await as(root)
  assert.ok(
    (
      await rows(
        "select * from ln_audit where current_record->>'status'='suspended'",
      )
    ).length,
  )
  assert.equal((await rows('select * from ln_usage')).length, 2)
  await run('update ln_settings set daily_limit=10')
  await as(b)
  assert.equal(await reserve(), false)
  await run('reset role; set role anon')
  await denied('select * from ln_resources')
  await denied("select ln_reserve('tutor')")
})
