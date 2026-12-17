import test from 'node:test'
import assert from 'node:assert/strict'
import {retrieve,generate} from '../backend/suk.js'
import {lessons} from '../src/curriculum.js'
test('retrieval stays in course and rejects unmatched topics',()=>{
 const l=lessons.find(x=>x.subject==='math')
 assert.ok(retrieve(l.title,'math').some(x=>x.id===l.id))
 assert.deepEqual(retrieve('xyzxyzxyz','math'),[])
 assert.deepEqual(retrieve(l.title,'unknown'),[])
})
test('no provider call without configuration',async()=>{
 delete process.env.GEMINI_API_KEY
 await assert.rejects(generate('test'),/GEMINI_API_KEY/)
})
