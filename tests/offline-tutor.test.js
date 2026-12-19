import test from 'node:test'
import assert from 'node:assert/strict'
import {findLessons} from '../src/offlineTutor.js'
import {lessons} from '../src/curriculum.js'

test('Study guide retrieves lessons independently of auth and network',()=>{
 for(const entry of lessons){
  const matches=findLessons(entry.subject,entry.title)
  assert.ok(matches.some(x=>x.id===entry.id),entry.title)
  assert.ok(matches.every(x=>x.subject===entry.subject))
 }
 assert.equal(findLessons('math','What is a diagonal matrix?')[0].id,'math-8')
 assert.deepEqual(findLessons('math','explain please'),[])
 assert.deepEqual(findLessons('unknown','matrix'),[])
 assert.deepEqual(findLessons('c','zzzzzzzz'),[])
})
