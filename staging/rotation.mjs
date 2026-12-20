import {accounts,email} from './bundle.mjs'
import {roleFields} from './role-fields.mjs'

const assert=(ok)=>{if(!ok)throw Error('Check failed')}

export function replaceField(raw,role,password){
 assert(accounts.includes(role))
 // A conservative character set avoids dotenv quoting, escapes and comment truncation.
 assert(/^[A-Za-z0-9!@$%&*+_=?~-]{24,64}$/.test(password))
 const current=roleFields(raw)
 assert(!Object.values(current).includes(password))
 const key='STAGING_'+role.toUpperCase()+'_PASSWORD'
 const next=raw.split('\n').map(line=>line.trimStart().startsWith(key+'=')?
  (line.startsWith('\uFEFF')?'\uFEFF':'')+key+'="'+password+'"'+(line.endsWith('\r')?'\r':''):line).join('\n')
 const parsed=roleFields(next)
 for(const r of accounts)assert(parsed[r]===(r===role?password:current[r]))
 return next
}

export async function rotateOne({role,uid,password,raw,admin,auth,confirm,save,stage}){
 stage('local validation')
 assert(accounts.includes(role)&&/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(uid))
 const next=replaceField(raw,role,password)
 function matches(user){
  return user?.id===uid&&user.email===email(role)&&!user.is_anonymous
 }
 if(admin){
  stage('confirm staging identity')
  assert(matches(await admin.identity(uid)))
  stage('operator confirmation')
  assert(await confirm(role))
  stage('password update — check audit log if interrupted')
  assert(matches(await admin.update(uid,password)))
 }
 stage('fresh sign-in')
 const session=await auth.login(email(role),password)
 let verified=false
 try{
  stage('account identity')
  assert(matches(session.user))
  stage('server role')
  assert(await auth.role(session)===(role==='owner'?'super_admin':role))
  verified=true
 }finally{
  stage('global session revocation')
  await auth.revoke(session)
  if(!verified)stage('identity or role mismatch after sign-out')
 }
 stage('protected local save')
 await save(raw,next)
 stage('verified and saved')
}
