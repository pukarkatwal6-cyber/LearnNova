import {supabase} from './supabase.js'
import React,{useState} from 'react'
import {blankDraft,dimensions,lessonFields,validateDraft} from './academicDraft.js'

const label=k=>k[0].toUpperCase()+k.slice(1).replace(/[A-Z]/g,x=>' '+x.toLowerCase())
export default function DraftStudio({group}){
 const [draft,set]=useState(()=>blankDraft(group))
 const [index,select]=useState(0)
 const [message,say]=useState('')
 const [preview,show]=useState(null)
 const online=supabase&&import.meta.env.VITE_V10_CURRICULUM==='true'
 const [rows,list]=useState([])
 const [busy,lock]=useState(false)
 async function sync(step,target){
  lock(true)
  try{
   if(step){
    const note=step==='approved'?window.prompt('Document academic approval and redistribution rights. Leave blank to cancel.'):null
    if(step==='approved'&&!note?.trim())return
    if(['published','retired'].includes(step)&&!window.confirm('Change the active curriculum for this group?'))return
    const result=await supabase.rpc('ln_revision_step',{gid:group.id,step,target,doc:step==='draft'?preview:null,note})
    if(result.error)return say('Change declined. Check your role and refresh revisions.')
   }
   const result=await supabase.from('ln_revisions').select('*').eq('cohort',group.id).order('created_at',{ascending:false})
   if(result.error)return say('Could not refresh. Check revisions before retrying.')
   list(result.data)
   say('Revisions refreshed.')
  }catch{say('Connection interrupted. Refresh before retrying.')}
  finally{lock(false)}
 }
 const current=draft.lessons[index]
 function change(next){set(next);show(null);say('')}
 function update(item){change({...draft,lessons:draft.lessons.map((l,i)=>i===index?item:l)})}
 function add(){
  select(draft.lessons.length)
  change({...draft,lessons:[...draft.lessons,{id:crypto.randomUUID()}]})
 }
 function validate(){
  try{show(validateDraft(JSON.stringify(draft),group));say('Structure valid. Academic and rights review still required.')}
  catch(error){say(error.message)}
 }
 async function read(e){
  const file=e.target.files[0]
  e.target.value=''
  if(!file)return
  if(file.size>256000)return say('Choose a file up to 256 KB.')
  try{
   const next=validateDraft(await file.text(),group)
   if((draft.lessons.length||dimensions.some(k=>draft[k]))&&!window.confirm('Replace the current local draft?'))return
   change(next);select(0);say('Imported for review.')
  }catch(error){say(error.message)}
 }
 function download(){
  const url=URL.createObjectURL(new Blob([JSON.stringify(preview)],{type:'application/json'}))
  const a=document.createElement('a');a.href=url;a.download='curriculum-draft.json';a.click()
  setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 return <details className="panel course-guide">
  <summary>Curriculum draft studio</summary>
  <p>{group.institution} / {group.program} / {group.semester} / {group.name}</p>
  {online?<fieldset disabled={busy}>
   <legend>Group revisions</legend>
   <button type="button" onClick={()=>sync()}>Refresh revisions</button>
   {preview&&<button type="button" onClick={()=>sync('draft')}>Save new revision</button>}
   {rows.map(r=><section key={r.id}>
    <strong>{r.subject} / {r.document.version} / #{r.revision} / {r.state}</strong>
    <button type="button" onClick={()=>{
     if(window.confirm('Replace editor contents with this revision?')){
      try{change(validateDraft(JSON.stringify(r.document),group));select(0)}
      catch{say('Unsupported revision.')}
     }
    }}>Open for review or correction</button>
    {({draft:['review'],review:['approved'],approved:['published'],published:['retired'],retired:['published']}[r.state]||[]).map(step=>
     <button type="button" key={step} onClick={()=>sync(step,r.id)}>Move to {step}</button>)}
   </section>)}
  </fieldset>:<p>Local only. Download before changing tabs or groups. No publication or student information.</p>}
  <label>Import draft JSON<input type="file" accept=".json" onChange={read}/></label>
  {dimensions.map(k=><label key={k}>{label(k)}<input maxLength={4000} value={draft[k]} onChange={e=>change({...draft,[k]:e.target.value})}/></label>)}
  <button type="button" disabled={draft.lessons.length>=100} onClick={add}>Add draft lesson</button>
  {current&&<>
   <label>Edit lesson<select value={index} onChange={e=>select(Number(e.target.value))}>
    {draft.lessons.map((l,i)=><option key={l.id} value={i}>{i+1}. {l.lesson||'Untitled'}</option>)}
   </select></label>
   <label>Exact check answers (case sensitive, separate alternatives with |). Leave empty for ungraded rubric reflection.
    <input maxLength={1000} value={current.accepted||''} onChange={e=>{
     const next={...current}
     if(e.target.value)next.accepted=e.target.value
     else delete next.accepted
     update(next)
    }}/>
   </label>
   {lessonFields.map(k=><label key={k}>{label(k)}<textarea maxLength={4000} value={current[k]||''} onChange={e=>update({...current,[k]:e.target.value})}/></label>)}
  </>}
  <button type="button" onClick={validate}>Validate draft</button>
  <p role="status">{message}</p>
  {preview&&<>
   <button type="button" onClick={download}>Download reviewed draft</button>
   {preview.lessons.map(l=><section key={l.id}><h4>{l.unit} · {l.lesson}</h4><p>{l.objective}</p><p>{l.explanation}</p><p>{l.example}</p><p>{l.practice}</p><p>{l.assessment}</p><p>{l.rubric}</p><p>{l.accepted?'Private key · '+l.accepted:'Reflection'}</p></section>)}
  </>}
 </details>
}
