import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fixture} from '../staging/fixture.mjs'
import {email} from '../staging/bundle.mjs'
import {exchange,mergeEvents,summarize} from '../src/attempts.js'

test('Sync pages through remote history and replays only missing events',async()=>{
 const remote=Array.from({length:252},(_,i)=>({id:String(i).padStart(4,'0'),student:'a',subject:'it',occurred:'2026-01-01'}))
 const db={from(){
  let after=''
  return {select(){return this},eq(){return this},order(){return this},limit(){return this},
   gt(_,id){after=id;return this},
   then(resolve){resolve({data:remote.filter(x=>x.id>after).slice(0,250)})},
   upsert(batch){remote.push(...batch);return {}}
  }
 }}
 const local=[remote[0],{...remote[0],id:'1000'}]
 await exchange(db,'a','it',local)
 assert.equal((await exchange(db,'a','it',local)).length,253)
 assert.equal(remote.length,253)
})

test('Retry merges across devices, clears a mistake and excludes reflections',()=>{
 const miss={id:'a',seed:0,result:'calculation',occurred:'2026-01-01'}
 const pass={...miss,id:'b',result:'correct',occurred:'2026-01-02'}
 assert.equal(summarize([miss]).pending.length,1)
 const rows=mergeEvents([miss],[pass,miss,{...pass,id:'c',seed:1,result:'reflection'}])
 assert.equal(rows.length,3)
 const {passed,pending,due}=summarize(rows)
 assert.equal(passed,1)
 assert.equal(pending.length,0)
 assert.equal(due.toISOString().slice(0,10),'2026-01-05')
})
test('Personal practice is append-only, idempotent and private across roles',async t=>{
 const {db,as}=await fixture()
 t.after(()=>db.close())
 await db.exec(await readFile('database/v10-practice.sql','utf8'))
 await as(email('student'))
 const sql="insert into ln_practice_events(student,id,subject,family,level,seed,result,occurred) values($1,$2,'c',1,'guided',0,'correct',now()) on conflict(student,id) do nothing"
 const args=[(await db.query('select auth.uid() as id')).rows[0].id,crypto.randomUUID()]
 await db.query(sql,args)
 await db.query(sql,args)
 const read=async()=>(await db.query('select * from ln_practice_events')).rows.length
 assert.equal(await read(),1)
 const summary=async()=>(await db.query('select * from ln_practice_summary()')).rows
 assert.equal((await summary())[0].recommendation,'practice')
 await db.query(sql.replace("'correct'","'calculation'").replace('now()', "now()+interval '1 second'"),[args[0],crypto.randomUUID()])
 assert.deepEqual((await summary())[0].missed,[0])
 await assert.rejects(db.query('delete from ln_practice_events'))
 await as(email('admin'))
 assert.equal(await read(),0)
 assert.deepEqual(await summary(),[])
 await assert.rejects(db.query(sql,[args[0],crypto.randomUUID()]))
 await db.exec('reset role; set role anon')
 await assert.rejects(read())
})
