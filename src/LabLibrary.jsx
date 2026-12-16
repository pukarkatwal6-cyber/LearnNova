import React from 'react';
import {FlaskConical,PlayCircle,ExternalLink,Layers,Calculator,Code2,Cpu,Users,MessagesSquare} from 'lucide-react';
import {labGroups,videosForLesson} from './learningResources.js';
const icons={Calculator,Code2,Cpu,Users,MessagesSquare};
export function VideoLinks({videos,compact=false,title='Video tutorials'}){
 if(!videos.length)return null;
 return <section className={'video-section '+(compact?'video-compact':'')}>
 <div className="video-heading"><PlayCircle size={19}/><h3>{title}</h3></div>
 <div className="video-grid">{videos.map(v=><a key={v.url} className="video-link" href={v.url} target="_blank" rel="noopener noreferrer">
  <span className="video-play"><PlayCircle size={21}/></span>
  <div><small>{v.creator}</small><strong>{v.title}</strong><p>{v.focus}</p></div>
  <ExternalLink size={16} className="external-icon" aria-label="Opens in a new tab"/>
 </a>)}</div>
 </section>
}
export function LabLibrary({filter,setFilter,openLab}){
 const groups=labGroups.filter(g=>filter==='all'||g.subject.id===filter);
 return <>
 <div className="lab-filter" role="group" aria-label="Filter laboratories by subject">
 <button className={filter==='all'?'active':''} aria-pressed={filter==='all'} onClick={()=>setFilter('all')}><Layers size={17}/> All subjects <span>14</span></button>
 {labGroups.map(g=>{const I=icons[g.subject.icon];return <button key={g.subject.id} style={{'--lab-color':g.subject.color}} className={filter===g.subject.id?'active':''} aria-pressed={filter===g.subject.id} onClick={()=>setFilter(g.subject.id)}><I size={17}/>{g.subject.short}<span>{g.labs.length}</span></button>})}
 </div>
 <div className="lab-library">{groups.map(({subject,labs,videos})=>{const I=icons[subject.icon];return <section key={subject.id} className="subject-lab-group" style={{'--lab-color':subject.color}}>
 <div className="lab-group-title"><div className="lab-group-icon"><I size={25}/></div><div><h2>{subject.name}</h2><p>{labs.length} interactive {labs.length===1?'lab':'labs'} · {videos.length} recommended videos</p></div></div>
 <div className="lab-resource-columns"><div className="lab-resource-column"><h3>Practice labs</h3><div className="lab-grid">{labs.map(([id,title,desc,lessonId])=><button className="lab-tile subject-lab-tile" key={id} onClick={()=>openLab(id)}>
 <div className="subject-icon"><FlaskConical size={23}/></div><h3>{title}</h3><p>{desc}</p><span>Open lab</span>
 </button>)}</div></div>
 <VideoLinks videos={videos} title="Video tutorials"/></div>
 </section>})}</div>
 <p className="video-disclaimer">Video links open external resources in a new tab. They supplement the syllabus and may not cover every listed topic.</p>
 </>
}
export function RelatedVideos({lessonId,compact=false}){
 return <VideoLinks videos={videosForLesson(lessonId)} compact={compact} title={compact?'Video explanation':'Recommended videos for this lab'}/>
}
