import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog,question,assess,nextSeed} from '../src/questions.js'
test('Transfer checks use independent reference results and avoid consecutive repeats',()=>{
 for(let i=0;i<200;i++){
  const a=5+i,b=2+Math.floor(i/3)%97
  assert.equal(question('c',4,'challenge',i).value,a+b)
  assert.equal(question('math',4,'challenge',i).value,Math.hypot(-3*a,4*a))
  assert.equal(question('it',4,'guided',i).correct,['Learner ID plus course ID','Learner ID','Course ID'][i%3])
  const c=question('c',3,'challenge',i)
  assert.equal(c.value,[b-a,b,2*b][i%3])
  const end=b+2+i%9
  const integral=x=>x*x/2+a*x
  assert.equal(question('math',3,'challenge',i).value,integral(end)-integral(b))
  assert.equal(question('it',3,'guided',i).correct,['RAM capacity','Processor time','Network bandwidth'][i%3])
  for(const s of ['comm','soc']){
   const q=question(s,3,'guided',i)
   assert.equal(assess(q,'response'),'reflection')
   assert.ok(q.criteria.length>=3)
  }
 }
})
for(const [s,entries] of Object.entries(catalog))test(s+' practice variants and validation',()=>{
 assert.equal(entries.length,5)
 for(let f=0;f<entries.length;f++)assert.notEqual(question(s,f,'guided',nextSeed(s,f,'guided',[],0)).prompt,question(s,f,'guided',0).prompt)
 for(const level of ['guided','challenge'])for(let f=0;f<entries.length;f++)for(let i=0;i<500;i++){
  const q=question(s,f,level,i)
  assert.ok(q.example&&q.solution&&q.prompt)
  assert.equal(assess(q,' '),'empty')
  if(q.criteria)assert.equal(assess(q,'essay'),'reflection')
  else if(q.options){
   assert.ok(q.options.includes(q.correct))
   assert.equal(assess(q,q.correct),'correct')
   assert.equal(assess(q,q.options.find(x=>x!==q.correct)),'choice')
  }else{
   assert.equal(assess(q,String(q.value)),'correct')
   assert.equal(assess(q,'1/0'),'format')
   assert.equal(assess(q,String(q.value+1))==='correct',false)
  }
 }
})
