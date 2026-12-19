import test from 'node:test'
import assert from 'node:assert/strict'
import {recover} from '../staging/recovery-flow.mjs'
import {roleFields} from '../staging/role-fields.mjs'
import {accounts} from '../staging/bundle.mjs'
import {fixture,demoRef,id,demoPassword} from './recovery-fixture.mjs'

test('Single-account staging runs preserve Owner and every unselected field',async()=>{
 const f=fixture()
 for(const singleRole of ['student','teacher','admin']){
  const i=accounts.indexOf(singleRole)
  const before=roleFields(f.read())
  const answers=[demoRef,'rotate',id(i),'sb_secret_demo',demoPassword(i),demoPassword(i),'ROTATE '+singleRole]
  const start=f.events.length
  const completed=await recover({...f,singleRole,ask:async()=>answers.shift(),log(){}})
  assert.equal(completed,true)
  assert.deepEqual(f.events.slice(start),['update','login','role','logout','save'])
  assert.equal(answers.length,0)
  const after=roleFields(f.read())
  for(const role of accounts)assert.ok(after[role]===(role===singleRole?demoPassword(i):before[role]))
 }
})
test('Single-account selection fails closed for Owner, invalid roles and mismatched identities',async()=>{
 const f=fixture()
 for(const singleRole of ['owner','super_admin','all','', 'student']){
  const answers=[demoRef,'rotate',id(0),'sb_secret_demo']
  await assert.rejects(recover({...f,singleRole,ask:async()=>answers.shift(),log(){}}))
 }
 assert.deepEqual(f.events,[])
})
