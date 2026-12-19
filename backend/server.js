import {reportHandler} from './reports.js';
import express from 'express';
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { subjects, foundations, lessons, examSources } from '../src/curriculum.js';
const here=path.dirname(fileURLToPath(import.meta.url));
const app=express();
app.disable('x-powered-by');
app.use(express.json({limit:'256kb'}));
// Local development API only. Do not expose this server publicly: no user auth.
app.post('/api/suk', (_req,res)=>res.status(410).json({error:'Use the offline study library.'}))
app.get('/api/management/:portal/report.csv',reportHandler());
app.get('/api/health',(_req,res)=>res.json({status:'ok',version:'1.0.0',mode:'local'}));
app.get('/api/curriculum',(_req,res)=>res.json({subjects,foundations,examSources}));
app.get('/api/lessons/:id',(req,res)=>{
 const l=lessons.find(x=>x.id===req.params.id);
 if(!l)return res.status(404).json({error:'Lesson not found'});
 res.json(l);
});
app.get('/api/progress',async (_req,res)=>{
 try{res.json(JSON.parse(await readFile(path.join(here,'local-data.json'),'utf8')))}
 catch(e){if(e.code==='ENOENT')res.status(404).json({error:'No local backup yet'});else res.status(500).json({error:'Cannot read local backup'})}
});
app.put('/api/progress',async(req,res)=>{
 if(!req.body||typeof req.body!=='object'||Array.isArray(req.body)||!req.body.completed||!req.body.practiced||!req.body.reviews)return res.status(400).json({error:'Invalid progress data'});
 try{await writeFile(path.join(here,'local-data.json'),JSON.stringify(req.body,null,2));res.json({saved:true})}
 catch{res.status(500).json({error:'Could not save local backup'})}
});
app.use(express.static(path.resolve(here,'../dist')));
app.listen(4000,'127.0.0.1',()=>console.log('LearnNova local API + built app: http://127.0.0.1:4000'));
