import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {load} from './config.mjs'
import {terminal} from './recovery-input.mjs'
const hash=b=>createHash('sha256').update(b).digest('hex')
let stage='target or certificate',io
try{
 const {url}=load()
 if(hash(url)!=='3e1c2965e408f8421080f9e7950210bb77d503b0f87f2ecb7a0f253bc2b940ba')throw Error()
 const ca=join(process.env.USERPROFILE,'Downloads','learnnova-staging.crt')
 readFileSync(ca)
 const env=Object.fromEntries(Object.entries(process.env).filter(([k])=>!/^(PG|PSQL)/i.test(k)))
 const ddl=process.argv[2]==='--ddl-only'
 if(process.argv.length!==(ddl?3:2))throw Error()
 const sql=readFileSync(ddl?'staging/inspect-campus-ddl.sql':'staging/inspect-campus.sql','utf8')
 stage='masked input'
 io=terminal()
 const pw=await io.ask('Staging database password',true)
 io.close()
 io=null
 if(!pw)throw Error()
 stage='connection or schema inspection'
 const r=spawnSync('C:/Program Files/PostgreSQL/19/bin/psql.exe',
  ['-X','-w','-qAt','-v','ON_ERROR_STOP=1','-h','db.'+new URL(url).hostname,'-p','5432','-U','postgres','-d','postgres'],
  {input:sql,encoding:'utf8',windowsHide:true,timeout:45000,env:{...env,PGPASSWORD:pw,PGSSLROOTCERT:ca,
   PGSSLMODE:'verify-full',PGCONNECT_TIMEOUT:'12',PGOPTIONS:'-c default_transaction_read_only=on'}})
 if(r.status!==0){
  if(/password authentication failed/i.test(r.stderr))stage='authentication'
  else if(/certificate/i.test(r.stderr))stage='TLS certificate'
  else if(/permission denied/i.test(r.stderr))stage='read permissions'
  else if(/does not exist/i.test(r.stderr))stage='missing prerequisite'
  throw Error()
 }
 stage='report validation'
 const result=JSON.parse(r.stdout)
 const keys=Object.keys(result)
 if(keys.length!==(ddl?9:18)||!keys.every(k=>/^[a-z_]+$/.test(k)&&typeof result[k]==='boolean'))throw Error()
 if(ddl){
  for(const k of keys)console.log(k,result[k])
 }else{
 const failed=keys.filter(k=>!result[k])
 console.log('Read-only checks passed',keys.length-failed.length,'of',keys.length)
 if(failed.length){console.log('Review required',failed.join(', '));process.exitCode=1}
 }
}catch{console.error('Stopped during '+stage+'. No private details logged.');process.exitCode=1}
finally{io?.close()}
