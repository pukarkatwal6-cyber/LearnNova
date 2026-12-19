import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog,question,assess} from '../src/questions.js'
for(const [s,entries] of Object.entries(catalog))test(s+' practice variants and validation',()=>{
 assert.equal(entries.length,3)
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
