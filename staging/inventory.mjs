import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {createReadStream,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

export async function inspect(file,bin){
 const hash=createHash('sha256')
 for await(const chunk of createReadStream(file))hash.update(chunk)
 const restore=(args,discard=false)=>{
  const r=spawnSync(join(bin,'pg_restore.exe'),[...args,file],{
   windowsHide:true,encoding:'utf8',maxBuffer:128*1024*1024,
   stdio:['ignore',discard?'ignore':'pipe','pipe']})
  if(r.status!==0)throw Error('Incomplete archive decode')
  return r.stdout
 }
 restore(['-f','-'],true)
 const toc=restore(['--list'])
 for(const table of ['auth users','public student_progress','public ln_members','storage buckets','storage objects']){
  if(!toc.includes('TABLE DATA '+table+' '))throw Error('Missing required table')
 }
 function inventory(table,keys){
  const lines=restore(['-a','-n','storage','-t',table,'-f','-']).split(/\r?\n/)
  const start=lines.findIndex(l=>l.startsWith('COPY storage.'+table+' ('))
  const end=lines.indexOf('\\.',start+1)
  if(start<0||end<=start)throw Error('Missing Storage data')
  const columns=lines[start].split('(')[1].split(')')[0].split(', ')
  if(!keys.every(k=>columns.includes(k)))throw Error('Unsupported Storage schema')
  return lines.slice(start+1,end).map(row=>{
   const values=row.split('\t')
   if(values.length!==columns.length)throw Error('Malformed metadata')
   return Object.fromEntries([...keys,'updated_at','version','metadata'].filter(k=>columns.includes(k)).map(k=>[k,values[columns.indexOf(k)]]))
  })
 }
 const buckets=inventory('buckets',['id','public'])
 const objects=inventory('objects',['bucket_id','name'])
 const ids=new Set(buckets.map(b=>b.id))
 if(objects.some(o=>!ids.has(o.bucket_id)))throw Error('Unmatched objects')
 return {verifiedAt:new Date().toISOString(),sha256:hash.digest('hex'),format:'PostgreSQL COPY text escaping',buckets,objects,objectBytesVerified:false,restoreVerified:false}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{
  const report=await inspect(process.argv[2],process.argv[3])
  writeFileSync(process.argv[2]+'.inventory.json',JSON.stringify(report),{flag:'wx'})
  console.log('Archive decoded. Buckets:',report.buckets.length,'Objects:',report.objects.length,'Storage bytes and restore still unverified.')
 }catch{console.error('Archive verification incomplete. No private metadata displayed.');process.exitCode=1}
}
