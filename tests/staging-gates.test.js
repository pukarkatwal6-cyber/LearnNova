import test from 'node:test'
import assert from 'node:assert/strict'
import {createClient} from '@supabase/supabase-js'
import {gate,options} from '../staging/campus-gate.mjs'
import {plan} from '../staging/v10-plan.mjs'

test('campus gates reject unsafe baselines and isolate bucket provisioning',()=>{
 assert.throws(()=>gate("invalid'",'apply'))
 const before=gate('0'.repeat(32),'apply')
 assert.equal(before.match(/create policy campus_/gi).length,8)
 assert.doesNotMatch(before,/insert into storage|alter owner|grant .* on storage/i)
 assert.match(before,/reset role;\s*commit;/)
 assert.match(gate('0'.repeat(32),'bucket'),/read only;[\s\S]*5242880[\s\S]*rollback;/)
})
test('Storage client submits only the private campus settings',async()=>{
 let calls=0
 const client=createClient('https://fixture.invalid','sb_secret_fixture',{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false},global:{fetch:async(input,init)=>{
  calls++
  assert.equal(String(input),'https://fixture.invalid/storage/v1/bucket')
  assert.equal(init.method,'POST')
  assert.deepEqual(JSON.parse(init.body),{id:'ln-campus',name:'ln-campus',public:false,file_size_limit:5242880,allowed_mime_types:['image/jpeg','image/png','image/webp']})
  return Response.json({name:'ln-campus'})
 }}})
 assert.ok((await client.storage.createBucket('ln-campus',options)).data)
 assert.equal(calls,1)
})
test('approved V10 plan verifies each separate transaction',()=>{
 const sql=plan()
 assert.equal(sql.match(/^begin;/gm).length,2)
 assert.match(sql,/PREFLIGHT_OK[\s\S]*COMMITTED_curriculum[\s\S]*VERIFIED_curriculum[\s\S]*COMMITTED_practice[\s\S]*VERIFIED_practice/)
})
