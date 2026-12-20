// Serve only the local release output. Block browser requests to hosted services.
import {web} from '../backend/web.js'
import {chromium} from 'playwright-core'
import {once} from 'node:events'
import assert from 'node:assert/strict'
import express from 'express'
import {subjects} from '../src/curriculum.js'

const app=express()
app.use('/LearnNova',express.static('dist',{dotfiles:'deny'}))
app.use(web('dist'))
const server=app.listen(0,'127.0.0.1')
await once(server,'listening')
const origin='http://127.0.0.1:'+server.address().port
let browser
try {
 assert.equal((await fetch(origin+'/api/health')).status,200)
 for(const url of ['/.env.local','/.env.staging.roles.local','/database/v10-practice.sql','/backend/web.js','/api/progress'])
  assert.equal((await fetch(origin+url,{method:'HEAD'})).status,404)
 assert.equal((await fetch(origin+'/api/suk',{method:'POST'})).status,410)
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome'})
 for(const path of ['/','/LearnNova/']){
  for(const role of ['student','teacher','admin','super_admin']){
   const r=await fetch(origin+path+'manuals/'+role+'.pdf',{method:'HEAD'})
   assert.equal(r.status,200)
   assert.equal(r.headers.get('content-type'),'application/pdf')
  }
  const page=await browser.newPage({serviceWorkers:'block'})
  let errors=0
  page.on('pageerror',()=>errors++)
  page.setDefaultTimeout(9000)
  await page.route('**/*',r=>{
   const url=new URL(r.request().url())
   if(url.pathname==='/api/suk')errors++
   if(url.origin===origin&&url.pathname.startsWith(path))return r.continue()
   return r.abort()
  })
  await page.goto(origin+path)
  await page.locator('aside nav [aria-label="SUK Study Assistant"]').click()
  for(const s of subjects){
   await page.getByLabel('Course',{exact:true}).selectOption(s.id)
   await page.getByLabel('Find a topic').fill(s.units[0].title)
   await page.getByRole('button',{name:'Search lessons'}).click()
   await page.getByText('Closest lesson · '+s.units[0].title,{exact:true}).waitFor()
  }
  await page.locator('.help-link').click()
  assert.equal(await page.locator('.guide-layout a[href$=".pdf"]').evaluate(a=>a.pathname),path+'manuals/student.pdf')
  assert.equal(errors,0)
  await page.close()
  console.log('Local release passed at '+path+' with four manuals and '+subjects.length+' searchable courses')
 }
} finally {await browser?.close();server.close()}
