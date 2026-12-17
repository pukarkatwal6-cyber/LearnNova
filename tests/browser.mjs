import {chromium} from 'playwright-core'
import {createServer} from 'vite'
import assert from 'node:assert/strict'

const server=await createServer({server:{host:'127.0.0.1',port:0,open:false}})
let browser
try{
 await server.listen()
 const origin=server.resolvedUrls.local[0]
 browser=await chromium.launch({channel:process.env.BROWSER_CHANNEL||'chrome',headless:true})
 console.log('Browser',browser.version())
 const page=await browser.newPage({viewport:{width:1440,height:950}})
 page.setDefaultTimeout(10000)
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 page.on('console',m=>{if(m.type()==='error')errors.push(m.text().split('\n')[0].slice(0,120))})
 await page.route('**/*',route=>route.request().url().startsWith(origin)?route.continue():route.abort())
 await page.goto(origin,{waitUntil:'networkidle'})
 console.log('Console and exceptions:',errors)
 console.log('Visible characters:',(await page.locator('body').innerText()).length)
 assert.deepEqual(errors,[])
 const nav=name=>page.locator('nav button').filter({hasText:name}).click()
 await page.locator('main h1').first().waitFor()
 const watched=Object.keys(server.watcher.getWatched())
 assert.ok(watched.some(path=>path.endsWith('src')))
 assert.ok(!watched.some(path=>path.includes('.v8-check')))
 console.log('Vite watcher excludes .v8-check')
 if(process.env.LEARNNOVA_SCREENSHOT)await page.screenshot({path:'.v8-check/home.png'})
 for(const name of ['Courses','Interactive labs','Written practice','Exam practice','Math formulas','Revision','Study planner','SUK AI Tutor','BIT campus','Study desk']){
  await nav(name)
  const main=page.locator('main')
  if(name==='BIT campus'){
   await main.getByRole('button',{name:'Sign in',exact:true}).click()
   await main.locator('input[type=email]').waitFor()
  }
  assert.ok((await main.innerText()).trim().length>30)
  console.log('Rendered',name)
 }
 assert.deepEqual(errors,[])
 // Exercise the missing-function response without a Supabase connection.
 const message=await page.evaluate(async()=>{
  const {readCampusRole}=await import('/src/Campus.jsx')
  try{await readCampusRole({rpc:async()=>({error:{code:'PGRST202'}})})}
  catch(error){return error.message}
 })
 assert.match(message,/awaiting the V8 database upgrade/)
 await page.setViewportSize({width:390,height:844})
 await page.reload({waitUntil:'networkidle'})
 await page.locator('main h1').first().waitFor()
 assert.deepEqual(errors,[])
 console.log('Missing schema handled and mobile reload passed')
}finally{
 await browser?.close()
 await server.close()
}
