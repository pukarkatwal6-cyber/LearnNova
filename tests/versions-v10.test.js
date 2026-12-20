import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fixture} from '../staging/fixture.mjs'
import {email} from '../staging/bundle.mjs'

test('Local edition and lesson isolation across tenants, cohorts and revisions',async t=>{
 const {db,as}=await fixture()
 t.after(()=>db.close())
 await db.exec(await readFile('tests/versions-v10.sql','utf8'))
 await db.exec(`
 insert into ln_v10_editions(cohort,version,state)
 select id,s,s from ln_groups cross join unnest(array['published','draft','retired','review']) s;
 insert into ln_v10_lessons(edition,logical_id,title)
 select id,'00000000-0000-4000-8000-000000000001',version from ln_v10_editions;`)
 const rows=async sql=>(await db.query(sql)).rows
 await assert.rejects(rows("insert into ln_v10_editions(cohort,version,state) select id,'other','published' from ln_groups"),/duplicate key/)
 await db.exec('set role anon')
 await assert.rejects(rows('select * from ln_v10_lessons'),/permission denied/)
 await db.exec('reset role')
 for(const [role,n] of [['owner',12],['admin',8],['teacher',4],['student',1]]){
  await as(email(role))
  assert.equal((await rows('select * from ln_v10_editions')).length,n,role)
  assert.equal((await rows('select * from ln_v10_lessons')).length,n,role)
  await assert.rejects(rows("update ln_v10_editions set state='retired'"),/permission denied/)
  await assert.rejects(rows('delete from ln_v10_lessons'),/permission denied/)
 }
 assert.deepEqual(await rows('select title from ln_v10_lessons'),[{title:'published'}])
 await db.exec("reset role; update ln_members set status='suspended'")
 await as(email('student'))
 assert.deepEqual(await rows('select * from ln_v10_lessons'),[])
})
