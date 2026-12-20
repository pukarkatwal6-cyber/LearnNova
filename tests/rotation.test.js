import test from 'node:test'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {accounts,email} from '../staging/bundle.mjs'
import {roleFields} from '../staging/role-fields.mjs'
import {rotateOne,replaceField} from '../staging/rotation.mjs'

function fixture(role='owner'){
 const uid=randomUUID(),user={id:uid,email:email(role)}
 const events=[]
 const raw=accounts.map(r=>'STAGING_'+r.toUpperCase()+'_PASSWORD="'+randomUUID()+'"').join('\r\n')+'\r\n'
 const password=randomUUID()
 const options={role,uid,password,raw,stage(){},
  admin:{identity:async()=>{events.push('identity');return user},update:async(id,value)=>{
   assert.equal(id===uid&&value===password,true)
   events.push('update');return user
  }},
  confirm:async()=>{events.push('confirmed');return true},
  auth:{login:async()=>{events.push('login');return {user}},
   role:async()=>{events.push('role');return role==='owner'?'super_admin':role},
   revoke:async()=>{events.push('global')}},
  save:async(before,after)=>{
   assert.equal(before===raw,true)
   const expected={...roleFields(before),[role]:password}
   assert.equal(accounts.every(r=>roleFields(after)[r]===expected[r]),true)
   events.push('save')
  }}
 return {options,events}
}
test('Each approved staging role rotates once, signs in, checks scope and revokes before saving',async()=>{
 for(const r of accounts){
  const {options,events}=fixture(r)
  await rotateOne(options)
  assert.deepEqual(events,['identity','confirmed','update','login','role','global','save'])
 }
})
test('Mismatched target, cancelled approval, old password and invalid quoting stop safely',async()=>{
 const {options,events}=fixture()
 await assert.rejects(rotateOne({...options,uid:randomUUID()}))
 await assert.rejects(rotateOne({...options,confirm:async()=>false}))
 assert.ok(!events.includes('update'))
 assert.throws(()=>replaceField(options.raw,'owner',roleFields(options.raw).admin))
 assert.throws(()=>replaceField(options.raw,'student','a'.repeat(30)+'"'))
})
test('Verification mode never changes the password. Failed role or logout prevents local replacement',async()=>{
 for(const stage of ['role','revoke','login']){
  const {options,events}=fixture()
  options.admin=null
  options.auth[stage]=async()=>{throw Error('synthetic')}
  await assert.rejects(rotateOne(options))
  assert.ok(!events.includes('update')&&!events.includes('save'))
  if(stage==='role')assert.ok(events.includes('global'))
 }
})
