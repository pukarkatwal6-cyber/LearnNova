import test from 'node:test';
import assert from 'node:assert/strict';
import {subjects,lessons,getLesson,foundations} from '../src/curriculum.js';
import {determinant2,determinant3,polar,vector,fresh,xp,record} from '../src/models.js';
test('39 syllabus units + 4 foundations, unique IDs',()=>{
 assert.deepEqual(subjects.map(s=>s.units.length),[8,11,10,7,3]);
 assert.equal(foundations.units.length,4);
 assert.equal(new Set(lessons.map(l=>l.id)).size,43);
 for(const l of lessons){
  assert.ok(l.title&&l.concept&&l.nepali&&l.paper&&l.hint&&l.solution);
  assert.ok(l.steps.length>=3&&l.topics.length);
  assert.ok(l.correct>=0&&l.correct<l.options.length&&l.why);
  assert.equal(getLesson(l.id),l)
 }
});
test('determinants include signs and singular cases',()=>{
 assert.equal(determinant2([3,2,1,4]),10);
 assert.equal(determinant2([5,-2,3,4]),26);
 assert.equal(determinant2([1,2,2,4]),0);
 assert.equal(determinant3([1,0,0,0,1,0,0,0,1]),1);
 assert.equal(determinant3([2,1,3,0,4,1,1,2,3]),9);
});
test('polar and vector calculations',()=>{
 const p=polar(5,90);assert.ok(Math.abs(p.x)<1e-9);assert.ok(Math.abs(p.y-5)<1e-9);
 const q=polar(6,60);assert.ok(Math.abs(q.x-3)<1e-9);assert.ok(Math.abs(q.y-3*Math.sqrt(3))<1e-9);
 assert.equal(vector(3,4).magnitude,5);assert.equal(vector(0,-1).angle,270);
});
test('XP awarded only once per activity',()=>{
 let p=fresh();assert.equal(xp(p),0);
 p=record(p,'completed','math-8');assert.equal(xp(p),20);
 p=record(p,'completed','math-8');assert.equal(xp(p),20);
 p=record(p,'practiced','math-8');assert.equal(xp(p),35);
 p=record(p,'reviews','math-8');assert.equal(xp(p),40);
});

import {labGroups,labCatalog,videoLibrary,videosForLesson} from '../src/learningResources.js';
test('all 14 labs are grouped once under the correct five subjects',()=>{
 assert.equal(labGroups.length,5);
 assert.deepEqual(labGroups.map(g=>g.labs.length),[6,3,3,1,1]);
 assert.equal(new Set(labGroups.flatMap(g=>g.labs.map(l=>l[0]))).size,labCatalog.length);
 for(const g of labGroups)for(const l of g.labs)assert.equal(getLesson(l[3]).subject,g.subject.id);
});
test('curated videos have valid lesson mappings and HTTPS links for all labs',()=>{
 assert.equal(videoLibrary.length,19);
 assert.equal(new Set(videoLibrary.map(v=>v.url)).size,videoLibrary.length);
 for(const v of videoLibrary){assert.ok(getLesson(v.lesson));assert.ok(v.title&&v.creator&&v.focus);assert.equal(new URL(v.url).protocol,'https:')}
 for(const l of labCatalog)assert.ok(videosForLesson(l[3]).length);
 assert.ok(labGroups.every(g=>g.videos.length>0));
});
