import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fixture} from '../staging/fixture.mjs'
import {email} from '../staging/bundle.mjs'

for(const path of ['database/v9-campus.sql','staging/v9-campus-policies.sql'])
test(path+' retains academic and private object boundaries', async t=>{
 const {db,as}=await fixture()
 t.after(()=>db.close())
 const run=sql=>db.exec(sql)
 const rows=async sql=>(await db.query(sql)).rows
 await run("grant update,delete on storage.objects to authenticated; create policy broad on storage.objects for all to authenticated using(true) with check(true)")
 const sql=await readFile(path,'utf8')
 if(path.startsWith('staging/')){
  assert.doesNotMatch(sql,/insert into storage|alter owner|grant .* on (table|storage)/i)
  await run(sql)
  assert.deepEqual(await rows("select id from storage.buckets where id='ln-campus'"),[])
  await assert.rejects(run(sql),/Unexpected campus/)
  await run('rollback;')
 }else await run(sql)
 await run(await readFile('staging/check-access.sql','utf8'))
 const photo='campus/'+crypto.randomUUID()+'.jpg'
 const insert="insert into storage.objects values ('ln-campus','"+photo+"')"
 const list="select * from storage.objects where bucket_id='ln-campus'"
 const denied=sql=>assert.rejects(run(sql),e=>e.code==='42501')
 await as(email('admin'))
 await run("insert into ln_programs values ('Demo North','BBA'); insert into ln_semesters values ('Demo North','BBA','VI'); insert into ln_groups(institution,program,semester,name) values ('Demo North','BBA','VI','Accounting')")
 await denied("insert into ln_programs values ('Demo South','BBA')")
 await assert.rejects(run("insert into ln_groups(institution,program,semester,name) values ('Demo North','BBA','VII','Missing')"),e=>e.code==='23503')
 await as(email('owner'))
 await run(insert)
 await run("update ln_institutions set campus_photo='"+photo+"' where name='Demo South'")
 for(const role of ['student','teacher','admin']){
  await as(email(role))
  assert.deepEqual(await rows(list),[])
  await denied(insert)
 }
 await as(email('owner'))
 await run("update ln_institutions set campus_photo=null; update ln_institutions set campus_photo='"+photo+"' where name='Demo North'")
 await run("delete from storage.objects where bucket_id='ln-campus'")
 for(const role of ['student','teacher','admin']){
  await as(email(role))
  assert.equal((await rows(list)).length,1)
  await run("delete from storage.objects where bucket_id='ln-campus'")
  assert.equal((await rows(list)).length,1)
 }
 await as(email('owner'))
 await run("update ln_institutions set campus_photo=null; delete from storage.objects where bucket_id='ln-campus'")
 assert.deepEqual(await rows(list),[])
})
