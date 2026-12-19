// Post-migration only. Append synthetic records in the seeded staging cohort.
import {readFileSync,readdirSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createClient} from '@supabase/supabase-js'
import {load} from '../staging/config.mjs'
import {roleFields} from '../staging/role-fields.mjs'
import {email} from '../staging/bundle.mjs'
import {sha} from '../staging/v10-plan.mjs'
import {blankDraft,dimensions,lessonFields} from '../src/academicDraft.js'
import {exchange} from '../src/attempts.js'
import assert from 'node:assert/strict'

const sessions=[]
let stage='staging identity'
async function ok(call){
 const {data,error}=await call
 if(error)throw Error()
 return data
}
try{
 const {url,key}=load()
 assert.equal(sha(url),'3e1c2965e408f8421080f9e7950210bb77d503b0f87f2ecb7a0f253bc2b940ba')
 assert(!process.env.NODE_DEBUG&&process.env.NODE_TLS_REJECT_UNAUTHORIZED!=='0')
 const root=process.env.LOCALAPPDATA
 const newest=readdirSync(root).filter(x=>/^LearnNova-Recovery-[a-f0-9-]+$/i.test(x))
  .map(x=>join(root,x)).sort((a,b)=>statSync(b).birthtimeMs-statSync(a).birthtimeMs)[0]
 const file=join(newest,'staging.backup')
 const status=JSON.parse(readFileSync(file+'.status.json','utf8'))
 assert.equal(status.exit,0)
 assert.deepEqual(status.passed,['PREFLIGHT_OK','COMMITTED_curriculum','VERIFIED_curriculum','COMMITTED_practice','VERIFIED_practice'])
 assert.equal(sha(readFileSync(file)),JSON.parse(readFileSync(file+'.inventory.json','utf8')).sha256)
 execFileSync('powershell.exe',['-NoProfile','-File','staging/check-local.ps1'],{stdio:'ignore'})
 const passwords=roleFields(readFileSync('.env.staging.roles.local','utf8'))
 async function signIn(role){
  const client=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false},global:{fetch:(input,init)=>{
   assert.equal(new URL(input).origin,url)
   return fetch(input,{...init,redirect:'error',signal:AbortSignal.timeout(20000)})
  }}})
  const {user}=await ok(client.auth.signInWithPassword({email:email(role),password:passwords[role]}))
  sessions.push(client)
  assert.equal(await ok(client.rpc('ln_role')),role==='owner'?'super_admin':role)
  assert.equal(await ok(client.rpc('ln_photo_admin')),role==='owner')
  return {client,id:user.id}
 }
 stage='four role sessions'
 const {client:teacher,id:staff}=await signIn('teacher')
 const {client:admin}=await signIn('admin')
 const {client:owner}=await signIn('owner')
 const {client:a,id}=await signIn('student')
 const {client:b,id:second}=await signIn('student')
 assert.equal(second,id)
 stage='seeded cohort and private boundaries'
 const group=await ok(teacher.from('ln_groups').select('id,institution,program,semester').eq('institution','Demo North').eq('name','Alpha').eq('teacher',staff).single())
 const members=await ok(admin.from('ln_members').select('student').eq('cohort',group.id).eq('status','verified'))
 assert.deepEqual(members,[{student:id}])
 assert.equal((await a.from('ln_checks').select('logical_id').limit(1)).error?.code,'42501')
 const tag=crypto.randomUUID()
 const fill=keys=>Object.fromEntries(keys.map(k=>[k,'Synthetic '+k]))
 const doc={...blankDraft(group),...fill(dimensions),subject:'Staging QA '+tag,source:'Original staging fixture',rights:'Staging test only',
 lessons:[{...fill(lessonFields),id:'check',assessment:'Select A',accepted:'A'}]}
 const step=(client,step,target=null)=>ok(client.rpc('ln_revision_step',{gid:group.id,step,target,doc:step==='draft'?doc:null,note:'Synthetic staging workflow verification'}))
 stage='draft and independent review'
 const sid=await step(teacher,'draft')
 assert.ok(sid)
 await step(teacher,'review',sid)
 assert.deepEqual(await ok(a.from('ln_revisions').select('id').eq('id',sid)),[])
 await step(admin,'approved',sid)
 stage='publication'
 await step(admin,'published',sid)
 const assigned=async c=>(await ok(c.rpc('ln_read_curriculum'))).find(x=>x.snapshot===sid)
 const lesson=(await assigned(a)).lessons[0]
 assert.equal(lesson.accepted,undefined)
 assert.equal(lesson.assessment,undefined)
 stage='submission persistence and duplicate retry'
 const token=crypto.randomUUID()
 for(const c of [a,b])assert.equal(await ok(c.rpc('ln_submit_check',{sid,lid:'check',token,response:'A'})),true)
 assert.equal((await assigned(b)).lessons[0].attempts,1)
 await step(admin,'retired',sid)
 assert.equal(await assigned(a),undefined)
 console.log('Verified synthetic publication, submission replay and retirement.')
 stage='two-session practice synchronization'
 const subject='qa_'+tag
 const event={id:crypto.randomUUID(),student:id,subject,revision:1,family:0,seed:1,level:'guided',result:'calculation',occurred:new Date().toISOString()}
 await exchange(a,id,subject,[event])
 const fromB=await exchange(b,id,subject,[])
 assert.equal(fromB.length,1)
 assert.equal(fromB[0].id,event.id)
 const summary=async c=>ok(c.rpc('ln_practice_summary').eq('subject',subject).single())
 assert.equal((await summary(b)).recommendation,'retry')
 const corrected={...event,id:crypto.randomUUID(),result:'correct',occurred:new Date(Date.parse(event.occurred)+1000).toISOString()}
 await exchange(b,id,subject,[event,corrected])
 await exchange(b,id,subject,[event,corrected])
 const history=await exchange(a,id,subject,[])
 assert.equal(history.length,2)
 const stats=await summary(a)
 assert.equal(Number(stats.solved),1)
 assert.equal(Number(stats.attempts),2)
 assert.deepEqual(stats.missed,[])
 for(const c of [teacher,admin,owner]){
  assert.deepEqual(await ok(c.from('ln_practice_events').select('id').eq('subject',subject)),[])
  assert.deepEqual(await ok(c.rpc('ln_practice_summary').eq('subject',subject)),[])
 }
 console.log('Two independent learner sessions converged. Practice history, correction, replay and staff isolation passed.')
}catch{console.error('Stopped during '+stage+'. Preserve evidence.');process.exitCode=1}
finally{
 for(const c of sessions){
  try{await ok(c.auth.signOut({scope:'local'}))}
  catch{console.error('Test session logout unconfirmed');process.exitCode=1}
 }
}
