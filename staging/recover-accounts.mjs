// Interactive Windows operator tool. No credentials in arguments, browser or output.
import {createInterface} from 'node:readline/promises'
import {Writable} from 'node:stream'
import {execFileSync,spawnSync} from 'node:child_process'
import {randomUUID} from 'node:crypto'
import {readFileSync,renameSync,openSync,writeFileSync,closeSync,fsyncSync,lstatSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {createClient} from '@supabase/supabase-js'
import {load} from './config.mjs'
import {accounts} from './bundle.mjs'
import {roleFields} from './role-fields.mjs'
import {rotateOne} from './rotation.mjs'

const file='.env.staging.roles.local'
const read=()=>readFileSync(file,'utf8')
const check=value=>{if(!value)throw Error('Stopped')}
function local(script,...args){
 execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-File','staging/'+script+'.ps1',...args],
  {windowsHide:true,stdio:'ignore'})
}
function save(raw,next){
 local('check-local')
 check(read()===raw)
 const nonce=randomUUID()
 local('private-temp',nonce)
 const tmp='.env.staging.roles.'+nonce+'.local'
 const stat=lstatSync(tmp)
 check(stat.isFile()&&stat.size===0&&stat.nlink===1)
 const fd=openSync(tmp,'r+')
 try{writeFileSync(fd,next,'utf8');fsyncSync(fd)}finally{closeSync(fd)}
 check(readFileSync(tmp,'utf8')===next&&read()===raw)
 renameSync(tmp,file)
 local('check-local')
 check(read()===next)
}

let phase='terminal and staging safeguards',input,role='',status
async function hidden(prompt){
 process.stdout.write(prompt+' (hidden) ')
 const value=await input.question('')
 process.stdout.write('\n')
 return value
}
try{
 process.chdir(fileURLToPath(new URL('../',import.meta.url)))
 check(process.platform==='win32'&&process.stdin.isTTY&&process.stdout.isTTY&&process.argv.length===2)
 check(!process.env.DEBUG&&!process.env.PWDEBUG&&!process.env.NODE_DEBUG&&!process.env.NODE_OPTIONS&&process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0')
 local('check-local')
 const {url,key}=load()
 const original=Object.values(roleFields(read()))
 input=createInterface({input:process.stdin,output:new Writable({write(_c,_e,done){done()}}),terminal:true,historySize:0})
 input.on('SIGINT',()=>{input.close();process.exitCode=1})
 console.log('Staging only. All entries hidden. Use a private terminal and password manager. Ctrl+C cancels.')
 phase='staging project confirmation'
 check(await hidden('Project reference from the staging dashboard:')===new URL(url).hostname.split('.')[0])
 const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false},
  global:{fetch:async(resource,init)=>{
   const address=new URL(typeof resource==='string'?resource:resource.url||resource)
   check(address.origin===url)
   const response=await fetch(address,{...init,redirect:'error',signal:AbortSignal.timeout(15000)})
   status=response.status
   return response
  }}}
 let admin
 console.log('Use rotate for a confirmed administrator change or verify for a password already changed in the dashboard.')
 console.log('Choose skip for an already completed account. Skipping prevents an automatic hosted run.')
 let count=0
 for(role of accounts){
  phase='mode selection'
  status=undefined
  const mode=await hidden(role+' — type rotate, verify or skip:')
  if(mode==='skip')continue
  check(['rotate','verify'].includes(mode))
  if(mode==='rotate'&&!admin){
   phase='administrator client'
   const secret=await hidden('Existing staging server secret key (never a personal token or database password):')
   check(/^sb_secret_[\w-]+$/.test(secret))
   const api=createClient(url,secret,options).auth.admin
   admin={
    async identity(id){const {data,error}=await api.getUserById(id);check(!error);return data.user},
    async update(id,password){const {data,error}=await api.updateUserById(id,{password});check(!error);return data.user}
   }
  }
  phase='private input'
  const uid=(await hidden(role+' user UUID from Authentication > Users:')).trim().toLowerCase()
  const password=await hidden('New unique 24–64 character password saved in your manager (letters and digits recommended):')
  check(!original.includes(password)&&password===await hidden('Repeat the new password:'))
  const client=createClient(url,key,options)
  await rotateOne({role,uid,password,raw:read(),admin:mode==='rotate'?admin:null,
   stage:name=>{phase=name;status=undefined},
   confirm:async r=>(await hidden('Existing staging identity matched. Type ROTATE '+r+' to change only this password:'))==='ROTATE '+r,
   auth:{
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
   },save})
  count++
  console.log(role,'fresh login, role, global logout and protected file update verified',new Date().toISOString())
 }
 input.close()
 if(count===accounts.length){
  phase='hosted verification'
  console.log('Running fresh V10 authentication and access tests.')
  const result=spawnSync(process.execPath,['tests/hosted-v9.mjs'],{stdio:'inherit',windowsHide:true})
  check(result.status===0)
 }else console.log('Partial run. Finish all four roles before running npm.cmd run test:hosted.')
}catch{
 console.error('Stopped:',role,phase,status?'HTTP '+status:'','— no secret details logged. Review Auth events before retrying.')
 process.exitCode=1
}finally{input?.close()}
