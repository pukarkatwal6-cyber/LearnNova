// Interactive Windows operator tool. No credentials in arguments, browser or output.
import {terminal,InputError} from './recovery-input.mjs'
import {recover} from './recovery-flow.mjs'
import {spawnSync} from 'node:child_process'
import {preflight,read,save} from './protected-save.mjs'
import {fileURLToPath} from 'node:url'
import {createClient} from '@supabase/supabase-js'
import {load} from './config.mjs'

const check=value=>{if(!value)throw Error('Stopped')}
const ownerOnly=process.argv[2]==='--verify-owner'
const singleRole=process.argv[2]==='--role'?process.argv[3]:null
const probeOnly=process.argv[2]==='--check-save'
let phase='terminal and staging safeguards',input,status
try{
 process.chdir(fileURLToPath(new URL('../',import.meta.url)))
 if(process.platform!=='win32'||!(process.argv.length===2||process.argv.length===3&&(ownerOnly||probeOnly)||process.argv.length===4&&['student','teacher','admin'].includes(singleRole)))throw new InputError('Run node staging/recover-accounts.mjs in an interactive Windows terminal with --role student, --role teacher, --role admin, --check-save or --verify-owner.')
 if(process.env.DEBUG||process.env.PWDEBUG||process.env.NODE_DEBUG||process.env.NODE_OPTIONS||process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')
  throw new InputError('Debug output or unsafe runtime settings detected. Use a clean Windows terminal.')
 phase='staging configuration'
 const {url,key}=load()
 phase='private role-file check'
 preflight()
 console.log('Private ACL, exclusive access and atomic save probe passed.')
 if(probeOnly)process.exit(0)
 input=terminal()
 console.log('Staging recovery. Reference, mode and final confirmation are visible. All other entries are masked.')
 console.log('Paste one field at a time with Ctrl+Shift+V or right-click, then Enter. Ctrl+C cancels.')
 if(singleRole)console.log('Selected role only:',singleRole,'. Use rotate only after the compromised staging secret has been retired. Use verify to finish a previously changed password.')
 else if(ownerOnly)console.log('Owner verification only. No password updates, admin key or other account checks. A successful login is followed by global logout and local save.')
 else console.log('rotate changes a password after confirmation. verify checks an already changed password. skip leaves the account untouched.')
 const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:async(resource,init)=>{
   const address=new URL(typeof resource==='string'?resource:resource.url||resource)
   check(address.origin===url)
   const response=await fetch(address,{...init,redirect:'error',signal:AbortSignal.timeout(15000)})
   status=response.status
   return response
  }}}
 const complete=await recover({ownerOnly,singleRole,ask:input.ask,log:line=>console.log(line),url,read,save,
  stage:name=>{phase=name;status=undefined},
  makeAdmin(secret){
   const api=createClient(url,secret,options).auth.admin
   return {
    async identity(id){const {data,error}=await api.getUserById(id);check(!error);return data.user},
    async update(id,password){const {data,error}=await api.updateUserById(id,{password});check(!error);return data.user}
   }
  },
  makeAuth(){
   const client=createClient(url,key,options)
   return {
    async login(email,password){
     const {data,error}=await client.auth.signInWithPassword({email,password})
     check(!error&&data.session)
     return data.session
    },
    async role(){const {data,error}=await client.rpc('ln_portal_role');check(!error);return data},
    async revoke(session){
     const response=await options.global.fetch(url+'/auth/v1/logout?scope=global',{
      method:'POST',headers:{apikey:key,Authorization:'Bearer '+session.access_token}})
     check(response.ok)
    }
   }
  }
 })
 input.close()
 input=null
 if(singleRole)console.log(singleRole,complete?'verified and saved.':'skipped.','No other account was contacted.')
 else if(ownerOnly)console.log('Owner verified and saved. No other role was contacted.')
 else if(complete){
  phase='hosted verification'
  console.log('Running fresh V10 authentication and access tests.')
  const result=spawnSync(process.execPath,['tests/hosted-v9.mjs'],{stdio:'inherit',windowsHide:true})
  check(result.status===0)
 }else console.log('Partial run. Finish all four roles before running npm.cmd run test:hosted.')
}catch(error){
 const help={
  'staging configuration':'Check .env.staging.local and production exclusion in .env.local.',
  'private role-file check':'Run powershell.exe -NoProfile -File .\\staging\\check-local.ps1 to check file permissions and formatting.',
  'protected local save':'Close stale editor tabs. Check the hosted audit event before using verify.',
  'staging identity lookup':'Confirm the staging UUID and administrator access. No update requested for this role.',
  'fresh sign-in':'Sign-in failed. Check the password-change audit event before retrying.',
  'global session revocation':'Global logout unconfirmed. Review the session in staging before continuing.',
  'server role':'Check the server role assignment privately. No role was changed.'
 }
 const detail=error instanceof InputError?error.message:help[phase.split(' / ').at(-1)]||'Check the stage above. Review Auth events before retrying a change.'
 if(phase.endsWith('/ protected local save'))console.error('Hosted sign-in, identity, role and global logout succeeded before this local error. Do not rotate again.')
 console.error('Stopped at',phase,status?'HTTP '+status:'',detail)
 process.exitCode=1
}finally{input?.close()}
