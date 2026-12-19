import test from 'node:test'
import assert from 'node:assert/strict'
import {families,numberValue,matches} from '../src/practiceEngine.js'
test('Generated exercises, answer boundaries and rubric separation',()=>{
 for(const input of ['','1/0','2x','Infinity','3/0.5','1+2','NaN'])assert.equal(numberValue(input),null)
 assert.ok(matches('1 / 4',0.25))
 for(let i=0;i<200;i++){
  const c=families.c(i)
  let total=0
  for(let j=1;j<=3+i%8;j++)total+=(1+Math.floor(i/8)%5)*j
  assert.equal(c.value,total)
  const [a,b,x,y]=families.math(i).prompt.match(/\d+/g).map(Number)
  assert.equal(families.math(i).value,a*y-b*x)
  const [files,size]=families.it(i).prompt.match(/\d+/g).map(Number)
  assert.ok(matches(files*size+'/1024',families.it(i).value))
  for(const id of ['soc','comm']){
   assert.equal(families[id](i).criteria.length,3)
   assert.equal(families[id](i).value,undefined)
  }
 }
})
