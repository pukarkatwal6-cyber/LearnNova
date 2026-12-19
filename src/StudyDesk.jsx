import React from 'react';
import {BookOpen, CalendarDays, FileText, FlaskConical, NotebookPen, CheckCircle2, Calculator} from 'lucide-react';
import {subjects, foundations} from './curriculum.js';

const courseTopics={
  math:'Coordinates, vectors, matrices and calculus',
  c:'C syntax, control flow, arrays, functions and pointers',
  it:'Hardware, software, databases and networks',
  soc:'Society, culture, development and IT ethics',
  comm:'Speaking, academic reading and writing',
  foundation:'Arithmetic, algebra and trigonometry'
};
export function CourseList({p, openSubject, includeFoundation=false}){
  const list=includeFoundation?[foundations,...subjects]:subjects;
  return <div className="course-list" aria-label="Library subjects">
    <div className="course-list-head" aria-hidden="true"><span>Subject</span><span>Units</span><span>Progress</span><span/></div>
    {list.map(s=>{
      const done=s.units.filter((_,i)=>p.completed[s.id+'-'+(i+1)]).length;
      return <button className="course-line" key={s.id} onClick={()=>openSubject(s.id)} aria-label={s.name+', '+done+' of '+s.units.length+' introductions completed'}>
        <div className="course-label"><span className="course-rule" style={{background:s.color}}/><div><strong>{s.name}</strong><small>{courseTopics[s.id]}</small></div></div>
        <span className="course-units">{s.units.length}<small>{s.id==='foundation'?'lessons':'units'}</small></span>
        <div className="course-status"><span>{done}/{s.units.length} complete</span><div className="progress" aria-hidden="true"><i style={{width:(done/s.units.length*100)+'%'}}/></div></div>
        <span className="course-action">Open</span>
      </button>
    })}
  </div>
}

function StudyStat({number,label}){return <div className="study-stat"><strong>{number}</strong><span>{label}</span></div>}

export default function StudyDesk({p,next,done,totalXP,mastery,openSubject,openLesson,go}){
  const upcoming=(p.tasks||[]).filter(t=>!t.done).slice().sort((a,b)=>a.date.localeCompare(b.date)).slice(0,3);
  const dateLabel=new Intl.DateTimeFormat('en-GB',{weekday:'long',day:'numeric',month:'long'}).format(new Date());
  return <div className="study-desk">
    <header className="desk-header">
      <div><p className="desk-context">Independent study</p><h1>Study desk</h1><p className="desk-greeting">Hello, {p.name||'student'}. What are you working on today?</p></div>
      <div className="desk-date"><CalendarDays size={17}/><span>{dateLabel}</span></div>
    </header>
    <div className="desk-top">
      <section className="resume-study">
        <div className="resume-top"><span>Continue studying</span><span>{next.subject==='foundation'?'Foundation course':'Unit '+next.unit}</span></div>
        <div className="resume-content">
          <p>{next.subjectName}</p>
          <h2>{next.title}</h2>
          <div className="topic-preview">{next.topics.slice(0,3).join(' · ')}</div>
          <button className="primary" onClick={()=>openLesson(next.id)}><BookOpen size={17}/> Open lesson</button>
        </div>
        <div className="resume-bottom">Lesson notes, worked example and written practice</div>
      </section>
      <section className="semester-progress">
        <h2>Library progress</h2>
        <div className="semester-progress-value"><strong>{done}<span> / {subjects.reduce((n,s)=>n+s.units.length,0)}</span></strong><span>{mastery}%</span></div>
        <div className="progress" aria-label={mastery+' percent completed'}><i style={{width:mastery+'%'}}/></div>
        <p>Unit introductions completed</p>
        <div className="study-stats">
          <StudyStat number={Object.keys(p.practiced).length} label="Paper exercises"/>
          <StudyStat number={Object.keys(p.mistakes).length} label="To review"/>
          <StudyStat number={totalXP} label="XP"/>
        </div>
      </section>
    </div>
    <div className="desk-body">
      <section className="desk-courses">
        <div className="desk-section-heading"><h2>Coursework</h2><button className="text-btn" onClick={()=>go('subjects')}>Full curriculum</button></div>
        <CourseList p={p} openSubject={openSubject}/>
        <div className="foundation-note">
          <div><h3>Need a refresher?</h3><p>Review arithmetic, algebra and trigonometry before starting Mathematics I.</p></div>
          <button className="secondary" onClick={()=>openSubject('foundation')}>Math from Zero</button>
        </div>
      </section>
      <aside className="desk-aside">
        <section className="desk-utilities">
          <h2>Study tools</h2>
          <button onClick={()=>go('labs')}><FlaskConical size={19}/><div><strong>Interactive labs</strong><small>Simulations and video lessons</small></div></button>
          <button onClick={()=>go('notebook')}><NotebookPen size={19}/><div><strong>Written practice</strong><small>Print or copy questions</small></div></button>
          <button onClick={()=>go('exam')}><FileText size={19}/><div><strong>Exam practice</strong><small>Quizzes and uploaded maths papers</small></div></button>
          <button onClick={()=>go('formulas')}><Calculator size={19}/><div><strong>Math formulas</strong><small>Topic-wise reference with examples</small></div></button>
          <button onClick={()=>go('revision')}><CheckCircle2 size={19}/><div><strong>Revision</strong><small>Flashcards and mistakes</small></div></button>
        </section>
        <section className="desk-agenda">
          <div className="desk-section-heading"><h2>Study plan</h2><button className="text-btn" onClick={()=>go('planner')}>Manage</button></div>
          {upcoming.length?<ul className="agenda-list">{upcoming.map(t=><li key={t.id}><strong>{t.title}</strong><small>{t.date} · {t.minutes} min</small></li>)}</ul>:<><p>No sessions planned yet.</p><button className="secondary" onClick={()=>go('planner')}>Plan a session</button></>}
        </section>
      </aside>
    </div>
  </div>
}
