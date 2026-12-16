import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {formulaGroups,formulaCount,findFormulas} from '../src/formulas.js';
import {getLesson} from '../src/curriculum.js';
test('reference covers all eight math units plus foundations with navigable lesson IDs',()=>{
 assert.equal(formulaGroups.length,9);assert.equal(formulaCount,91);
 for(const g of formulaGroups){assert.ok(getLesson(g.id));assert.ok(g.items.every(i=>i.name&&i.formula&&i.use&&i.example))}
 assert.ok(findFormulas('determinant','math-8')[0].items.length);
 assert.equal(findFormulas('nonexistent question').length,0);
});
test('user supplied PDF packaged unchanged in expected path',async()=>{
 const bytes=await readFile(new URL('../public/resources/bit-math-i-past-papers.pdf',import.meta.url));
 assert.equal(bytes.subarray(0,5).toString(),'%PDF-');assert.equal(bytes.length,8572744);
});
test('study chat and AI routes are removed without removing formula or exam pages',async()=>{
 const app=await readFile(new URL('../src/main.jsx',import.meta.url),'utf8');
 const resources=await readFile(new URL('../src/StudyResources.jsx',import.meta.url),'utf8');
 const backend=await readFile(new URL('../backend/server.js',import.meta.url),'utf8');
 const desk=await readFile(new URL('../src/StudyDesk.jsx',import.meta.url),'utf8');
 assert.match(app,/Math formulas/);
 assert.match(app,/<PastPapers\/>/);
 assert.match(resources,/export function FormulaLibrary/);
 assert.doesNotMatch(app+resources+backend+desk,/TutorChat|openTutor|Study tutor|api\/tutor|OPENAI_API_KEY/);
});
