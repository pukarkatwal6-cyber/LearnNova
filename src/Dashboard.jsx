import {Welcome} from './Guide.jsx'
import {HomeRail} from './Workspaces.jsx'
import {CourseGrid} from './Learning.jsx'
import {Sun,Moon,Settings} from "lucide-react"
import {Photo} from './Photos.jsx'
import {campusRows} from './campusRows.js'
import {Button,Notice} from "./UI.jsx"
import React,{useState,useEffect,useRef} from 'react'
import {House,BookOpen,Target,Sparkles,User,Layers,ChevronDown,ChevronRight,CircleHelp,Search,Bell,Image,Play,ArrowRight,CheckSquare,NotebookPen,CalendarDays,Code2,Calculator,Monitor,MessagesSquare,Users,Pause,Menu} from 'lucide-react'
import {subjects,allSubjects,lessons} from './curriculum.js'
import {supabase} from './supabase.js'
import './dashboard.css'

const order=['c','math','it','comm','soc']
const courses=[...subjects].sort((a,b)=>order.indexOf(a.id)-order.indexOf(b.id))
const icons=[Code2,Calculator,Monitor,MessagesSquare,Users]
const total=subjects.reduce((n,s)=>n+s.units.length,0)
function progress(s,p){
 const count=s.units.filter((_,i)=>p.completed[s.id+'-'+(i+1)]).length
 return {count,percent:Math.round(count*100/s.units.length)}
}
function Bar({value}){
 return <span className="vbar" role="progressbar" aria-label="Completion" aria-valuenow={value}><i style={{width:value+'%'}}/></span>
}
function CampusPhoto({user,go,home,portal}){
 const [rows,set]=useState([]),[selected,select]=useState('')
 useEffect(()=>{
  if(!user||user.is_anonymous)return
  let version=0
  async function refresh(){
   const id=++version
   const {data}=await (portal==='super-admin'?supabase.from('ln_institutions').select('name,campus_photo').order('name'):supabase.rpc('ln_my_campuses'))
   if(id===version)set(data||[])
  }
  refresh()
  window.addEventListener('focus',refresh)
  window.addEventListener('campus-change',refresh)
  return ()=>{version++;window.removeEventListener('focus',refresh);window.removeEventListener('campus-change',refresh)}
 },[user?.id,portal])
 const row=rows.find(r=>r.name===selected)||rows[0]
 return <>
  <Photo className="vphoto" alt="" key={row?.campus_photo} path={row?.campus_photo}/>
  <div className="vcampus"><Image size={19}/>
   {rows.length>1?<select aria-label="Institution" value={row.name} onChange={e=>select(e.target.value)}>
    {rows.map(r=><option key={r.name} value={r.name}>{r.name}</option>)}
   </select>:<button onClick={()=>go('campus')}>{row?.name||'Your Institution'}<ChevronDown size={16}/></button>}
  </div>
 </>
}
function Finder({lesson}){
 const input=useRef(null),[q,set]=useState('')
 useEffect(()=>{
  function key(e){if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();input.current.focus()}}
  window.addEventListener('keydown',key)
  return ()=>window.removeEventListener('keydown',key)
 },[])
 const hits=q.trim()?lessons.filter(l=>[l.subjectName,l.title,...l.topics].join(' ').toLowerCase().includes(q.trim().toLowerCase())).slice(0,7):[]
 return <div className="vfind" onBlur={e=>{if(!e.currentTarget.contains(e.relatedTarget))set('')}}>
  <Search/><input ref={input} aria-label="Search curriculum" placeholder="Search subjects or topics..." value={q}
   onChange={e=>set(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')set('');if(e.key==='Enter'&&hits.length)lesson(hits[0].id)}}/>
  <kbd>Ctrl K</kbd>
  {q.trim()&&<div>{hits.length?hits.map(l=><button key={l.id} onClick={()=>lesson(l.id)}>{l.title} · {l.subjectName}</button>):'No matching lessons'}</div>}
 </div>
}
export function Frame({session,p,P,go:navigate,lesson,nav,page,portal,heading,destination,dashboardTitle,toast,children,localSaved}){
 const user=session?.user, meta=user?.user_metadata
 const name=String((p.name!=='Learner'&&p.name)||meta?.full_name||meta?.name||user?.email?.split('@')[0]||'Learner').trim()||'Learner'
 const home=page==="home"&&!portal
 const [open,toggle]=useState(false)
 function go(id){toggle(false);navigate(id)}
 useEffect(()=>{toggle(false);document.getElementById('workspace')?.focus({preventScroll:true})},[portal,page])
 useEffect(()=>{
  if(!open)return
  document.querySelector('.vside button')?.focus()
  const close=()=>{if(innerWidth>960)toggle(false)}
  window.addEventListener('resize',close)
  return ()=>window.removeEventListener('resize',close)
 },[open])

 const key='ln-motion-'+(user?.id||'guest')
 const [paused,pause]=useState(()=>{try{return localStorage.getItem(key)==='off'}catch{return false}})
 function motion(){pause(!paused);try{localStorage.setItem(key,paused?'on':'off')}catch{}}
 return <div className={'v9 route-'+(portal||page)+' '+(home?'vhome':'vinner')+(paused?' paused':'')} onKeyDown={e=>{if(e.key==='Escape'&&open){toggle(false);requestAnimationFrame(()=>{if(document.activeElement===document.body||document.activeElement.closest('.vside'))document.querySelector('.vmenu')?.focus()})}}}>
  {open&&<button className="vscrim" aria-label="Close menu" onClick={()=>toggle(false)}/>}
  <aside id="navigation" className={open?'vside shown':'vside'}>
   <button className="vclose" onClick={()=>toggle(false)}>Close menu</button><div className="vbrand"><svg viewBox="0 0 64 58" aria-hidden="true"><path d="M3 18v30q16-3 29 7 13-10 29-7V18" fill="#006950" stroke="#ceff55" strokeWidth="4"/><path d="M9 10q15 0 21 12v26Q22 40 9 41zm46 4q-15 0-21 10v24q8-8 21-7z"/><path fill="#e0ff45" d="M32 22Q30 6 51 2 49 17 32 22"/></svg><div>LearnNova <b>V9</b><small>University Learning Platform</small></div></div>
   <nav aria-label="Study">
    {nav.map(([id,title,Icon])=>{
      const active=!portal&&(page===id||(id==='subjects'&&['subject','lesson'].includes(page))||(id==='labs'&&page==='lab'))
      return <button key={id} aria-label={title} aria-current={active?'page':undefined} onClick={()=>go(id)}><Icon size={22}/>{({desk:"Learn",labs:"Labs",notebook:"Practice",formulas:"Mathematics",exam:"Exams",planner:"Study plan",campus:"My Campus"})[id]||title}</button>
    })}
    <button aria-label="Account & backup" aria-current={!portal&&page==='account'?'page':undefined} onClick={()=>go('account')}><User size={21}/>Profile</button>
    <button aria-current={!portal&&page==='settings'?'page':undefined} onClick={()=>go('settings')}><Settings size={21}/>Settings</button>
   </nav>
   {destination&&<a className="portal-link" href={'#/'+destination}>{dashboardTitle(destination)}</a>}
   <button className="help-link" onClick={()=>go("help")}><CircleHelp/>Help &amp; Support</button>
  </aside>
  <main inert={open?true:undefined} tabIndex={-1} id="workspace">

   <header className="vtop">
    <button aria-controls="navigation" aria-expanded={open} className="vmenu" aria-label="Open menu" onClick={()=>toggle(true)}><Menu/></button>
    <Finder lesson={lesson}/>
    <button className="vtheme" title="Toggle theme" onClick={()=>P(o=>({...o,theme:o.theme==="dark"?"light":"dark"}))}>{p.theme==="dark"?<Sun size={20}/>:<Moon size={20}/>}</button>
    <button className="vmotion" title={paused?'Enable animations':'Pause animations'} onClick={motion}>{paused?<Play/>:<Pause/>}</button>
    <button title="Campus announcements" onClick={()=>go('campus')}><Bell/></button>
    <button aria-label="Open profile" className="vuser" onClick={()=>go('account')}><b>{name[0].toUpperCase()} </b><span>{name}</span><ChevronDown size={18}/></button>
   </header>
   {!home&& !["lesson","lab","formulas"].includes(page)&&<CampusPhoto key={portal} user={user} go={go} home={home} portal={portal}/>}
   {!home&&<div className="vcrumb"><button className="text-btn" onClick={()=>go('home')}>LearnNova</button><ChevronRight size={16}/>{!portal&&["subjects","subject","lesson"].includes(page)&&<><button className="text-btn" onClick={()=>go("subjects")}>Learn</button><ChevronRight size={16}/></>}<strong>{portal?'Management':page==='help'?'Help':page==='welcome'?'Introduction':heading}</strong></div>}
   {!localSaved&&<Notice error>Browser storage unavailable. Export a backup in Settings.</Notice>}
   {home ?children:<div className="vcontent">{children}</div>}
   {toast&&<div role="status" className="toast">{toast}</div>}
  </main>
 </div>
}
export function Dashboard({role,session,p,P,go,lesson,subject,done,next}){
 const user=session?.user, meta=user?.user_metadata
 const name=String((p.name!=='Learner'&&p.name)||meta?.full_name||meta?.name||user?.email?.split('@')[0]||'Learner').trim()||'Learner'
 const hour=new Date().getHours()
 const course=allSubjects.find(s=>s.id===next.subject)
 const {percent,count}=progress(course,p)
 const overall=Math.round(done*100/total)
 const days=new Set([p.completed,p.practiced,p.reviews].flatMap(o=>Object.values(o).map(t=>new Date(t).toDateString()))).size
 return <>
   <div className="vgreet">
    <h1>Good {hour<12?'morning':hour<18?'afternoon':'evening'}{name==='Guest'?'':', '+name.split(' ')[0]} 👋</h1>
    Welcome to <b>LearnNova V9</b>
    <p>Continue your learning, practise new concepts and search lessons with SUK offline.</p>
   </div>
   <CampusPhoto user={user} go={go} home/>
   {role&&<Welcome key={role} uid={user?.id} role={role} go={go}/>}
   <div className="home-grid"><div><div className="vpair">
    <section className="vnext">
     <b><Play size={18}/> {p.completed[next.id]?'REVIEW':'CONTINUE LEARNING'}</b>
     <h2>{course.id==='c'?'Computer Programming in C':course.name}</h2>
     Unit {next.unit} · {next.title}
     <Bar value={percent}/><small>{percent}% completed · {count} of {course.units.length} units</small>
     <button onClick={()=>lesson(next.id)}><Play size={19}/>{p.completed[next.id]?'Review unit':'Continue Learning'}<ArrowRight size={19}/></button>
    </section>
    <section className="vstats">
     <div><strong>My Progress</strong> &middot; Study library</div>
     <article><div><b style={{'--value':overall+'%'}}>{overall}%</b>Overall Progress</div>
     <div><p><CheckSquare/><strong>{done} / {total}</strong> Units Completed</p>
      <p><NotebookPen/><strong>{Object.keys(p.practiced).length}</strong> Units Practised</p>
      <p><CalendarDays/><strong>{days}</strong> Recorded Days</p></div></article>
    </section>
   </div>
   <Enrolled user={user} go={go}/>
   <div className="vtitle"><h2>{user?"Study library":"My subjects"}</h2><button onClick={()=>go('subjects')}>View All Subjects <ArrowRight/></button></div>
   <CourseGrid p={p} openSubject={subject} list={courses}/></div><HomeRail {...{p,P,go,user}}/></div>
 </>
}

function Enrolled({user,go}){
 const [rows,set]=useState(null),[selected,pick]=useState('')
 useEffect(()=>{
  if(!user||user.is_anonymous)return
  let active=true
  const load=name=>campusRows(n=>supabase.from('ln_'+n),name,async result=>{
   if(result.error)throw result.error
   return result.data
  })
  Promise.all([load('groups'),load('subjects'),load('chapters')]).then(([groups,subjects,chapters])=>{
   if(active)set({groups:groups.filter(g=>subjects.some(s=>s.cohort===g.id)),subjects,chapters})
  }).catch(()=>{if(active)set(null)})
  return ()=>{active=false}
 },[user?.id])
 if(!user||user.is_anonymous)return null
 const group=rows?.groups.find(g=>g.id===selected)||rows?.groups[0]
 return <section className="venrolled">
  <div className="vtitle"><h2>My subjects</h2><button onClick={()=>go('campus')}>Campus <ArrowRight/></button></div>
  {!group?<Button onClick={()=>go('campus')}>View programs and enrollment</Button>:<>
   <select aria-label="Academic group" value={group.id} onChange={e=>pick(e.target.value)}>
    {rows.groups.map(g=><option key={g.id} value={g.id}>{[g.institution,g.program,g.semester,g.name].join(' / ')}</option>)}
   </select>
   <div className="vcards">{rows.subjects.filter(s=>s.cohort===group.id).map(s=>
    <button key={s.id} onClick={()=>go('campus',{group:group.id,subject:s.id})}><BookOpen/><strong>{s.name}</strong>{rows.chapters.filter(c=>c.subject===s.id).length} chapters</button>)}</div>
  </>}
 </section>
}
