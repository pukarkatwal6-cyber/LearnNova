import test from 'node:test'
import assert from 'node:assert/strict'
import {blankDraft,dimensions,lessonFields,validateDraft} from '../src/academicDraft.js'
test('Unpublished curriculum draft round trip and rejection boundaries',()=>{
 const g={institution:'Synthetic',program:'Fixture',semester:'B',id:'cohort'}
 const draft=blankDraft(g)
 for(const field of dimensions)draft[field]='Synthetic '+field
 draft.lessons=[{id:'stable',...Object.fromEntries(lessonFields.map(k=>[k,'Fixture '+k]))}]
 const parse=d=>validateDraft(JSON.stringify(d),g)
 assert.deepEqual(parse(draft),draft)
 for(const bad of [{institution:'Elsewhere'},{cohort:'other'},{published:true},{lessons:[]},{source:''},{lessons:[...draft.lessons,...draft.lessons]},{lessons:[{...draft.lessons[0],script:'bad'}]}])assert.throws(()=>parse({...draft,...bad}))
 assert.throws(()=>validateDraft(' '.repeat(256001),g))
})
