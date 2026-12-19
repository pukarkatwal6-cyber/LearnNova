import {readFileSync,readdirSync} from 'node:fs'
import {join} from 'node:path'
import {spawnSync} from 'node:child_process'
import {createClient} from '@supabase/supabase-js'
import {terminal} from './recovery-input.mjs'
import {load} from './config.mjs'
import {hash,gate,fingerprint,options,preflight} from './campus-gate.mjs'

let stage='target and recovery',io
try{
 const {url}=load()
 if(hash(url)!=='3e1c2965e408f8421080f9e7950210bb77d503b0f87f2ecb7a0f253bc2b940ba'||process.argv.length!==2||process.env.NODE_DEBUG||process.env.NODE_TLS_REJECT_UNAUTHORIZED==='0')throw Error()
 const root=process.env.LOCALAPPDATA
 const recovery=readdirSync(root).filter(x=>/^LearnNova-Recovery-[\da-f-]+$/i.test(x))
 if(!recovery.some(x=>hash(readFileSync(join(root,x,'staging.backup')))==='64581f1cecb5f8204949d93586b0d7265211fe76252daa32d688307766bf72c5'))throw Error()
 const ca=join(process.env.USERPROFILE,'Downloads','learnnova-staging.crt')
 readFileSync(ca)
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(PG|PSQL)/i.test(k)))
 stage='masked database prompt'
 io=terminal()
 const password=await io.ask('Staging database password',true)
 if(!password)throw Error()
 function query(sql,write=false){
  const r=spawnSync('C:/Program Files/PostgreSQL/19/bin/psql.exe',
   ['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate','-h','db.'+new URL(url).hostname,'-p','5432','-U','postgres','-d','postgres'],
   {input:sql,encoding:'utf8',windowsHide:true,timeout:90000,env:{...env,PGPASSWORD:password,
    PGSSLROOTCERT:ca,PGSSLMODE:'verify-full',PGCONNECT_TIMEOUT:'12',PGOPTIONS:'-c statement_timeout=30000 -c default_transaction_read_only='+(write?'off':'on')}})
  if(r.status!==0){
   const code=r.stderr?.match(/ERROR:\s+([0-9A-Z]{5})\b/)?.[1]
   if(code)console.error('SQLSTATE',code)
   throw Error()
  }
  return r.stdout.trim()
 }
 stage='read-only preflight'
 const [summary,prior]=query(preflight.replace('rollback;','select '+fingerprint+';\nrollback;')).split(/\r?\n/)
 const checks=Object.values(JSON.parse(summary))
 if(checks.length!==18||!checks.every(x=>x===true))throw Error()
 const sql=gate(prior,'apply')
 console.log('Pinned staging target, recovery hash, SQL hash and 18 preflight checks passed.')
 stage='campus transaction or commit confirmation'
 query(sql,true)
 console.log('Campus SQL committed.')
 stage='post-commit verification'
 query(gate(prior,'post'))
 console.log('Eight policies, four database role contexts and existing records verified.')
 stage='private bucket prompt'
 const key=await io.ask('Current staging server secret key for private bucket creation',true)
 if(!/^sb_secret_[\w-]+$/.test(key))throw Error()
 io.close()
 io=null
 stage='Storage API'
 const client=createClient(url,key,{auth:{autoRefreshToken:false,persistSession:false,detectSessionInUrl:false},global:{fetch:async(input,init)=>{
  if(String(input)!==url+'/storage/v1/bucket'||init.method!=='POST')throw Error()
  return fetch(input,{...init,redirect:'error',signal:AbortSignal.timeout(30000)})
 }}})
 const result=await client.storage.createBucket('ln-campus',options)
 if(result.error||!result.data)throw Error()
 stage='final bucket and permission verification'
 query(gate(prior,'bucket'))
 console.log('V9 verified. Private bucket, 5 MiB, JPEG/PNG/WebP, four roles and baseline passed.')
}catch{
 console.error('Stopped during '+stage+'. Keep evidence. Do not retry or run V10.')
 process.exitCode=1
}finally{io?.close()}
