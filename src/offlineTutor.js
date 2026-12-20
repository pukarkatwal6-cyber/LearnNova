import {lessons} from './curriculum.js'

const ignore=new Set('what when where which why who does how please explain about show example examples give help with this that from have into some tell could would should need understand solve question example difference between using and are the for can you me'.split(' '))
function terms(text){
 const words=text.toLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[]
 return new Set(words.filter(w=>w.length>1&&!ignore.has(w)).map(w=>{
  if(w==='matrices')return 'matrix'
  return w.length>4?w.replace(/s$/,''):w
 }))
}
const index=lessons.map(lesson=>({
 lesson,heading:terms(lesson.title),topics:terms(lesson.topics.join(' ')),
 body:terms([lesson.concept,lesson.nepali,lesson.example,...lesson.steps].join(' '))
}))

export function findLessons(subject,question){
 const query=terms(question.slice(0,1500))
 return index.filter(x=>x.lesson.subject===subject).map(x=>{
  let score=0
  for(const term of query)score+=x.heading.has(term)?6:x.topics.has(term)?3:x.body.has(term)?1:0
  return {lesson:x.lesson,score}
 }).filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,3).map(x=>x.lesson)
}
