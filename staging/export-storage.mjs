import {readFileSync,writeFileSync,mkdtempSync,copyFileSync,constants} from 'node:fs'
import {dirname,join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import {inspect} from './inventory.mjs'
import {load} from './config.mjs'
import {terminal} from './recovery-input.mjs'

const hash=b=>createHash('sha256').update(b).digest('hex')
export async function exportObjects(file,manifest,get){
 const dir=mkdtempSync(join(dirname(file),'objects-'))
 const objects=[]
 for(const {bucket_id,name,metadata} of manifest.objects){
  const parts=[bucket_id,...name.split('/')]
  if(bucket_id.includes('/')||parts.some(p=>!p||p==='.'||p==='..'||/[\\\x00-\x1f]/.test(p)))throw Error()
  const path=parts.map(encodeURIComponent).join('/')
  const index=objects.length
  const dest=join(dir,index+'.bin')
  const bytes=await get(path)
  const size=metadata?.match(/"size"\s*:\s*(\d+)/)?.[1]
  if(size!==undefined&&Number(size)!==bytes.length)throw Error()
  writeFileSync(dest,bytes,{flag:'wx'})
  const digest=hash(bytes)
  copyFileSync(dest,dest+'.restored',constants.COPYFILE_EXCL)
  if(hash(readFileSync(dest))!==digest||hash(readFileSync(dest+'.restored'))!==digest||hash(await get(path))!==digest)throw Error()
  objects.push({bucket_id,name,index,sha256:digest,size:bytes.length})
 }
 writeFileSync(join(dir,'verified.json'),JSON.stringify({archive:manifest.sha256,at:new Date().toISOString(),objects}),{flag:'wx'})
 return objects.length
}
async function backup(file){
 const manifest=await inspect(file,'C:/Program Files/PostgreSQL/19/bin')
 if(manifest.sha256!==JSON.parse(readFileSync(file+'.inventory.json')).sha256)throw Error()
 const {url}=load()
 let key
 if(manifest.objects.length){
  const io=terminal()
  try{key=await io.ask('Current staging secret key',true)}finally{io.close()}
  if(!/^sb_secret_[\w-]+$/.test(key))throw Error()
 }
 const count=await exportObjects(file,manifest,async path=>{
  const res=await fetch(url+'/storage/v1/object/authenticated/'+path,{
   redirect:'error',headers:{apikey:key,'accept-encoding':'identity'},signal:AbortSignal.timeout(120000)})
  if(res.status!==200)throw Error()
  return Buffer.from(await res.arrayBuffer())
 })
 console.log('Storage objects verified against inventory:',count)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{await backup(process.argv[2])}
 catch{console.error('Storage backup incomplete. No private details logged.');process.exitCode=1}
}
