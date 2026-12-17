import { readFile } from 'node:fs/promises'
import test from 'node:test'
import assert from 'node:assert/strict'
import { fixture } from '../staging/fixture.mjs'
import { accounts, email, bundle } from '../staging/bundle.mjs'

test('fresh staging bundle, account scopes, RLS and replay guard', async t => {
  const { db, as } = await fixture()
  t.after(() => db.close())
  await db.exec(await readFile('staging/verify.sql','utf8'))
  const rows = async sql => (await db.query(sql)).rows
  const [owner, admin, teacher, student] = accounts
  for (const [role, expected, groups] of [
    [owner, 'super_admin', 3], [admin, 'admin', 2], [teacher, 'teacher', 1], [student, 'student', 3],
  ]) {
    await as(email(role))
    assert.equal((await rows('select ln_portal_role() role'))[0].role, expected)
    assert.equal((await rows('select * from ln_groups')).length, groups)
    assert.equal((await rows('select * from student_progress')).length, role === student ? 1 : 0)
    assert.equal((await rows("select ln_reserve('tutor') ok"))[0].ok, false)
    if (role !== student) {
      const portal = role === owner ? 'super-admin' : 'admin'
      assert.equal((await rows("select ln_report('" + portal + "') summary"))[0].summary.Groups, groups)
    }
  }
  assert.deepEqual(await rows('select name from ln_subjects'), [{name: 'Demo calculus'}])
  assert.equal((await rows('select * from ln_announcements')).length, 1)
  await db.exec("reset role; set test.uid=''")
  await assert.rejects(db.exec(await bundle()), /empty staging project/)
  await db.exec('rollback')
  assert.equal((await rows('select * from ln_groups')).length, 3)
  // A promoted learner retains the membership row, but staff reads are scoped.
  await db.exec("insert into ln_roles select id,'teacher','Demo South' from auth.users where email='lnv8-student@example.com'")
  await as(email(student))
  for (const table of ['ln_members','ln_subjects','ln_announcements','ln_chapters'])
    assert.deepEqual(await rows('select * from '+table),[])
  await assert.rejects(rows("select ln_reserve_account('tutor')"), /permission denied/)
  await db.exec('reset role')
  const policy = await rows("select tablename from pg_tables where schemaname='public' and not rowsecurity")
  assert.deepEqual(policy, [])
})
