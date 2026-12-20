import React,{useState,useEffect} from 'react'
import {BookOpen,Activity,CalendarDays,Megaphone,Play,Check,Bookmark,NotebookPen,Target,ListChecks,FlaskConical,Info,Timer,Pause,RotateCcw,Layers,ArrowRight,FileText} from 'lucide-react'
import {getLesson,allSubjects} from './curriculum.js'
import {labGroups} from './learningResources.js'
import {labMap} from './Labs.jsx'
import {RelatedVideos} from './LabLibrary.jsx'
import {Intro,Jump,Meter,TileIcon,courseStats} from './Learning.jsx'
import {supabase} from './supabase.js'

export function useSaved(key,initial){
 const [value,set]=useState(()=>{try{return JSON.parse(localStorage.getItem(key))??initial}catch{return initial}})
 const [error,fail]=useState(false)
 useEffect(()=>{try{localStorage.setItem(key,JSON.stringify(value));fail(false)}catch{fail(true)}},[value,key])
 return [value,set,error]
}
export function Ring({value,label}){
 return <div className="ring-box"><strong style={{'--angle':value+'%'}}>{value}%</strong><span>{label}</span></div>
}
export function HomeRail({p,P,go,user}){
 const tasks=p.tasks.filter(t=>t.date===new Date().toLocaleDateString('en-CA'))
 const recent=[['completed','Completed'],['reviews','Reviewed'],['practiced','Practised']].flatMap(([key,label])=>
  Object.entries(p[key]).map(([id,at])=>({label,at,id}))).sort((a,b)=>b.at-a.at).slice(0,3)
 const [news,set]=useState([])
 useEffect(()=>{
  if(!user||user.is_anonymous)return
  let active=true
  supabase.from('ln_announcements').select('id,body,published').order('published',{ascending:false}).limit(2)
   .then(({data})=>{if(active)set(data||[])})
  return ()=>{active=false}
 },[user?.id])
 return <div className="rail">
  <section className="panel"><h3><CalendarDays/>Today's plan</h3>
   {tasks.map(t=><label className="tick" key={t.id}><input type="checkbox" checked={t.done} onChange={()=>P(o=>({...o,tasks:o.tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x)}))}/>{t.done?<s>{t.title}</s>:t.title}</label>)}
   {!tasks.length&&<p>Nothing planned for today.</p>}
   <button className="text-btn" onClick={()=>go('planner')}>Study planner <ArrowRight size={16}/></button>
  </section>
  <section className="panel"><h3><Activity/>Recent activity</h3>
   {recent.map(({label,id,at})=><p className="activity" key={label+id}><Check size={17}/><span>{label} · {getLesson(id)?.title}<small>{new Date(at).toLocaleDateString()}</small></span></p>)}
   {!recent.length&&<p>Complete a lesson or practise a question to see it here.</p>}
  </section>
  <section className="panel"><h3><Megaphone/>Announcements</h3>
   {news.map(n=><p className="note-box" key={n.id}>{n.body}</p>)}
   {!news.length&&<p>{user?'No announcements to show.':'Sign in to see group updates.'}</p>}
   <button className="text-btn" onClick={()=>go('campus')}>View campus <ArrowRight size={16}/></button>
  </section>
 </div>
}
export function LessonRoom({uid,l,p,step,select,stages,back,next,lesson,go,children}){
 const s=allSubjects.find(x=>x.id===l.subject)
 const {count,percent}=courseStats(s,p)
 const [notes,save,error]=useSaved('ln-notes-'+uid+'-'+l.id,'')
 const [mark,pin]=useSaved('ln-bookmark-'+uid+'-'+l.id,false)
 const [open,toggle]=useState(false)
 return <>
  <header className="course-banner"><TileIcon id={s.id}/><div><h1>{s.name}</h1><p>{s.units.length} units · {s.short}</p></div>
   <div className="banner-meter"><div className="shelf">Unit progress <b>{percent}%</b></div><Meter value={percent}/></div>
   <button className="secondary" onClick={back}>Unit list</button>
  </header>
  <div className="workbench">
   <section className="panel outline"><h3><ListChecks/>Units &amp; lessons</h3>
    {s.units.map((unit,i)=><button key={i} aria-current={i+1===l.unit?'step':undefined} onClick={()=>lesson(s.id+'-'+(i+1))}>
     {p.completed[s.id+'-'+(i+1)]?<Check size={17}/>:<span>{i+1}</span>}{unit.title}</button>)}
   </section>
   <div className="panel lesson-panel">
    <div className="shelf"><b className="tag">Unit {l.unit} · Lesson</b>
     <button className="text-btn" aria-pressed={mark} onClick={()=>pin(!mark)}><Bookmark size={17} fill={mark?'currentColor':'none'}/>{mark?'Saved':'Bookmark'}</button>
     <button className="text-btn" onClick={()=>toggle(!open)}><NotebookPen size={17}/>Notes</button></div>
    {open&&<label>Personal notes · {error?'Could not save':'Saved on this device'}<textarea rows={4} value={notes} onChange={e=>save(e.target.value)}/></label>}
    <h2>{l.title}</h2>
    <nav className="steps">{stages.map((name,i)=><button key={name} aria-pressed={step===i} onClick={()=>select(i)}>{name}</button>)}</nav>
    {step===0&&<section className="objectives"><h3><Target/>Learning objectives</h3>{l.topics.map(t=><div key={t}><Check size={16}/>{t}</div>)}</section>}
    {children}
    <div className="lesson-bottom"><button className="secondary" onClick={()=>step?select(step-1):l.unit>1?lesson(s.id+'-'+(l.unit-1)):back()}>Previous</button><small>{step+1} / {stages.length}</small><button className="primary" onClick={()=>step<4?select(step+1):next()}>{step<4?'Continue':'Next lesson'}<ArrowRight size={16}/></button></div>
   </div>
   <div className="rail"><section className="panel"><h3><Target/>Course progress</h3><Ring value={percent} label={count+' of '+s.units.length+' completed'}/></section>
    <section className="panel"><h3>Quick actions</h3>
     <Jump icon={Play} onClick={()=>select(3)}>Take quiz</Jump>
     <Jump icon={FlaskConical} onClick={()=>select(1)}>Explore</Jump>
     <Jump icon={NotebookPen} onClick={()=>toggle(!open)}>Notes</Jump>
     <Jump icon={FileText} onClick={()=>go('exam')}>Past questions</Jump>
    </section>
    <RelatedVideos lessonId={l.id} compact/>
   </div>
  </div>
 </>
}
export function LabRoom({id,open,lesson,go,uid}){
 const group=labGroups.find(g=>g.labs.some(x=>x[0]===id))
 const [,title,desc,source]=group.labs.find(x=>x[0]===id)
 const unit=getLesson(source)
 const Lab=labMap[id]
 const [tab,pick]=useState('Experiment')
 const [done,save]=useSaved('ln-lab-'+uid,{})
 const count=group.labs.filter(x=>done[x[0]]).length
 return <>
  <Intro title={group.subject.name+' · Interactive lab'} subtitle={desc} icon={FlaskConical}/>
  <div className="shelf"><nav className="steps">{['Experiment','Exercises','Theory','Resources'].map(n=><button key={n} aria-pressed={tab===n} onClick={()=>pick(n)}>{n}</button>)}</nav>
  <button className="secondary" onClick={()=>go('labs')}>All labs</button></div>
  <div className="workbench">
   <section className="panel outline"><h3><FlaskConical/>Experiments</h3>{group.labs.map(([key,name],i)=><button key={key} aria-current={key===id?'step':undefined} onClick={()=>open(key)}>{done[key]?<Check size={16}/>:<span>{i+1}</span>}{name}</button>)}</section>
   <div className="panel lab-room"><div hidden={tab!=='Experiment'}><Lab/></div>
    {tab==='Exercises'&&<><h2>{title}</h2><p>{unit.paper}</p><details><summary>Show hint</summary>{unit.hint}</details><button className="primary" onClick={()=>lesson(source)}>Open lesson</button></>}
    {tab==='Theory'&&<><h2>{unit.title}</h2><p>{unit.concept}</p><div className="note-box">{unit.example}</div></>}
    {tab==='Resources'&&<><Jump icon={BookOpen} onClick={()=>lesson(source)}>Study related lesson</Jump><RelatedVideos lessonId={source}/></>}
   </div>
   <div className="rail">
    <section className="panel"><h3><Info/>Instructions</h3><p>{desc}</p><Jump icon={BookOpen} onClick={()=>lesson(source)}>Study related lesson</Jump></section>
    <section className="panel"><h3><Target/>Lab progress</h3><p>{count} / {group.labs.length} experiments</p>
     <Meter value={Math.round(count/group.labs.length*100)}/>
     <button className="primary" aria-pressed={!!done[id]} onClick={()=>save({...done,[id]:!done[id]})}>{done[id]?'Undo completion':'Mark complete'}</button></section>
    <section className="panel"><h3><Layers/>Concepts</h3>{unit.topics.map(t=><span key={t} className="tag">{t}</span>)}</section>
   </div>
  </div>
 </>
}
export function PracticeRail({items,index,select,complete}){
 const [remaining,set]=useState(1500),[run,start]=useState(false)
 useEffect(()=>{
  if(!run)return
  const until=Date.now()+remaining*1000
  const timer=setInterval(()=>{const left=Math.max(0,Math.ceil((until-Date.now())/1000));set(left);if(!left)start(false)},500)
  return ()=>clearInterval(timer)
 },[run])
 const count=items.filter(x=>complete[x.id]).length
 return <div className="rail">
  <section className="panel"><h3><Timer/>Time remaining</h3><div className="shelf"><h2>{Math.floor(remaining/60)}:{String(remaining%60).padStart(2,'0')}</h2>
   <button className="secondary" aria-label={run?'Pause timer':'Start timer'} onClick={()=>start(!run)}>{run?<Pause/>:<Play/>}</button>
   <button className="secondary" aria-label="Reset timer" onClick={()=>{start(false);set(1500)}}><RotateCcw/></button></div><Meter value={remaining/15}/></section>
  <section className="panel"><h3>Question navigator</h3><div className="numbers">{items.map((x,i)=><button key={x.id} aria-current={index===i?'step':undefined} className={complete[x.id]?'answered':''} onClick={()=>select(i)}>{i+1}</button>)}</div></section>
  <section className="panel"><h3><Target/>Your progress</h3><p>{count} / {items.length} practised</p><Meter value={Math.round(count/items.length*100)}/></section>
 </div>
}
