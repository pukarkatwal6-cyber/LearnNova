import {spawnSync} from 'node:child_process'
import {readFileSync,writeFileSync,existsSync} from 'node:fs'
import {join,resolve,dirname} from 'node:path'
import {terminal} from './recovery-input.mjs'
import {load} from './config.mjs'
import {inspect} from './inventory.mjs'
import {rehearse} from './rehearse.mjs'
import {exportObjects} from './export-storage.mjs'
import {plan,sha} from './v10-plan.mjs'
import {fingerprint,gate} from './campus-gate.mjs'

const [file,host]=process.argv.slice(2)
const bin='C:/Program Files/PostgreSQL/19/bin'
const env=process.env
let stage='target and configuration',io
try{
 const {url}=load()
 if(sha(url)!=='3e1c2965e408f8421080f9e7950210bb77d503b0f87f2ecb7a0f253bc2b940ba'||
    host!=='db.'+new URL(url).hostname||env.PGSSLMODE!=='verify-full'||!env.PGSSLROOTCERT||
    env.PGOPTIONS!=='-c default_transaction_read_only=on'||env.NODE_DEBUG||
    dirname(dirname(resolve(file)))!==resolve(env.LOCALAPPDATA)||existsSync(file))throw Error()
 const sql=plan()
 stage='private database input'
 io=terminal()
 const pw=await io.ask('Staging database password',true)
 io.close()
 io=null
 if(!pw)throw Error()
 function run(tool,args,input,write=false){
  const r=spawnSync(join(bin,tool+'.exe'),args,{input,encoding:'utf8',windowsHide:true,timeout:180000,
   env:{...env,PGPASSWORD:pw,PGOPTIONS:write?'-c statement_timeout=30000':env.PGOPTIONS}})
  if(write){
   const passed=(r.stdout||'').split(/\r?\n/).filter(s=>/^(PREFLIGHT_OK|(COMMITTED|VERIFIED)_(curriculum|practice))$/.test(s))
   for(const status of passed)console.log(status)
   writeFileSync(file+'.status.json',JSON.stringify({passed,exit:r.status,at:new Date().toISOString()}),{flag:'wx'})
   if(passed.length!==5)stage='transaction or verification'
   if(passed.length!==5&&r.status===0)throw Error()
  }
  if(r.status!==0){
   const code=r.stderr?.match(/ERROR:\s+([0-9A-Z]{5})\b/)?.[1]
   if(code)console.error('SQLSTATE',code)
   throw Error()
  }
  return r.stdout.trim()
 }
 const connect=['-w','-h',host,'-p','5432','-U','postgres','-d','postgres']
 const query=(input,write=false)=>run('psql',[...connect,'-X','-qAt','-v','ON_ERROR_STOP=1','-v','VERBOSITY=sqlstate'],input,write)
 stage='V9 baseline and role checks'
 const prior=query('select '+fingerprint+';')
 query(gate(prior,'bucket'))
 stage='read-only dump'
 run('pg_dump',[...connect,'-Fc','--lock-wait-timeout=10s','-f',file])
 stage='archive and Storage inventory'
 const report=await inspect(file,bin)
 writeFileSync(file+'.inventory.json',JSON.stringify(report),{flag:'wx'})
 if(report.buckets.length!==2||!['ln-v8','ln-campus'].every(id=>report.buckets.some(b=>b.id===id&&b.public==='f'))||report.objects.length)throw Error()
 console.log('Two private buckets, zero objects. Archive decoded.')
 stage='isolated recovery'
 await rehearse(file)
 await exportObjects(file,report,async()=>{throw Error()})
 stage='baseline drift check'
 query(gate(prior,'bucket'))
 if(sha(readFileSync(file))!==report.sha256)throw Error()
 stage='V10 migration'
 query(sql,true)
 console.log('V10 transactions and record checks passed.')
}catch{
 console.error('Stopped during '+stage+'. Keep recovery evidence. Do not rerun.')
 process.exitCode=1
}finally{io?.close()}
