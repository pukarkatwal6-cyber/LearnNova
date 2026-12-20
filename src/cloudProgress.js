import {fresh} from './models.js';
import {lessons,subjects} from './curriculum.js';

const lessonIds = new Set(lessons.map(l=>l.id));
const subjectIds = new Set(subjects.map(s=>s.id));
const object = x=>x!==null && typeof x==='object' && !Array.isArray(x);
const string = (x,max)=>typeof x==='string'?x.slice(0,max):'';
const time = x=>typeof x==='number' && Number.isFinite(x) && x>0;
export const storageKey = uid=>uid?'learnnova-v1-user-'+uid:'learnnova-v1';
export const newProgress = uid=>({...fresh(),name:uid?'Learner':'Guest'});
export function normalizeProgress(value,uid){
 if(!object(value)) throw new Error('Invalid progress data');
 const base=newProgress(uid);
 for(const k of ['completed','practiced','reviews']){
  if(object(value[k])) for(const [id,t] of Object.entries(value[k])) if(lessonIds.has(id)&&time(t)) base[k][id]=t;
 }
 if(object(value.mistakes)) for(const [id,m] of Object.entries(value.mistakes)){
  if(lessonIds.has(id)&&object(m)&&time(m.at)&&Number.isSafeInteger(m.count)&&m.count>0) base.mistakes[id]={at:m.at,count:m.count};
 }
 base.tasks=Array.isArray(value.tasks)?value.tasks.filter(t=>object(t)&&time(t.id)&&typeof t.title==='string'&&typeof t.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(t.date)&&Number.isFinite(t.minutes)&&t.minutes>=5&&t.minutes<=120).map(t=>({id:t.id,title:string(t.title,1000),date:t.date,minutes:t.minutes,done:t.done===true})):[];
 base.custom=Array.isArray(value.custom)?value.custom.filter(q=>object(q)&&time(q.id)&&subjectIds.has(q.subject)&&typeof q.year==='string'&&typeof q.text==='string').map(q=>({id:q.id,subject:q.subject,year:string(q.year,1000),text:string(q.text,30000)})):[];
 if(typeof value.name==='string') base.name=!uid&&value.name==='Pukar'?'Guest':string(value.name,30);
 if(['dark','light'].includes(value.theme)) base.theme=value.theme;
 if(['en','mixed'].includes(value.lang)) base.lang=value.lang;
 if(lessonIds.has(value.last)) base.last=value.last;
 return base;
}
export function readLocal(storage,uid){
 try{const raw=storage.getItem(storageKey(uid));return raw?normalizeProgress(JSON.parse(raw),uid):newProgress(uid);}
 catch{return newProgress(uid);}
}
export function writeLocal(storage,uid,p){
 try{storage.setItem(storageKey(uid),JSON.stringify(p));return true;}catch{return false;}
}
export async function readCloudProgress(client,uid){
 if(!uid) throw new Error('Sign in first.');
 const {data,error}=await client.from('student_progress').select('progress,updated_at').eq('user_id',uid).maybeSingle();
 if(error) throw error;
 if(!data) return null;
 return {progress:normalizeProgress(data.progress,uid),updated_at:data.updated_at};
}
export async function saveCloudProgress(client,uid,progress){
 if(!uid) throw new Error('Sign in first.');
 const updated_at=new Date().toISOString();
 const {error}=await client.from('student_progress').upsert({user_id:uid,progress:normalizeProgress(progress,uid),updated_at},{onConflict:'user_id'});
 if(error) throw error;
 return updated_at;
}
