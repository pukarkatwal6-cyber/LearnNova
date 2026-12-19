import {accounts,email} from './bundle.mjs'
import {roleFields} from './role-fields.mjs'
import {rotateOne} from './rotation.mjs'
import {InputError} from './recovery-input.mjs'

export function reference(value){
 const raw=value.trim()
 const match=/^(?:https:\/\/([a-z0-9]{20})\.supabase\.co\/?|([a-z0-9]{20}))$/.exec(raw)
 return match?.[1]||match?.[2]
}

export async function recover({ownerOnly=false,singleRole=null,ask,log,stage,url,read,save,makeAdmin,makeAuth}){
 if(singleRole!==null&&(ownerOnly||!['student','teacher','admin'].includes(singleRole)))
  throw new InputError('Select only student, teacher or admin for single-account recovery.')
 const original=Object.values(roleFields(read()))
 const expected=new URL(url).hostname.split('.')[0]
 let admin,count=0
 async function field(label,validate,problem,secret=false){
  for(;;){
   const answer=await ask(label,secret)
   if(validate(answer))return answer
   log(problem)
  }
 }
 stage('staging project confirmation')
 for(;;){
  const ref=reference(await ask('Staging project reference or https://<ref>.supabase.co:'))
  if(!ref){log('Expected the 20 lowercase letters/digits of the project reference or its HTTPS base URL. Do not enter a dashboard link or key.');continue}
  if(ref!==expected){log('Project mismatch. Check the dashboard against STAGING_PROJECT_REF in .env.staging.local. No account request was sent.');continue}
  break
 }
 log('Staging reference matched. Production excluded.')
 for(const role of ownerOnly?['owner']:singleRole?[singleRole]:accounts){
  const at=name=>stage(role+' / '+name)
  at('mode selection')
  const mode=ownerOnly?'verify':(await field(role+' mode [rotate / verify / skip]:',
   v=>['rotate','verify','skip'].includes(v.trim().toLowerCase()),'Type rotate, verify or skip.')).trim().toLowerCase()
  if(mode==='skip')continue
  at('user ID')
  const uid=(await field(role+' UUID from Authentication > Users:',
   v=>/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(v.trim()),
   'Invalid user ID. Copy the complete 36-character UUID with four hyphens, without braces or quotes.',true)).trim().toLowerCase()
  if(mode==='rotate'){
   if(!admin){
    at('administrator client')
    const secret=await field('Staging server secret key:',v=>/^sb_secret_[\w-]+$/.test(v),
     'Expected an existing staging server secret key without spaces. Do not use a publishable key, database password or personal token.',true)
    admin=makeAdmin(secret)
   }
   at('staging identity lookup')
   const user=await admin.identity(uid)
   if(user?.id!==uid||user.email!==email(role)||user.is_anonymous)
    throw new InputError('Staging user does not match the selected role identity. No password change was requested for this role.')
  }
  at('new password validation')
  const raw=read()
  const used=[...original,...Object.values(roleFields(raw))]
  let password
  for(;;){
   password=await field(mode==='rotate'?'New password saved in your manager:':'Already rotated password:',
    v=>/^[A-Za-z0-9!@$%&*+_=?~-]{24,64}$/.test(v),
    'Use 24–64 letters, digits or !@$%&*+_=?~- without spaces. Passwords are never trimmed.',true)
   if(used.includes(password)){log('This value is already in the role file or was used earlier. Do not reuse exposed passwords.');continue}
   if(password===await ask('Repeat password:',true))break
   log('Passwords did not match. Re-enter both fields.')
  }
  await rotateOne({role,uid,password,raw,admin:mode==='rotate'?admin:null,stage:at,save,auth:makeAuth(),
   confirm:async r=>{
    if(await ask('Identity matched. Type ROTATE '+r+' exactly to authorize this change:')!=='ROTATE '+r)
     throw new InputError('Confirmation did not match. No update requested for this role.')
    return true
   }})
  count++
  log(role+' fresh login, role, global logout and protected file update verified.')
 }
 return singleRole?count===1:count===accounts.length
}
