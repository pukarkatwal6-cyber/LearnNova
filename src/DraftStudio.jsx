import React,{useState} from 'react'
import {blankDraft,dimensions,lessonFields,validateDraft} from './academicDraft.js'

const label=k=>k[0].toUpperCase()+k.slice(1).replace(/[A-Z]/g,x=>' '+x.toLowerCase())
export default function DraftStudio({group}){
 const [draft,set]=useState(()=>blankDraft(group))
 const [index,select]=useState(0)
 const [message,say]=useState('')
 const [preview,show]=useState(null)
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
  <p>Local only. Download before changing tabs or groups. No publication or student information.</p>
  <label>Import draft JSON<input type="file" accept=".json" onChange={read}/></label>
  {dimensions.map(k=><label key={k}>{label(k)}<input maxLength={4000} value={draft[k]} onChange={e=>change({...draft,[k]:e.target.value})}/></label>)}
  <button type="button" disabled={draft.lessons.length>=100} onClick={add}>Add draft lesson</button>
  {current&&<>
   <label>Edit lesson<select value={index} onChange={e=>select(Number(e.target.value))}>
    {draft.lessons.map((l,i)=><option key={l.id} value={i}>{i+1}. {l.lesson||'Untitled'}</option>)}
   </select></label>
   {lessonFields.map(k=><label key={k}>{label(k)}<textarea maxLength={4000} value={current[k]||''} onChange={e=>update({...current,[k]:e.target.value})}/></label>)}
  </>}
  <button type="button" onClick={validate}>Validate draft</button>
  <p role="status">{message}</p>
  {preview&&<>
   <button type="button" onClick={download}>Download reviewed draft</button>
   {preview.lessons.map(l=><section key={l.id}><h4>{l.unit} · {l.lesson}</h4><p>{l.objective}</p><p>{l.explanation}</p><p>{l.example}</p><p>{l.practice}</p><p>{l.assessment}</p><p>{l.rubric}</p></section>)}
  </>}
 </details>
}
