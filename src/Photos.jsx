import React,{useEffect,useState} from 'react'
import {supabase as db} from './supabase.js'
import {Button,Field,Notice,confirmAction} from './UI.jsx'
const bucket=()=>db.storage.from('ln-campus')
const types={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}
export function Photo({path,...props}){
 const [url,set]=useState('')
 useEffect(()=>{
  if(!path?.startsWith('campus/'))return
  let alive=true,src
  bucket().download(path).then(({data})=>{
   if(alive&&data){src=URL.createObjectURL(data);set(src)}
  }).catch(()=>{})
  return ()=>{alive=false;if(src)URL.revokeObjectURL(src)}
 },[path])
 const source=path?.startsWith('campus/')?url:path
 return <img {...props} referrerPolicy="no-referrer" src={source||'/campus.png'}
  onError={e=>{if(e.currentTarget.getAttribute('src')!=='/campus.png')e.currentTarget.src='/campus.png'}}/>
}
export function Photos({institutions,refresh}){
 const [selected,pick]=useState(()=>institutions[0]?.name||'')
 const row=institutions.find(i=>i.name===selected)||institutions[0]
 if(!row)return null
 return <section><h3>Campus photograph</h3>
  <Field label="Institution"><select value={row.name} onChange={e=>pick(e.target.value)}>
   {institutions.map(i=><option key={i.name}>{i.name}</option>)}
  </select></Field>
  <Editor key={row.name} row={row} refresh={refresh}/>
 </section>
}
function Editor({row,refresh}){
 const [external,link]=useState('')
 const [file,choose]=useState(),[url,set]=useState(''),[busy,wait]=useState(false),[error,report]=useState(''),[notice,notify]=useState('')
 useEffect(()=>{
  if(!file){set('');return}
  const src=URL.createObjectURL(file);set(src)
  return ()=>URL.revokeObjectURL(src)
 },[file])
 async function save(remove){
  if(remove&&!await confirmAction('Remove this photograph and restore the default campus image?'))return
  wait(true);report('');notify('')
  let path=null,uploaded=false,linked=false
  try{
   if(!remove&&external){
    if(new URL(external).protocol!=='https:')throw Error()
    path=external
   }else if(!remove){
    const decoded=await createImageBitmap(file);decoded.close()
    path='campus/'+crypto.randomUUID()+'.'+types[file.type]
    const result=await bucket().upload(path,file,{upsert:false,contentType:file.type})
    if(result.error)throw result.error
    uploaded=true
   }
   let query=db.from('ln_institutions').update({campus_photo:path}).eq('name',row.name)
   query=row.campus_photo?query.eq('campus_photo',row.campus_photo):query.is('campus_photo',null)
   const result=await query.select('name').single()
   if(result.error)throw result.error
   linked=true

   if(row.campus_photo?.startsWith('campus/')){
    const deleted=await bucket().remove([row.campus_photo])
    if(deleted.error)report('The previous private file could not be removed.')
   }
   window.dispatchEvent(new Event('campus-change'))
   await refresh()
   choose(null);link('')
   notify(remove?'Default photograph restored.':'Photograph saved.')
  }catch{
   report('Could not complete the change. Check the image, permissions and campus migration, then refresh.')
   if(uploaded&&!linked)await bucket().remove([path]).catch(()=>{})
  }finally{wait(false)}
 }
 return <fieldset disabled={busy}>
  <Photo key={url||row.campus_photo} className="vpreview" path={url||(external.startsWith('https://')?external:row.campus_photo)} alt={row.name+' campus preview'}/>
  <Field label="Choose a JPEG, PNG or WebP up to 5 MB"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>{
   const f=e.target.files[0];e.target.value=''
   if(!f)return
   const valid=Object.hasOwn(types,f.type)&&f.size<=5242880
   link('');report(valid?'':'Choose a supported image up to 5 MB.');choose(valid?f:null);notify('')
  }}/></Field>
  <details><summary>Use an existing HTTPS image</summary>
   <Field label="Public image URL"><input type="url" maxLength={2048} value={external}
    placeholder="https://" onChange={e=>{choose(null);link(e.target.value.trim())}}/></Field>
  </details>
  <Button disabled={!file&&!external.startsWith('https://')} onClick={()=>save(false)}>{busy?'Saving…':row.campus_photo?'Replace photograph':'Save photograph'}</Button>
  {file&&<Button onClick={()=>choose(null)}>Cancel preview</Button>}
  {row.campus_photo&&<Button onClick={()=>save(true)}>Remove and restore default</Button>}
  {notice&&<Notice>{notice}</Notice>}{error&&<Notice error>{error}</Notice>}
 </fieldset>
}
