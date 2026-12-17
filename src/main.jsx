import Tutor from './Tutor.jsx';
import Campus,{readCampusRole,portalFor,dashboardTitle,titles} from './Campus.jsx';
import React,{useState,useEffect,useMemo} from 'react';
import {createRoot} from 'react-dom/client';
import {LayoutDashboard,BookOpen,FlaskConical,NotebookPen,GraduationCap,Brain,CalendarDays,Settings,Search,Sun,Moon,Menu,X,Calculator,Code2,Cpu,Users,Sprout,ChevronRight,ChevronLeft,CheckCircle2,Check,Clock,Target,Zap,Trophy,BookMarked,Lightbulb,PenLine,Printer,ExternalLink,Plus,Trash2,ArrowDownToLine,Layers,FileText,CircleHelp,RotateCcw,Cloud} from 'lucide-react';
import {subjects,foundations,allSubjects,lessons,getLesson,examSources} from './curriculum.js';
import {record,xp} from './models.js';
import {supabase} from './supabase.js';
import {newProgress,readLocal,writeLocal} from './cloudProgress.js';
import Account from './Account.jsx';
import {labMap,labCatalog} from './Labs.jsx';
import {LabLibrary,RelatedVideos} from './LabLibrary.jsx';
import StudyDesk,{CourseList} from './StudyDesk.jsx';
import {PastPapers,FormulaLibrary} from './StudyResources.jsx';
import './style.css';
import './academic.css';
const official=lessons.filter(l=>l.subject!=='foundation');
const nav=[['home','Study desk',LayoutDashboard],['subjects','Courses',BookOpen],['labs','Interactive labs',FlaskConical],['notebook','Written practice',NotebookPen],['exam','Exam practice',GraduationCap],['formulas','Math formulas',Calculator],['revision','Revision',Brain],['suk','SUK AI Tutor',Brain],['campus','BIT campus',GraduationCap],['planner','Study planner',CalendarDays]];
const stages=['Understand','Explore','Worked example','Try it','On paper'];
class RenderBoundary extends React.Component {
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 render(){
  if(!this.state.failed)return this.props.children
  return <section className="panel" role="alert" style={{margin:24}}>
   <h1>LearnNova could not display this page</h1>
   <p>Reload to return to the start. If this continues, report the page you were opening and the first browser console error.</p>
   <button className="primary" onClick={()=>location.reload()}>Reload LearnNova</button>
  </section>
 }
}
function Root(){
 const [session,Session]=useState(null),[ready,Ready]=useState(!supabase)
 const [authIssue,setAuthIssue]=useState(false)
 useEffect(()=>{
  if(!supabase)return
  let active=true,subscription
  const timer=setTimeout(()=>setAuthIssue(true),10000)
  try{
   subscription=supabase.auth.onAuthStateChange((_event,value)=>{
    if(!active)return
    clearTimeout(timer)
    setAuthIssue(false)
    Session(value)
    Ready(true)
   }).data.subscription
  }catch{clearTimeout(timer);setAuthIssue(true)}
  return ()=>{active=false;clearTimeout(timer);subscription?.unsubscribe()}
 },[])
 if(!ready&&!authIssue)return <div className="auth-loading" role="status">Opening LearnNova...</div>
 return <>
  {authIssue&&<div role="alert" className="panel">Sign-in could not be restored. Guest study is available. <button onClick={()=>location.reload()}>Retry sign-in</button></div>}
  <App key={session?.user?.id||'guest'} session={session}/>
 </>
}
function useCampusAccess(uid,anonymous,portal){
 const [access,set]=useState(null)
 useEffect(()=>{
  if(!uid||anonymous)return
  let version=0
  function verify(){
   const current=++version
   set(null)
   readCampusRole().then(role=>{
    if(current===version)set({portal,role})
   }).catch(error=>{
    if(current===version)set({portal,error:error.message})
   })
  }
  verify()
  if(!portal)window.addEventListener('focus',verify)
  return ()=>{version++;window.removeEventListener('focus',verify)}
 },[uid,anonymous,portal])
 return !anonymous&&access?.portal===portal?access:null
}
function currentPortal(){
 return location.hash.match(/^#\/(super-admin|admin)\/?$/)?.[1]||''
}
function App({session}){
 const uid=session?.user?.id
 const [page,Page]=useState(uid?'account':'home')
 const storage=useMemo(()=>{try{return window.localStorage}catch{return null}},[])
 const [localSaved,LocalSaved]=useState(true);
 const [p,P]=useState(()=>readLocal(storage,uid)),[sid,Sid]=useState('math'),[lid,Lid]=useState(p.last||'foundation-1'),[menu,MenuOpen]=useState(false),[search,SearchSet]=useState(''),[showSearch,ShowSearch]=useState(false),[lab,Lab]=useState('matrix'),[toast,Toast]=useState(''),[filter,Filter]=useState('all');
 const [portal,switchPortal]=useState(currentPortal)
 useEffect(()=>{
  function navigate(){switchPortal(currentPortal()); MenuOpen(false);window.scrollTo(0,0)}
  window.addEventListener('hashchange',navigate)
  return ()=>window.removeEventListener('hashchange',navigate)
 },[])
 const access=useCampusAccess(uid,session?.user?.is_anonymous,portal)
 const campusNotice=access?.error
 const destination=portalFor(access?.role)
 const sessionLabel=access?.role?titles[access.role]:campusNotice?'Role unavailable':'Checking access...'
 useEffect(()=>{document.documentElement.dataset.theme=p.theme;LocalSaved(writeLocal(storage,uid,p))},[p,uid,storage]);
 useEffect(()=>{if(toast){const t=setTimeout(()=>Toast(''),2800);return()=>clearTimeout(t)}},[toast]);
 const totalXP=xp(p),done=official.filter(l=>p.completed[l.id]).length,mastery=Math.round(done/39*100);
 const lastLesson=getLesson(p.last);
 const next=(lastLesson&&!p.completed[lastLesson.id]?lastLesson:null)||lessons.find(l=>l.subject==='foundation'&&!p.completed[l.id])||official.find(l=>!p.completed[l.id])||lastLesson||official[0];
 function go(v){Page(v);MenuOpen(false);ShowSearch(false);window.scrollTo({top:0,behavior:'instant'})}
 function subject(id){Sid(id);go('subject')}
 function lesson(id){Lid(id);P(old=>({...old,last:id}));go('lesson')}
 function openLab(n){Lab(n);go('lab')}
 function openSubjectLabs(id){Filter(id==='foundation'?'math':id);go('labs')}
 function award(type,id){P(old=>record(old,type,id));Toast(type==='completed'?'Learning check completed! +20 XP (first completion)':type==='practiced'?'Notebook practice recorded. +15 XP (first completion)':'Revision recorded.')}
 function mistake(id){P(old=>({...old,mistakes:{...old.mistakes,[id]:{at:Date.now(),count:(old.mistakes[id]?.count||0)+1}}}))}
 function clearMistake(id){P(old=>{const m={...old.mistakes};delete m[id];return {...old,mistakes:m}})}
 const current=getLesson(lid)||next;
 const currentSubject=allSubjects.find(s=>s.id===sid);
 const hits=search.trim()?lessons.filter(l=>(l.title+' '+l.subjectName+' '+l.topics.join(' ')).toLowerCase().includes(search.toLowerCase())).slice(0,8):[];
 const heading=page==='subject'?currentSubject.short:page==='lesson'?current.subjectName:page==='lab'?'Interactive labs':nav.find(n=>n[0]===page)?.[1]||(page==='account'?'Account & backup':'Settings');
 if(portal){
  const checking=uid&&!session?.user?.is_anonymous&&!access
  return <main className="ln portal">
   <a className="secondary" href="#/study">Return to study portal</a>
   {destination===portal?<Campus session={session} portal={portal} key={portal} go={go}/>:
   <section className="panel"><h1>{checking?'Checking permissions...':'Access denied'}</h1>
   <p>{checking?'Verifying your account.':campusNotice||'This page requires authorized staff access.'}</p></section>}
  </main>
 }
 return <div className="app-shell">
 {menu&&<div className="mobile-scrim" onClick={()=>MenuOpen(false)}/>}
 <aside className={'sidebar '+(menu?'mobile-open':'')}>
 <button className="brand" onClick={()=>go('home')}><div className="brandmark" aria-hidden="true">LN</div><div>Learn<span>Nova</span><small>Study portal</small></div></button>
 <div className="semester"><div><strong>BIT · Semester I</strong><small>5 courses · 39 units</small></div></div>
 <div className="nav-caption">Study</div>
 <nav>{nav.map(([k,n,I])=><button key={k} className={'navlink '+((page===k||(k==='subjects'&&['subject','lesson'].includes(page))||(k==='labs'&&page==='lab'))?'active':'')} onClick={()=>go(k)}><I size={19}/><span>{n}</span>{k==='revision'&&Object.keys(p.mistakes).length>0&&<span className="count">{Object.keys(p.mistakes).length}</span>}</button>)}</nav>
 <div className="side-bottom">{destination&&<a className="navlink portal-link" href={"#/"+destination}><Layers size={19}/>{dashboardTitle(destination)}</a>}<button className={'navlink '+(page==='account'?'active':'')} onClick={()=>go('account')}><Cloud size={19}/> Account &amp; backup</button><button className="navlink" onClick={()=>go('settings')}><Settings size={19}/> Settings</button><div className="profile"><div className="avatar">{p.name.slice(0,1).toUpperCase()||'L'}</div><div><b>{p.name||'Learner'}</b><small>{uid?sessionLabel:'Guest · BIT student'}</small></div><button className="icon-btn" aria-label="Settings" onClick={()=>go('settings')}><Settings size={17}/></button></div></div>
 </aside>
 <div className="workspace">
 <header className="topbar"><div className="breadcrumb"><button className="icon-btn mobile-menu" aria-label="Open menu" onClick={()=>MenuOpen(true)}><Menu/></button><span className="breadcrumb-root">LearnNova</span><span className="breadcrumb-slash">/</span><strong>{heading}</strong></div><div className="header-actions"><div className="search-wrap"><div className="search-field"><Search size={18}/><input aria-label="Search curriculum" placeholder="Search lessons..." value={search} onFocus={()=>ShowSearch(true)} onChange={e=>{SearchSet(e.target.value);ShowSearch(true)}} onKeyDown={e=>{if(e.key==='Escape')ShowSearch(false);if(e.key==='Enter'&&hits.length){lesson(hits[0].id);SearchSet('')}}}/>{search&&<button className="icon-btn" aria-label="Clear search" onClick={()=>{SearchSet('');ShowSearch(false)}}><X size={16}/></button>}</div>{showSearch&&search&&<div className="search-results">{hits.length?hits.map(l=><button key={l.id} onClick={()=>{lesson(l.id);SearchSet('')}}><b>{l.title}</b><small>{l.subjectName}</small></button>):<p>No matching lessons.</p>}</div>}</div><button className="icon-btn theme-switch" aria-label="Toggle theme" onClick={()=>P(o=>({...o,theme:o.theme==='dark'?'light':'dark'}))}>{p.theme==='dark'?<Sun size={20}/>:<Moon size={20}/>}</button></div></header>
 <main className="main">
 {page==="suk"&&<Tutor session={session} lesson={lesson}/>}
 {page==="campus"&&<Campus session={session} go={go}/>}
 {page==='home'&&<StudyDesk p={p} next={next} done={done} totalXP={totalXP} mastery={mastery} openSubject={subject} openLesson={lesson} go={go}/>}
 {page==='subjects'&&<><PageTitle title="Courses" subtitle="Semester I syllabus, with a preparatory maths course."/><CourseList p={p} openSubject={subject} includeFoundation/><p className="syllabus-footnote">The 39 syllabus units follow your uploaded outline. Each unit currently includes an introductory lesson and practice; further topics are listed within the unit.</p></>}
 {page==='subject'&&<><button className="text-btn back" onClick={()=>go('subjects')}><ChevronLeft size={18}/> All subjects</button><PageTitle title={currentSubject.name} subtitle={currentSubject.description}/><div className="subject-lab-shortcut"><button className="secondary" onClick={()=>openSubjectLabs(sid)}><FlaskConical size={18}/> Subject labs &amp; videos</button>{sid==='math'&&<><button className="secondary" onClick={()=>go('formulas')}><Calculator size={17}/> Math formulas</button><button className="secondary" onClick={()=>go('exam')}><FileText size={17}/> Past questions</button></>}</div><div className="unit-summary panel"><div><span className="eyebrow">{currentSubject.lab}</span><h2>{currentSubject.units.filter((_,i)=>p.completed[sid+'-'+(i+1)]).length} / {currentSubject.units.length} introductions completed</h2><div className="progress"><i style={{width:100*currentSubject.units.filter((_,i)=>p.completed[sid+'-'+(i+1)]).length/currentSubject.units.length+'%'}}/></div></div><button className="primary" onClick={()=>lesson(sid+'-'+((currentSubject.units.findIndex((_,i)=>!p.completed[sid+'-'+(i+1)])+1)||1))}>Start next lesson</button></div><div className="unit-list">{currentSubject.units.map((u,i)=><button key={i} className="unit-row" onClick={()=>lesson(sid+'-'+(i+1))}><div className={'unit-num '+(p.completed[sid+'-'+(i+1)]?'done':'')}>{p.completed[sid+'-'+(i+1)]?<Check size={20}/>:String(i+1).padStart(2,'0')}</div><div><div className="unit-top"><h3>{u.title}</h3>{u.lab&&<span className="tag"><FlaskConical size={13}/> Interactive</span>}</div><p>{u.topics.join(' · ')}</p><small>Intro lesson · Worked example · Paper practice</small></div><ChevronRight size={20}/></button>)}</div></>}
 {page==='lesson'&&<Lesson key={current.id} l={current} p={p} P={P} award={award} mistake={mistake} clearMistake={clearMistake} back={()=>subject(current.subject)} next={()=>{const s=allSubjects.find(s=>s.id===current.subject);current.unit<s.units.length?lesson(s.id+'-'+(current.unit+1)):subject(s.id)}}/>}
 {page==='labs'&&<><PageTitle title="Interactive labs" subtitle="Labs and video tutorials, organized by subject."/><LabLibrary filter={filter} setFilter={Filter} openLab={openLab}/></>}
 {page==='lab'&&<><button className="text-btn back" onClick={()=>go('labs')}><ChevronLeft size={18}/> Back to labs</button><PageTitle title={labCatalog.find(x=>x[0]===lab)?.[1]||'Interactive lab'} subtitle="Try the simulation, then refer to the lesson or video below."/><section className="panel lab-panel">{React.createElement(labMap[lab])}</section><button className="primary" onClick={()=>lesson(labCatalog.find(x=>x[0]===lab)[3])}>Study related lesson</button><RelatedVideos lessonId={labCatalog.find(x=>x[0]===lab)[3]}/></>}
 {page==='notebook'&&<Notebook p={p} award={award}/>}
 {page==='exam'&&<Exam p={p} P={P} mistake={mistake} clearMistake={clearMistake}/>}
 {page==='formulas'&&<FormulaLibrary openLesson={lesson}/>}
 {page==='revision'&&<Revision p={p} award={award} clearMistake={clearMistake} lesson={lesson} go={go}/>}
 {page==='planner'&&<Planner p={p} P={P}/>}
 {page==='account'&&<><PageTitle title="Account & backup" subtitle="Sign in for campus access and personal backups."/>{campusNotice&&<p className="panel" role="status">{campusNotice}</p>}{uid&&<p role="status">Account role | {sessionLabel}</p>}<Account session={session} p={p} P={P} localSaved={localSaved}/></>}
 {page==='settings'&&<><PageTitle title="Settings" subtitle="Display, language and local progress."/><div className="panel settings"><label>Display name<input value={p.name} maxLength={30} onChange={e=>P(o=>({...o,name:e.target.value}))}/></label><label>Appearance<select value={p.theme} onChange={e=>P(o=>({...o,theme:e.target.value}))}><option value="dark">Midnight Emerald</option><option value="light">Ivory & Forest</option></select></label><label>Lesson language<select value={p.lang} onChange={e=>P(o=>({...o,lang:e.target.value}))}><option value="en">English</option><option value="mixed">English + Nepali support</option></select></label><div className="notice"><CircleHelp size={20}/> Progress is stored in this browser. Use Account &amp; backup to save or restore a cloud copy, or export a JSON backup.</div><button className="secondary" onClick={()=>download('learnnova-progress.json',JSON.stringify(p,null,2),'application/json')}><ArrowDownToLine size={18}/> Export progress</button><button className="danger" onClick={()=>{if(confirm('Reset all local learning progress? This cannot be undone.')){P(newProgress(uid));Toast('Progress reset.');go('home')}}}>Reset local progress</button></div></>}
 <footer>LearnNova | Powered by SUK AI · BIT Semester I <span>{localSaved?(uid?'Account progress saved locally':'Guest progress saved locally'):'Browser storage unavailable'}</span></footer>
 </main></div>{toast&&<div role="status" className="toast"><CheckCircle2 size={22}/>{toast}</div>}</div>
}
function PageTitle({title,subtitle}){return <div className="page-title"><h1>{title}</h1><p>{subtitle}</p></div>}
function Lesson({l,p,P,award,mistake,clearMistake,back,next}){const [step,S]=useState(0),[worked,W]=useState(1),[choice,C]=useState(-1),[checked,Ch]=useState(false),[hint,H]=useState(false),[reveal,R]=useState(false),[attempt,A]=useState(false),[simple,Simple]=useState(false);
const correct=checked&&choice===l.correct;const Lab=l.lab?labMap[l.lab]:null;
function check(){Ch(true);if(choice===l.correct){award('completed',l.id);clearMistake(l.id)}else mistake(l.id)}
return <><div className="lesson-header"><button className="text-btn back" onClick={back}><ChevronLeft size={18}/> Unit list</button><span className="tag">{l.subject==='foundation'?'Bridge lesson':'Unit '+l.unit} · Introductory</span></div><PageTitle title={l.title} subtitle="Review the notes, work through an example and attempt the exercise."/><div className="lesson-layout"><section className="panel lesson-panel"><div className="steps">{stages.map((n,i)=><button key={n} className={step===i?'active':step>i?'passed':''} onClick={()=>S(i)}><span>{step>i?<Check size={15}/>:i+1}</span><b>{n}</b></button>)}</div>
{step===0&&<div className="lesson-content"><span className="eyebrow">Concept</span><h2>Concept notes</h2><p className="lesson-text">{l.concept}</p><div className="actions"><button className="secondary" onClick={()=>Simple(!simple)}><Lightbulb size={17}/>{simple?'Hide alternative explanation':'Explain another way'}</button><button className="secondary" onClick={()=>P(o=>({...o,lang:o.lang==='mixed'?'en':'mixed'}))}>{p.lang==='mixed'?'Hide Nepali':'नेपालीमा बुझ्नुहोस्'}</button></div>{simple&&<div className="note-box"><b>Another way to understand it</b><p>{l.example}</p><p>Start here: {l.steps[0]}</p></div>}{p.lang==='mixed'&&<div className="note-box"><b>नेपालीमा सरल व्याख्या</b><p>{l.nepali}</p></div>}<div className="note-box"><b>Topics in this unit</b><ul>{l.topics.map(t=><li key={t}>{t}</li>)}</ul><small>This introductory lesson focuses on the core idea, not every listed subtopic.</small></div></div>}
{step===1&&<div className="lesson-content"><span className="eyebrow">Explore</span>{Lab?<Lab/>:<><h2>Try the example</h2><p className="lesson-text">{l.example}</p><div className="note-box"><b>What do you think happens first?</b><p>Write your prediction in your notebook before revealing the first step.</p><button className="secondary" onClick={()=>H(!hint)}>{hint?'Hide first step':'Reveal first step'}</button>{hint&&<p>{l.steps[0]}</p>}</div></>}</div>}
{step===2&&<div className="lesson-content"><span className="eyebrow">Worked example</span><h2>Worked solution</h2><div className="example"><Lightbulb size={21}/><p>{l.example}</p></div><div className="worked-steps">{l.steps.slice(0,worked).map((v,i)=><div className="worked" key={i}><span>{i+1}</span><p>{v}</p></div>)}</div>{worked<l.steps.length?<button className="primary" onClick={()=>W(worked+1)}>Reveal next step</button>:<p className="success-text"><CheckCircle2 size={18}/> Solution complete. Try the practice question next.</p>}</div>}
{step===3&&<div className="lesson-content"><span className="eyebrow">Knowledge check</span><h2>{l.quiz}</h2><div className="choices">{l.options.map((n,i)=><button key={i} disabled={checked} className={'choice '+(choice===i?'selected ':'')+(checked&&i===l.correct?'correct ':'')+(checked&&choice===i&&i!==l.correct?'incorrect':'')} onClick={()=>C(i)}><span>{String.fromCharCode(65+i)}</span>{n}</button>)}</div>{!checked?<button className="primary" disabled={choice<0} onClick={check}>Check answer</button>:<div className={'feedback '+(correct?'good':'retry')}><b>{correct?'Correct.':'Not quite. Review the explanation.'}</b><p>{l.why}</p>{!correct&&<button className="secondary" onClick={()=>{C(-1);Ch(false)}}>Try again</button>}</div>}</div>}
{step===4&&<div className="lesson-content"><span className="eyebrow">Written exercise</span><PaperQuestion l={l}/><div className="actions"><button className="secondary" onClick={()=>H(!hint)}><Lightbulb size={16}/> {hint?'Hide hint':'Get a hint'}</button><button className="secondary" onClick={()=>window.print()}><Printer size={17}/> Print</button></div>{hint&&<div className="note-box">{l.hint}</div>}<label className="checkbox-row"><input type="checkbox" checked={attempt} onChange={e=>A(e.target.checked)}/> I attempted the question on paper.</label><button className="primary" disabled={!attempt} onClick={()=>R(!reveal)}>{reveal?'Hide solution':'Compare my solution'}</button>{reveal&&<div className="feedback good"><b>Worked solution</b><pre className="solution">{l.solution}</pre><button className="secondary" onClick={()=>award('practiced',l.id)}>{p.practiced[l.id]?'Practice recorded ✓':'Record paper practice · +15 XP'}</button></div>}</div>}
<div className="lesson-bottom"><button className="secondary" disabled={step===0} onClick={()=>{S(step-1);H(false)}}><ChevronLeft size={17}/> Back</button>{step<4?<button className="primary" onClick={()=>{S(step+1);H(false)}}>Continue</button>:<button className="primary" onClick={next}>Next lesson</button>}</div><div className="lesson-video-wrap"><RelatedVideos lessonId={l.id} compact/></div></section><aside className="lesson-side"><section className="panel"><h3>Lesson contents</h3>{stages.map((n,i)=><button key={i} className={'journey '+(step===i?'active':'')} onClick={()=>S(i)}><span>{i<step?<Check size={16}/>:i+1}</span>{n}</button>)}</section><section className="panel"><h3>Progress</h3><p>Use the worked example and video if you need another explanation.</p><p className="green">{p.completed[l.id]?'Knowledge check completed.':'Complete the knowledge check to earn XP.'}</p></section></aside></div></>}
function PaperQuestion({l}){return <div className="paper print-area"><div className="paper-header"><div><b>LearnNova</b><span>{l.subjectName} · {l.title}</span></div><NotebookPen size={26}/></div><div className="paper-line"/><div className="paper-label">Written exercise</div><h3>{l.paper}</h3><p>Show your working, reasoning or explanation in the space below.</p><div className="writing-lines"/><div className="paper-footer">Name: ____________________ <span>Date: __________</span></div></div>}
function Notebook({p,award}){const [s,S]=useState('math'),[id,I]=useState('math-8'),[hint,H]=useState(false),[attempt,A]=useState(false),[reveal,R]=useState(false),[all,All]=useState(false);let l=getLesson(id)||lessons[0];function choose(n){I(n);H(false);A(false);R(false);All(false)}return <><PageTitle title="Written practice" subtitle="Select an exercise, solve it on paper, then compare your answer."/><div className="notebook-layout"><section className="panel notebook-controls"><h3>Build your worksheet</h3><label>Subject<select value={s} onChange={e=>{S(e.target.value);choose(lessons.find(l=>l.subject===e.target.value).id)}}>{allSubjects.map(t=><option key={t.id} value={t.id}>{t.short}</option>)}</select></label><label>Lesson<select value={id} onChange={e=>choose(e.target.value)}>{lessons.filter(l=>l.subject===s).map(l=><option key={l.id} value={l.id}>{l.title}</option>)}</select></label><label className="checkbox-row"><input type="checkbox" checked={all} onChange={e=>{All(e.target.checked);H(false);R(false);A(false)}}/> Entire subject worksheet</label><button className="primary full" onClick={()=>window.print()}><Printer size={18}/> Print / Save PDF</button><p className="muted">Print a worksheet or copy the questions to your notebook. Solutions remain hidden until you attempt.</p></section><div className="notebook-work">{all?<div className="paper-stack">{lessons.filter(t=>t.subject===s).map(t=><PaperQuestion key={t.id} l={t}/>)}</div>:<PaperQuestion l={l}/>}<div className="panel"><label className="checkbox-row"><input type="checkbox" checked={attempt} onChange={e=>A(e.target.checked)}/> I have attempted {all?'these questions':'this question'}.</label><div className="actions"><button className="secondary" disabled={all} onClick={()=>H(!hint)}><Lightbulb size={17}/> {hint?'Hide hint':'Hint'}</button><button className="primary" disabled={!attempt} onClick={()=>R(!reveal)}>{reveal?'Hide solutions':'Reveal solution'+(all?'s':'')}</button></div>{hint&&<div className="note-box">{l.hint}</div>}{reveal&&(all?lessons.filter(t=>t.subject===s):[l]).map(t=><div key={t.id} className="feedback good"><b>{t.title}</b><pre className="solution">{t.solution}</pre><button className="secondary" onClick={()=>award('practiced',t.id)}>{p.practiced[t.id]?'Practice recorded ✓':'Record practice · +15 XP'}</button></div>)}</div></div></div></>}
function Exam({p,P,mistake,clearMistake}){const [subject,S]=useState('all'),[mode,M]=useState('index'),[index,I]=useState(0),[answer,A]=useState(-1),[checked,C]=useState(false),[results,R]=useState([]),[custom,Custom]=useState(''),[year,Y]=useState(''),[customSubject,CS]=useState('math');const qs=official.filter(l=>subject==='all'||l.subject===subject);let question=qs[index];function start(){I(0);A(-1);C(false);R([]);M('test')}function check(){C(true);const good=answer===question.correct;R(r=>[...r,good]);if(good)clearMistake(question.id);else mistake(question.id)}function next(){if(index+1===qs.length)M('results');else{I(index+1);A(-1);C(false)}}return <><PageTitle title="Exam practice" subtitle="Practice questions, written mocks and the uploaded Mathematics I question collection."/>
{mode==='test'?<div className="panel exam-test"><div className="section-head"><span className="tag">Practice check {index+1} / {qs.length}</span><button className="secondary" onClick={()=>M('index')}>End practice</button></div><div className="progress"><i style={{width:index/qs.length*100+'%'}}/></div><p className="eyebrow">{question.subjectName} · {question.title}</p><h2>{question.quiz}</h2>{question.options.map((v,i)=><button key={i} disabled={checked} className={'choice '+(answer===i?'selected ':'')+(checked&&i===question.correct?'correct':'')} onClick={()=>A(i)}>{v}</button>)}{checked?<><div className="feedback"><b>{answer===question.correct?'Correct!':'Review the method.'}</b><p>{question.why}</p></div><button className="primary" onClick={next}>{index+1===qs.length?'See results':'Next question'}</button></>:<button className="primary" disabled={answer<0} onClick={check}>Check answer</button>}</div>:mode==='results'?<div className="panel result"><Trophy size={44}/><h2>{results.filter(Boolean).length} / {results.length} correct</h2><p>Review your mistakes in the revision centre, then try the questions again.</p><button className="primary" onClick={()=>M('index')}>Back to exam arena</button></div>:<><div className="two"><div className="panel"><h3>Digital knowledge check</h3><p>Original syllabus-based multiple-choice practice. No timer or penalty.</p><label>Subject<select value={subject} onChange={e=>S(e.target.value)}><option value="all">All 5 subjects</option>{subjects.map(s=><option key={s.id} value={s.id}>{s.short}</option>)}</select></label><button className="primary" onClick={start}>Start {qs.length}-question practice</button></div><div className="panel"><h3>Written mock practice</h3><p>Print the original questions for your selected subject, then attempt them on paper without solutions.</p><button className="secondary" onClick={()=>M('print')}>Prepare printed mock <Printer size={17}/></button>{mode==='print'&&<div className="paper-stack">{qs.map(l=><PaperQuestion l={l} key={l.id}/>)}</div>}{mode==='print'&&<button className="primary" onClick={()=>window.print()}>Print / save PDF</button>}</div></div><PastPapers/><section className="section"><h2>Past paper sources</h2><p>These external indexes have been located; individual papers and exact syllabus versions still need verification.</p><div className="lab-grid sources">{examSources.map(s=><a className="lab-tile" key={s.url} href={s.url} target="_blank" rel="noreferrer"><span className="tag">{s.year}</span><h3>{s.title}</h3><p>{s.description}</p><span>Open source <ExternalLink size={16}/></span></a>)}</div></section><section className="panel"><h3>Add your own past-paper question</h3><p>Keep questions from your own papers in your personal bank. They stay in this browser unless you save an account backup.</p><div className="two"><label>Subject<select value={customSubject} onChange={e=>CS(e.target.value)}>{subjects.map(s=><option key={s.id} value={s.id}>{s.short}</option>)}</select></label><label>Year / source<input value={year} onChange={e=>Y(e.target.value)} placeholder="e.g. 2083 internal assessment"/></label></div><textarea rows="4" placeholder="Type a question from your paper..." value={custom} onChange={e=>Custom(e.target.value)}/><button className="primary" disabled={!custom.trim()||!year.trim()} onClick={()=>{P(o=>({...o,custom:[...o.custom,{id:Date.now(),subject:customSubject,year,text:custom}]}));Custom('');Y('')}}><Plus size={17}/> Add question</button>{p.custom.map(q=><div key={q.id} className="custom-question"><div><small>{subjects.find(s=>s.id===q.subject)?.short} · {q.year}</small><p>{q.text}</p></div><button className="icon-btn" aria-label="Delete question" onClick={()=>P(o=>({...o,custom:o.custom.filter(x=>x.id!==q.id)}))}><Trash2 size={17}/></button></div>)}</section></>}</>}
function Revision({p,award,clearMistake,lesson,go}){const [s,S]=useState('all'),[index,I]=useState(0),[flip,F]=useState(false);let list=lessons.filter(l=>s==='all'||l.subject===s).sort((a,b)=>(p.reviews[a.id]||0)-(p.reviews[b.id]||0));let l=list[index%list.length];return <><PageTitle title="Revision" subtitle="Review flashcards and questions you missed."/><div className="two"><section className="panel"><div className="section-head"><h3>Flashcards</h3><span className="tag">{index%list.length+1}/{list.length}</span></div><label>Subject<select value={s} onChange={e=>{S(e.target.value);I(0);F(false)}}><option value="all">All subjects</option>{allSubjects.map(t=><option key={t.id} value={t.id}>{t.short}</option>)}</select></label><button className="flashcard" onClick={()=>F(!flip)}><small>{flip?'ANSWER':'RECALL'}</small><h2>{flip?l.why:l.quiz}</h2><span>{flip?'Click to see question':'Think first, then reveal'}</span></button><div className="actions"><button className="secondary" onClick={()=>{I(index+1);F(false)}}>Skip</button><button className="primary" disabled={!flip} onClick={()=>{award('reviews',l.id);F(false);I(0)}}>Mark reviewed</button></div></section><section className="panel"><div className="section-head"><h3>Mistake notebook</h3><span className="tag">{Object.keys(p.mistakes).length} to review</span></div>{!Object.keys(p.mistakes).length?<div className="empty"><CheckCircle2 size={32}/><h3>No questions to review</h3><p>Incorrect knowledge checks appear here automatically. </p></div>:Object.keys(p.mistakes).map(id=>{const x=getLesson(id);return x&&<div className="mistake-row" key={id}><div><small>{x.subjectName}</small><b>{x.title}</b><p>{x.quiz}</p><small>{p.mistakes[id].count} incorrect attempt(s)</small></div><button className="secondary" onClick={()=>lesson(id)}>Review</button></div>})}</section></div><section className="panel section"><div className="section-head"><h3>Quick formula reference</h3><button className="text-btn" onClick={()=>go('formulas')}>Full formula library <ChevronRight size={16}/></button></div><div className="formula-grid">{[['2×2 determinant','ad − bc'],['Polar coordinates','x = r cos θ; y = r sin θ'],['Vector magnitude','√(x² + y²)'],['Dot product','aₓbₓ + aᵧbᵧ'],['Power rule','d(xⁿ)/dx = n xⁿ⁻¹'],['Power integral','∫xⁿ dx = xⁿ⁺¹/(n+1) + C, n ≠ −1']].map(([t,v])=><div className="mini" key={t}><small>{t}</small><b>{v}</b></div>)}</div></section></>}
function Planner({p,P}){const [task,T]=useState(''),[date,D]=useState(new Date().toLocaleDateString('en-CA')),[minutes,M]=useState(20);return <><PageTitle title="Study planner" subtitle="Plan your study sessions around classes and breaks."/><div className="two"><section className="panel"><h3>Add a study session</h3><label>Task<input value={task} onChange={e=>T(e.target.value)} placeholder="e.g. Practice determinants"/></label><label>Date<input type="date" value={date} onChange={e=>D(e.target.value)}/></label><label>Minutes<input type="number" min="5" max="120" value={minutes} onChange={e=>M(Number(e.target.value)||0)}/></label><button className="primary" disabled={!task.trim()||!date||minutes<5||minutes>120} onClick={()=>{P(o=>({...o,tasks:[...o.tasks,{id:Date.now(),title:task,date,minutes,done:false}]}));T('')}}><Plus size={18}/> Add session</button></section><section className="panel"><h3>My study sessions</h3>{!p.tasks.length?<div className="empty"><CalendarDays size={32}/><p>No sessions yet. Add one small, manageable goal.</p></div>:p.tasks.slice().sort((a,b)=>a.date.localeCompare(b.date)).map(t=><div className="planner-task" key={t.id}><input aria-label={'Complete '+t.title} type="checkbox" checked={t.done} onChange={e=>P(o=>({...o,tasks:o.tasks.map(x=>x.id===t.id?{...x,done:e.target.checked}:x)}))}/><div><b className={t.done?'strike':''}>{t.title}</b><small>{t.date} · {t.minutes} min</small></div><button className="icon-btn" aria-label="Delete session" onClick={()=>P(o=>({...o,tasks:o.tasks.filter(x=>x.id!==t.id)}))}><Trash2 size={18}/></button></div>)}</section></div></>}
function download(name,content,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
createRoot(document.getElementById('root')).render(<RenderBoundary><Root/></RenderBoundary>);
