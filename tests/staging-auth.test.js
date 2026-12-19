import test from 'node:test'
import assert from 'node:assert/strict'
import {roleFields} from '../staging/role-fields.mjs'
import {authStatus} from '../src/authStatus.js'

const file=['STUDENT','TEACHER','ADMIN','OWNER'].map(r=>'STAGING_'+r+'_PASSWORD="synthetic#'+r+'=test"').join('\r\n')
test('Role fields preserve quoted punctuation and reject silent dotenv changes',()=>{
 const parsed=roleFields(file)
 assert.equal(parsed.student,'synthetic#STUDENT=test')
 assert.throws(()=>roleFields(file.replace('"synthetic#STUDENT=test"','synthetic#truncated')))
 assert.throws(()=>roleFields(file+'\nSTAGING_OWNER_PASSWORD=duplicate'))
 assert.throws(()=>roleFields(file.replace('synthetic#ADMIN=test','')))
})
test('Auth messages never reflect provider text, status details or identifiers',()=>{
 for(const status of [400,401,429,500,0]){
  const text=authStatus({status,code:'private',message:'private'})
  assert.doesNotMatch(text,/private/)
 }
 assert.match(authStatus({status:400,code:'invalid_credentials'}),/Invalid login credentials/)
 assert.match(authStatus({status:429}),/Wait/)
 assert.match(authStatus({status:400,code:'same_password'}),/different/)
})
