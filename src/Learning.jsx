import {LayoutGrid,List,Bookmark,ChartColumn,CheckCircle2} from 'lucide-react'
import {useSaved} from './Workspaces.jsx'
import {supabase} from './supabase.js'
import React,{useState} from 'react'
import {ArrowRight,BookOpen,Calculator,Check,ChevronRight,Code2,FileText,FlaskConical,MessagesSquare,Monitor,Play,Search,Sprout,Users,CalendarDays,Target,Clock,Brain,GraduationCap,Layers,NotebookPen} from 'lucide-react'
import {subjects,foundations} from './curriculum.js'
import CourseGuide from './CourseGuide.jsx'
import PracticeEngine from './PracticeEngine.jsx'

const icons={c:Code2,math:Calculator,it:Monitor,comm:MessagesSquare,soc:Users,foundation:Sprout}
export function Meter({value,label='Completion'}){
 return <span className="vbar" role="progressbar" aria-label={label} aria-valuenow={value}><i style={{width:value+'%'}}/></span>
}
export function TileIcon({id,icon:Icon=icons[id]||BookOpen}){
 return <span className={'tile-icon tone-'+id}><Icon size={27}/></span>
}
export function Intro({title,subtitle,children,icon:Icon=BookOpen}){
 return <header className="intro">
  <div><h1>{title}</h1><p>{subtitle}</p></div>
  {children||<Icon aria-hidden="true" className="intro-icon"/>}
 </header>
}
export function courseStats(s,p){
 const count=s.units.filter((_,i)=>p.completed[s.id+'-'+(i+1)]).length
 return {count,percent:Math.round(count*100/s.units.length)}
}
export function CourseGrid({p,openSubject,list=subjects,detail=false,saved={},toggle}){
 return <div className="vcards" aria-label="Subjects">{list.map(s=>{
  const {count,percent}=courseStats(s,p)
  return <article className="subject-card" key={s.id}>{detail&&<button className="bookmark" aria-label={"Bookmark "+s.name} aria-pressed={!!saved[s.id]} onClick={()=>toggle(s.id)}><Bookmark size={20} fill={saved[s.id]?"currentColor":"none"}/></button>}<button className="course-line" onClick={()=>openSubject(s.id)}>
   <span className="course-head"><TileIcon id={s.id}/>{!detail&&<ChevronRight className="round-arrow"/>}</span>
   <strong>{s.id==='it'?'Fundamentals of IT':s.id==='c'?'Computer Programming in C':s.name}</strong>
   
   <span className="course-total">{s.units.length} {s.id==='foundation'?'Lessons':'Units'}{detail&&<small><Layers size={15}/>{s.units.filter(u=>u.lab).length} interactive units</small>}</span>
   <span className="meter-row"><Meter value={percent}/><b>{percent}%</b></span>
  {detail&&<span className="open-course">Open <ArrowRight size={17}/></span>}</button></article>
 })}</div>
}
function AssignedCheck({snapshot,lesson}){
 const [response,set]=useState('')
 const [busy,lock]=useState(false)
 const [message,say]=useState('')
 const [token,renew]=useState(()=>crypto.randomUUID())
 async function submit(){
  lock(true)
  try{
   const {data,error}=await supabase.rpc('ln_submit_check',{sid:snapshot,lid:lesson.id,token,response})
   if(error)throw error
   say(data===null?'Reflection recorded. Compare your work with the criteria.':data?'Correct. Return tomorrow for a delayed check.':'Review the example and try again.')
   renew(crypto.randomUUID())
  }catch{say('Save unconfirmed. Retry the same response or refresh assignments.')}
  finally{lock(false)}
 }
 return <fieldset disabled={busy}>
  <legend>{lesson.engine==='exact'?'Exact answer · case sensitive':'Ungraded reflection'}</legend>
  <p>{lesson.attempts} previous attempts. {lesson.lastPassed===false?'Retry this check.':lesson.lastPassed?lesson.reviewed?'Passed on separate days.':'Review again tomorrow.':''}</p>
  <label>{lesson.prompt}<textarea maxLength={3000} value={response} onChange={e=>{set(e.target.value);renew(crypto.randomUUID());say('')}}/></label>
  {lesson.criteria&&<p>{lesson.criteria}</p>}
  <button disabled={!response.trim()} onClick={submit}>Submit check</button>
  <p role="status">{message}</p>
 </fieldset>
}

