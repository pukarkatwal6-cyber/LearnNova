import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readLocal,writeLocal,storageKey,newProgress,normalizeProgress,saveCloudProgress,readCloudProgress} from '../src/cloudProgress.js';

test('guest and authenticated progress use separate storage keys',()=>{
 const data=new Map(),storage={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
 writeLocal(storage,null,{...newProgress(),completed:{'math-8':123}});
 writeLocal(storage,'student-a',{...newProgress('student-a'),completed:{'math-1':456}});
 assert.notEqual(storageKey(),storageKey('student-a'));
 assert.equal(readLocal(storage,null).completed['math-8'],123);
 assert.deepEqual(readLocal(storage,'student-a').completed,{'math-1':456});
 assert.deepEqual(readLocal(storage,'student-b').completed,{});
});
test('normalizes defaults, validates lesson IDs and removes malformed records',()=>{
 const p=normalizeProgress({completed:{'math-8':123,invalid:23},mistakes:{'math-1':{at:21,count:2},'math-8':null},tasks:[{id:1,date:'2026-12-16',title:'Study',minutes:20,done:false},{}],theme:'invalid',name:'Student'},'student-a');
 assert.deepEqual(p.completed,{'math-8':123});
 assert.equal(p.mistakes['math-1'].count,2);
 assert.equal(p.tasks.length,1);
 assert.equal(p.theme,'light');
 assert.throws(()=>normalizeProgress([],'student-a'),/Invalid progress/);
});
test('cloud backup saves only the signed-in user progress, and restores it by user id',async()=>{
 let payload,filter,table;
 const client={from(t){table=t;return {upsert:async (row,options)=>{payload=row;assert.equal(options.onConflict,'user_id');return {error:null}},select(fields){assert.equal(fields,'progress,updated_at');return {eq(k,v){filter=[k,v];return {maybeSingle:async()=>({data:payload,error:null})}}}}}}};
 const progress={...newProgress('student-a'),completed:{'math-8':123}};
 const saved=await saveCloudProgress(client,'student-a',progress);
 assert.equal(table,'student_progress');
 assert.equal(payload.user_id,'student-a');
 assert.equal(payload.updated_at,saved);
 const backup=await readCloudProgress(client,'student-a');
 assert.deepEqual(filter,['user_id','student-a']);
 assert.equal(backup.progress.completed['math-8'],123);
 await assert.rejects(()=>saveCloudProgress(client,null,progress),/Sign in/);
});
test('cloud errors propagate and an empty backup is reported distinctly',async()=>{
 const read=(response)=>({from:()=>({select:()=>({eq:()=>({maybeSingle:async()=>response})})})});
 assert.equal(await readCloudProgress(read({data:null,error:null}),'student-a'),null);
 await assert.rejects(()=>readCloudProgress(read({error:new Error('Permission denied')}),'student-a'),/Permission denied/);
});
