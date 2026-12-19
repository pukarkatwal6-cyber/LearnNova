import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {fixture} from '../staging/fixture.mjs'
import {email} from '../staging/bundle.mjs'
import {dimensions,lessonFields,blankDraft} from '../src/academicDraft.js'

test('Isolated revisions, independent review, rollback and suspension',async t=>{
 const {db,as}=await fixture()
 t.after(()=>db.close())
 await db.exec(await readFile('database/v10-curriculum.sql','utf8'))
 const rows=async(sql,args)=>(await db.query(sql,args)).rows
 const [group]=await rows("select * from ln_groups where name='Alpha'")
 const fill=keys=>Object.fromEntries(keys.map(k=>[k,k]))
 const doc={...blankDraft(group),...fill(dimensions),lessons:[{id:'first',...fill(lessonFields)}]}
 const step=async(action,target=null,data=null,note=null)=>(await rows('select ln_revision_step($1,$2,$3,$4,$5) id',[group.id,action,target,data,note]))[0].id
 await as(email('teacher'))
 await assert.rejects(step('draft',null,{...doc,institution:'Demo South'}))
 const a=await step('draft',null,doc)
 const b=await step('draft',null,doc)
 for(const id of [a,b])await step('review',id)
 await assert.rejects(step('approved',a,null,'checked'))
 await as(email('admin'))
 await assert.rejects(step('approved',a))
 for(const id of [a,b]){
  await step('approved',id,null,'synthetic rights and academic check')
  await step('published',id)
 }
 await step('published',a)
 assert.equal((await rows('select * from ln_reviews')).length,11)
 await as(email('student'))
 await assert.rejects(step('draft',null,doc))
 assert.deepEqual(await rows('select * from ln_revisions'),[])
 const read=()=>rows('select * from ln_read_curriculum()')
 const visible=await read()
 assert.deepEqual(visible.map(x=>x.snapshot),[a])
 assert.equal(visible[0].lessons[0].assessment,undefined)
 await db.exec("reset role; update ln_members set status='suspended'")
 await as(email('student'))
 assert.deepEqual(await read(),[])
})