function AssignedCourses(){
 const [items,set]=useState([])
 const [status,say]=useState('')
 async function refresh(){
  set([])
  say('Checking assignments…')
  try{
   const {data,error}=await supabase.rpc('ln_read_curriculum')
   if(error)throw error
   set(data)
   say(data.length?'':'No current assignments.')
  }catch{say('Could not refresh assignments.')}
 }
 return <section className="panel">
  <button onClick={refresh}>Load assigned courses</button>
  <p role="status">{status}</p>
  {items.map(item=><details key={item.snapshot}>
   <summary>{item.subject} · {item.edition}</summary>
   {item.lessons.map(l=><article key={l.id}>
    <h3>{l.unit} · {l.lesson}</h3>
    <p>{l.topic} / {l.subtopic} / {l.concept}</p>
    <p>{l.objective}</p><p>{l.explanation}</p>
    <h4>Example</h4><p>{l.example}</p>
    <h4>Practice</h4><p>{l.practice}</p><AssignedCheck snapshot={item.snapshot} lesson={l}/>
   </article>)}
  </details>)}
 </section>
}

export function Courses({uid,p,openSubject,go}){
 const [q,search]=useState(''),[subject,pick]=useState(''),[type,filter]=useState(''),[rows,setRows]=useState(false)
 const [saved,setSaved]=useSaved('ln-favourites-'+uid,{})
 const toggle=id=>setSaved({...saved,[id]:!saved[id]})
 const ordered=['c','math','it','soc','comm'].map(id=>subjects.find(s=>s.id===id)).filter(Boolean)
 const list=[...ordered,...subjects.filter(s=>!ordered.includes(s)),foundations].filter(s=>
  (!subject||s.id===subject)&&(!type||(type==='saved'?saved[s.id]:type==='lab'?s.units.some(u=>u.lab):s.id==='foundation'))&&
  [s.name,s.description,...s.units.flatMap(u=>[u.title,...u.topics])].join(' ').toLowerCase().includes(q.trim().toLowerCase()))
 const count=subjects.reduce((n,s)=>n+courseStats(s,p).count,0),total=subjects.reduce((n,s)=>n+s.units.length,0)
 return <>
  <Intro title="Courses" subtitle="Explore your subjects, study materials and interactive labs."/>
  {uid&&supabase&&import.meta.env.VITE_V10_CURRICULUM==='true'&&<AssignedCourses/>}
  <section className="summary-grid">
   <Score icon={BookOpen} value={subjects.length} label="Subjects"/>
   <Score icon={Layers} value={total} label="Total units"/>
   <Score icon={CheckCircle2} value={count} label="Completed"/>
   <Score icon={ChartColumn} value={Math.round(count*100/total)+'%'} label="Overall progress"/>
  </section>
  <div className="shelf filters">
   <label className="quick-find"><Search size={19}/><input aria-label="Filter courses" type="search" value={q} onChange={e=>search(e.target.value)} placeholder="Search subjects or topics..."/></label>
   <select aria-label="Subject" value={subject} onChange={e=>pick(e.target.value)}><option value="">All subjects</option>{[...subjects,foundations].map(s=><option key={s.id} value={s.id}>{s.short}</option>)}</select>
   <select aria-label="Course type" value={type} onChange={e=>filter(e.target.value)}><option value="">All types</option><option value="lab">With labs</option><option value="saved">Bookmarked</option><option value="foundation">Foundation</option></select>
   <div className="steps"><button aria-label="Grid" aria-pressed={!rows} onClick={()=>setRows(false)}><LayoutGrid/></button><button aria-label="List" aria-pressed={rows} onClick={()=>setRows(true)}><List/></button></div>
  </div>
  <div className="shelf"><h2><GraduationCap/>Your subjects</h2><button className="text-btn" onClick={()=>go('campus')}>Campus programs</button><button className="secondary" onClick={()=>go('planner')}>View study plan <ArrowRight size={18}/></button></div>
  <div className={rows?'as-list':''}><CourseGrid {...{p,openSubject,list,saved,toggle}} detail/></div>
  {!list.length&&<p className="empty">No courses match. <button className="text-btn" onClick={()=>{search('');pick('');filter('')}}>Clear filters</button></p>}
 </>
}
export function Subject({uid,s,p,go,lesson,labs}){
 const {count,percent}=courseStats(s,p)
 const id=i=>s.id+'-'+(i+1)
 const next=s.units.findIndex((_,i)=>!p.completed[id(i)])
 return <>
  <Intro title={s.name} subtitle={s.description}/>
  <div className="focus-row">
   <section className="spotlight">
    <small><Play size={17}/>{next<0?'Review course':'Up next'}</small>
    <h2>{s.units[Math.max(next,0)].title}</h2>
    <p>{count} of {s.units.length} introductions completed</p>
    <Meter value={percent}/><button onClick={()=>lesson(id(Math.max(0,next)))}>{next<0?'Review first lesson':'Start next lesson'} <ArrowRight size={18}/></button>
   </section>
   <div className="panel shortcuts">
    <h3>Course tools</h3>
    <Jump icon={FlaskConical} onClick={labs}>Subject labs &amp; videos</Jump>
    {s.id==='math'&&<><Jump icon={Calculator} onClick={()=>go('formulas')}>Math formulas</Jump><Jump icon={FileText} onClick={()=>go('exam')}>Past questions</Jump></>}
    <Jump icon={Layers} onClick={()=>go('subjects')}>All subjects</Jump>
   </div>
  </div>
  <CourseGuide key={s.id} subject={s.id} open={lesson}/>
  <PracticeEngine go={go} key={'practice-'+uid+s.id} uid={uid} subject={s.id}/>
  <div className="shelf"><h2>Course units</h2><span className="tag">{s.lab}</span></div>
  <div className="unit-grid">{s.units.map((u,i)=><button key={i} className="unit-row" onClick={()=>lesson(id(i))}>
    <span className="shelf"><b className="tag">{p.completed[id(i)]?<Check size={16}/>:null}Unit {i+1}</b>{u.lab&&<FlaskConical size={19}/>}<ChevronRight className="round-arrow"/></span>
    <strong>{u.title}</strong><p>{u.topics.join(' · ')}</p>
    <small>Lesson · Example · Paper practice</small>
  </button>)}</div>
 </>
}
export function Jump({icon:Icon,children,onClick}){
 return <button className="jump" onClick={onClick}><Icon size={19}/>{children}<ChevronRight size={17}/></button>
}
export function Score({value,label,icon:Icon=Target}){
 return <div className="score"><Icon/><div><b>{value}</b><small>{label}</small></div></div>
}
export function StudyDesk({p,next,done,totalXP,mastery,openSubject,openLesson,go}){
 const upcoming=p.tasks.filter(t=>!t.done).sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3)
 return <>
  <Intro title="Study desk" subtitle="Pick up your last lesson or plan your next study session." icon={CalendarDays}/>
  <div className="focus-row">
   <section className="spotlight">
    <small><BookOpen size={17}/>Continue learning · Unit {next.unit}</small><h2>{next.title}</h2>
    <p>{next.subjectName} · {next.topics.slice(0,3).join(' · ')}</p>
    <button onClick={()=>openLesson(next.id)}>Open lesson <ArrowRight size={17}/></button>
   </section>
   <section className="panel"><div className="shelf"><h2>Library progress</h2><strong>{mastery}%</strong></div>
    <Meter value={mastery}/><p>{done} / {subjects.reduce((n,s)=>n+s.units.length,0)} units completed</p>
    <div className="scores"><Score icon={NotebookPen} value={Object.keys(p.practiced).length} label="Practised"/><Score icon={Brain} value={Object.keys(p.mistakes).length} label="To review"/><Score value={totalXP} label="XP"/></div>
   </section>
  </div>
  <div className="shelf"><h2>Coursework</h2><button className="text-btn" onClick={()=>go('subjects')}>All courses <ArrowRight size={16}/></button></div>
  <CourseGrid {...{p,openSubject}}/>
  <div className="two">
   <section className="panel shortcuts"><h3>Study tools</h3>
   {[[FlaskConical,'Interactive labs','labs'],[NotebookPen,'Written practice','notebook'],[FileText,'Exam practice','exam'],[Calculator,'Math formulas','formulas'],[Brain,'Revision','revision']].map(([icon,label,id])=><Jump key={id} icon={icon} onClick={()=>go(id)}>{label}</Jump>)}</section>
   <section className="panel"><div className="shelf"><h3>Study plan</h3><button className="text-btn" onClick={()=>go('planner')}>Manage</button></div>
    {upcoming.map(t=><Score key={t.id} icon={Clock} value={t.title} label={t.date+' · '+t.minutes+' min'}/>)}
    {!upcoming.length&&<Jump icon={CalendarDays} onClick={()=>go('planner')}>Plan a session</Jump>}
   </section>
  </div>
 </>
}
