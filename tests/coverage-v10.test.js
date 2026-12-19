import test from 'node:test'
import assert from 'node:assert/strict'
import {lessons,subjects} from '../src/curriculum.js'
import {labCatalog} from '../src/learningResources.js'
import {bitOutline} from '../src/bitOutline.js'
import {mapUnits} from '../src/coverage.js'

for(const {id} of subjects) test('Outline and lesson evidence for '+id,()=>{
 const {units,extra}=mapUnits(id,bitOutline[id],lessons,labCatalog)
 assert.equal(units.length,{math:7,c:11,it:9,soc:7,comm:3}[id])
 assert.deepEqual(units.filter(u=>!u.links.length).map(u=>u.number),id==='it'?[8]:[])
 assert.deepEqual(extra.map(l=>l.id),id==='math'?['math-7']:[])
 for(const l of [...units.flatMap(u=>u.links),...extra]){
  assert.ok(l.example && l.steps.length && l.quiz && l.options[l.correct] && l.why && l.paper && l.solution,l.id)
 }
})
test('Subject links reject unrelated lessons and allow new subjects',()=>{
 const outline=[[1,'Fixture',['test-id'],'Synthetic']]
 assert.throws(()=>mapUnits('test',outline,lessons,[]),/cross-subject/)
 assert.equal(mapUnits('test',outline,[{id:'test-id',subject:'test'}],[]).units[0].links.length,1)
})
