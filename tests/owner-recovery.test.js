import test from 'node:test'
import assert from 'node:assert/strict'
import {recover} from '../staging/recovery-flow.mjs'
import {roleFields} from '../staging/role-fields.mjs'
import {demoRef,demoPassword,id,fixture} from './recovery-fixture.mjs'

test('Owner recovery after a local failure verifies the changed password without a second update',async()=>{
 const f=fixture()
 const before=roleFields(f.read())
 const args=[demoRef,'rotate',id(0),'sb_secret_demo',demoPassword(0),demoPassword(0),'ROTATE owner']
 let phase
 await assert.rejects(recover({...f,ask:async()=>args.shift(),stage:s=>phase=s,log(){},
  save(){throw Error('simulated Windows access denied')}}),/simulated Windows/)
 assert.equal(phase,'owner / protected local save')
 assert.deepEqual(f.events,['update','login','role','logout'])
 const retry=[demoRef,id(0),demoPassword(0),demoPassword(0)]
 await recover({...f,ownerOnly:true,makeAdmin(){assert.fail('No admin client allowed')},
  ask:async()=>retry.shift(),log(){}})
 assert.equal(retry.length,0)
 assert.deepEqual(f.events,['update','login','role','logout','login','role','logout','save'])
 const after=roleFields(f.read())
 assert.ok(after.owner===demoPassword(0))
 for(const r of ['teacher','admin','student'])assert.ok(after[r]===before[r])
})
