import React,{useState} from 'react'
import {ArrowRight,BookOpen,Download,Check,GraduationCap,ShieldCheck,Users,X} from 'lucide-react'
import {Intro} from './Learning.jsx'

const guides={
 guest:['Welcome to LearnNova','Explore a course or sign in to find your campus.',['Start learning','Choose Courses, open a subject and select a unit. Guest work stays on this device.','subjects'],['Connect your account','Open Account & backup to sign in, register or request a password recovery link.','account']],
 student:['Student','Start a lesson, join a group and keep track of your progress.',['Join your campus','Choose your institution, program, semester and batch. Request verification with your registration number.','campus'],['Use the study library','Open a course and follow the five lesson steps. A correct knowledge check records a completed unit.','subjects'],['Study offline','Search SUK by course and topic. Read a worked example, attempt the check and expand the hint. SUK does not generate text.','suk'],['Save your work','Use Account & backup to save a cloud backup. Restore replaces local progress. Export a copy from Settings first.','account']],
 teacher:['Teacher','Manage your assigned groups and teaching materials.',['Check your groups','Open Overview to see assigned groups. In Students, select a group and check the registration before approving.'],['Publish materials','Choose Materials, then your group and subject. Add a chapter and upload a PDF, PNG or JPEG up to 10 MB.'],['Prepare a revision','In Materials select your group and expand Curriculum draft studio. Validate the content and protect any exported answer keys.'],['Notify a class','Open Announcements, select the group and review your message before publishing.']],
 admin:['Institution Admin','Manage the academic structure and enrollment for your institution.',['Set up academics','Under Academics, create a program, add a semester and create a group for the batch.'],['Assign a teacher','In Students, choose a group and select an authorized teacher at your institution. Contact the Super Admin for role changes.'],['Review a revision','When revisions are enabled, check the author, academic sources, rights and answer variants before approving another author’s work.'],['Review enrollment','Compare registrations with institutional records before approval. Use Overview for counts and CSV export.']],
 super_admin:['Super Admin','Manage institutions, staff access and platform controls.',['Configure an institution','Open Academics to set up programs, semesters and groups. Select the institution before previewing or replacing its photo.'],['Review staff access','In Users & roles, verify the account and institution before granting access. Check changes in Audit log.'],['Review platform controls','Check enrollment and limits in System & AI. External AI is disabled. Review historical usage and investigate unexpected changes.']]
}
export function Guide({role,go,destination,manual=true}){
 const id=Object.hasOwn(guides,role)?role:'guest'
 const [title,summary,...steps]=guides[id]
 const pdf=id==='guest'?'student':id
 return <>
  <Intro title={manual?'Help & support':title} subtitle={summary}/>
  <div className="guide-layout">
   <section className="panel guide-steps">
    <h2><BookOpen/>{manual?(id==='guest'?'Getting started':title+' guide'):'Your first steps'}</h2>
    {steps.map(([heading,body,route],i)=><article key={heading}>
     <b>{i+1}</b><div><h3>{heading}</h3><p>{body}</p>
     {route?<button className="text-btn" onClick={()=>go(route)}>Open <ArrowRight size={16}/></button>:destination&&<a className="text-btn" href={'#/'+destination}>Open dashboard <ArrowRight size={16}/></a>}
     </div></article>)}
   </section>
   <div className="rail"><section className="panel"><h3><Download/>User manual</h3><p>Follow the illustrated steps for your role. Screenshots use sample accounts.</p>
    <a className="primary" href={'./manuals/'+pdf+'.pdf'} target="_blank" rel="noopener">Open {id==='guest'?'student':title} PDF</a></section>
    <section className="panel"><h3><ShieldCheck/>Need help?</h3><p>For missing groups or incorrect permissions, contact your institution with the group name. Never share a password or recovery link.</p>
    <button className="secondary" onClick={()=>go('settings')}>Settings &amp; export</button></section>
    <button className="secondary" onClick={()=>go(manual?'welcome':'home')}>{manual?'Replay introduction':'Go to Home'}</button>
   </div>
  </div>
 </>
}
export function Welcome({uid,role,go}){
 const key='ln-welcome-'+(uid||'guest')+'-'+role
 const [hidden,hide]=useState(()=>{try{return localStorage.getItem(key)==='done'}catch{return false}})
 function close(){hide(true);try{localStorage.setItem(key,'done')}catch{}}
 if(hidden)return null
 return <section className="welcome"><GraduationCap/><div><b>{role==='guest'?'New to LearnNova?':guides[role]?.[0]+' introduction'}</b><p>{guides[role]?.[1]}</p></div>
  <button className="primary" onClick={()=>{close();go('welcome')}}>Get started <ArrowRight size={16}/></button>
  <button className="icon-btn" onClick={close} aria-label="Dismiss introduction"><X size={18}/></button></section>
}
