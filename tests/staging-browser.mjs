import {mkdir,readFile} from 'node:fs/promises'
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { fixture } from '../staging/fixture.mjs'
import { accounts, email } from '../staging/bundle.mjs'
import { start } from '../staging/app.mjs'

const fake = 'https://learnnovafixturetest.supabase.co'
const { db, as } = await fixture()
await db.exec('grant delete on storage.objects to authenticated')
await db.exec(await readFile('database/v9-campus.sql','utf8'))
await db.exec(await readFile('database/v10-practice.sql','utf8'))
process.env.LN_STAGE_PRACTICE='true'
await mkdir('.v8-check/v9',{recursive:true})
let server, browser
try {
  server = await start({url: fake, key: 'sb_publishable_fixture'}, 0)
  const origin = 'http://127.0.0.1:' + server.address().port
  browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'})
  for (const role of [...accounts,'deviceA','deviceB','deviceC']) {
    const device=role.startsWith('device')
    const user = await as(email(device?'student':role))
    const page = await browser.newPage({serviceWorkers:'block'})
    page.setDefaultTimeout(7000)
    async function capture(name){
      for(const theme of ['light','dark']){
        if(await page.evaluate(()=>document.documentElement.dataset.theme)!==theme)await page.getByTitle('Toggle theme').click()
        for(const width of [390,768,1024,1440]){
          await page.setViewportSize({width,height:900})
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),role+' '+name+' overflow '+width)
          if(width===1440||width===390)await page.screenshot({path:'.v8-check/v9/'+theme+'-'+width+'-'+role+'-'+name+'.png',animations:'disabled'})
        }
      }
    }
    let revoked=false,updates=0
    const stored=new Set()
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const token = crypto.randomUUID()
    await page.route('**/*', async route => {
      const req = route.request()
      const url = new URL(req.url())
      if(url.pathname==='/api/suk')errors.push('Unexpected tutor request')
      if (url.origin === origin) return route.continue()
      if (url.origin !== fake) return route.abort()
      const respond = (json, status=200, headers={}) => route.fulfill({
        status, json, headers:{'access-control-allow-origin':origin,
          'access-control-expose-headers':'content-range', ...headers},
      })
      const path = url.pathname
      if (path === '/auth/v1/token') {
        const credentials = req.postDataJSON()
        if (credentials.email !== user.email || credentials.password !== 'demo-password')
          return respond({message:'Invalid login credentials'},400)
        return respond({user, access_token:token, refresh_token:crypto.randomUUID(),
          token_type:'bearer', expires_in:3600})
      }
      if (req.headers().authorization !== 'Bearer ' + token) return respond({},401)
      if(path==='/auth/v1/user'&&req.method()==='PUT'){
        updates++
        if(req.postDataJSON().password!=='synthetic-replacement')errors.push('Unexpected update payload')
        return respond(user)
      }
      if(path==='/auth/v1/logout'){
        revoked=url.searchParams.get('scope')==='global'
        return respond({})
      }
      if(path.startsWith('/storage/v1/object/')){
        const name=path.split('/ln-campus/')[1]
        if(req.method()==='POST'){
          await db.query("insert into storage.objects values ('ln-campus',$1)",[name])
          stored.add(name)
          return respond({Key:'ln-campus/'+name})
        }
        if(req.method()==='GET'&&stored.has(name)){
          return route.fulfill({body:await readFile('public/campus.png'),contentType:'image/png',headers:{'access-control-allow-origin':origin}})
        }
        if(req.method()==='DELETE'){
          const [key]=req.postDataJSON().prefixes
          const result=await db.query("delete from storage.objects where bucket_id='ln-campus' and name=$1 returning name",[key])
          if(result.rows.length)stored.delete(key)
          return respond(result.rows)
        }
      }
      if(path==='/rest/v1/ln_institutions'&&req.method()==='PATCH'){
        const {campus_photo}=req.postDataJSON()
        const name=url.searchParams.get('name').slice(3)
        const result=await db.query('update ln_institutions set campus_photo=$1 where name=$2 returning name',[campus_photo,name])
        return respond(result.rows[0])
      }
      if (path === '/auth/v1/user') return respond(user)
      if (path === '/rest/v1/rpc/ln_my_campuses')
        return respond((await db.query('select * from ln_my_campuses()')).rows)
      if(path==='/rest/v1/ln_practice_events'){
        if(req.method()==='POST'){
          assert.equal(req.headers().prefer.includes('resolution=ignore-duplicates'),true)
          for(const e of req.postDataJSON()){
            await db.query('insert into ln_practice_events(student,id,subject,family,level,seed,result,occurred) values($1,$2,$3,$4,$5,$6,$7,$8) on conflict(student,id) do nothing',[e.student,e.id,e.subject,e.family,e.level,e.seed,e.result,e.occurred])
          }
          return respond([])
        }
        assert.equal(url.searchParams.get('student'),'eq.'+user.id)
        const cursor=url.searchParams.get('id')?.slice(3)||null
        const subject=url.searchParams.get('subject').slice(3)
        return respond((await db.query('select * from ln_practice_events where subject=$1 and ($2::uuid is null or id>$2) order by id limit 250',[subject,cursor])).rows)
      }
      if (path === '/rest/v1/student_progress')
        return respond([{progress:{completed:{'c-1':1700000000000}},updated_at:new Date().toISOString()}])
      if (path === '/rest/v1/rpc/ln_portal_role')
        return respond((await db.query('select ln_portal_role() role')).rows[0].role)
      if (path === '/rest/v1/rpc/ln_directory')
        return respond((await db.query('select * from ln_directory($1)',[req.postDataJSON().search_term])).rows)
      if (path === '/rest/v1/rpc/ln_report')
        return respond((await db.query('select ln_report($1) summary',[req.postDataJSON().portal])).rows[0].summary)
      const table = path.split('/').at(-1)
      if (req.method() === 'GET' && /^ln_[a-z_]+$/.test(table)) {
        const {rows} = await db.query('select * from public.' + table)
        return respond(rows,200,{'content-range': (rows.length ? '0-'+(rows.length-1) : '*')+'/'+rows.length})
      }
      errors.push(req.method()+" "+path)
      return respond({},404)
    })
    try {
      await page.goto(origin)
      await page.getByRole('button',{name:'Account & backup'}).click()
      await page.locator('input[type=email]').fill(user.email)
      const password = page.locator('input[type=password]')
      const login = page.getByRole('button',{name:'Sign in',exact:true})
      if (role === 'owner') {
        await password.fill('wrong-password')
        await login.click()
        await page.getByRole('alert').waitFor()
        assert.equal(await page.locator('.portal-link').count(),0)
      }
      await password.fill('demo-password')
      await login.click()
      await password.waitFor({state:'detached'})
      await page.locator('.welcome').waitFor()
      await page.getByText('Get started',{exact:true}).click()
      if(device){
        await page.locator('aside nav [aria-label="Courses"]').click()
        await page.locator('.course-line').first().click()
        await page.getByText('Supplementary practice',{exact:true}).click()
        const panel=page.locator('.course-guide').last()
        await panel.getByText(/Synced/).waitFor()
        if(role==='deviceB')await panel.getByText(/Practice history .1. · 1 to retry/).waitFor()
        if(role==='deviceC'){
          await panel.getByText(/Practice history .2. · 0 to retry/).waitFor()
          assert.equal((await db.query('select * from ln_practice_events')).rows.length,2)
          console.log('Independent browser profiles recovered a miss and a corrected retry using local PostgreSQL')
        }else{
          await panel.getByRole('textbox').fill(role==='deviceA'?'99':'6')
          await panel.getByRole('button',{name:'Check response'}).click()
          await panel.getByText(/Sync pending/).waitFor()
          await panel.getByText(/Synced/).waitFor()
        }
        assert.deepEqual(errors,[])
        continue
      }
      await capture('introduction')
      await page.locator('.help-link').click()
      await page.locator('.guide-steps').waitFor()
      await capture('help')
      await page.locator('aside nav button').filter({hasText:'Home'}).click()
      if (role === 'student') {
        await page.getByText('1 / 39',{exact:true}).waitFor()
        await page.getByLabel('Academic group').waitFor()
        await capture('dashboard')
        await page.locator('aside nav [aria-label="SUK Study Assistant"]').click()
        await page.getByLabel('Find a topic').fill('diagonal matrix')
        await page.getByRole('button',{name:'Search lessons'}).click()
        await page.getByText('Closest lesson · Matrix algebra').waitFor()
        await capture('tutor')
        await page.getByRole('button',{name:'Matrix algebra',exact:true}).click()
        await page.locator('.lesson-panel').waitFor()
        await page.locator('aside nav button').filter({hasText:'Home'}).click()
        await page.locator('.venrolled .vcards button').first().click()
        await page.getByText('Integration').first().waitFor()
        await page.locator('aside nav button').filter({hasText:'Home'}).click()
        await page.locator('nav button').filter({hasText:'Campus'}).click()
        await page.getByText('Alpha study session').first().waitFor()
        await page.getByRole('button',{name:/Mark all as read/}).click()
        await page.getByText('No unread announcements').waitFor()
        await capture('enrollment')
        const body = await page.locator('main').innerText()
        assert.match(body,/Demo calculus/)
        assert.match(body,/Verification \| pending/)
        assert.doesNotMatch(body,/South only/)
      } else {
        await page.locator('.portal-link').click()
        const panel = page.locator('.management')
        await panel.locator('.metrics').waitFor()
        await capture('overview')
        await panel.getByRole('button',{name:'Students'}).click()
        await capture('students')
        assert.equal(await panel.locator('h3').filter({hasText:'Demo '}).count(),
          {owner:3,admin:2,teacher:1}[role])
        const tabs = await panel.locator('nav').innerText()
        assert.equal(tabs.includes('Users & roles'),role==='owner')
        assert.equal(tabs.includes('Academics'),role!=='teacher')
        if (role === 'owner') {
          await panel.getByRole('button',{name:'Users & roles'}).click()
          await capture('users')
          await page.getByLabel('Search users').fill(email('teacher'))
          await panel.getByRole('button',{name:'Find users'}).click()
          await panel.getByText(/lnv8-teacher@example.com/).getByRole('button').click()
          assert.match(await panel.getByLabel('Account UUID').inputValue(),/^[0-9a-f-]{36}$/)
        }
        for (const tab of ['Materials','Announcements',...(role==='owner' ?
          ['Academics','System & AI','Audit log'] : role==='admin' ? ['Academics'] : [])]) {
          await panel.getByRole('button',{name:tab,exact:true}).click()
          await panel.locator('fieldset').first().waitFor()
          await capture(tab.toLowerCase().replace(/[^a-z]+/g,'-'))
          if(tab==='Materials'){
            const group=panel.locator('select').first()
            await group.selectOption({index:1})
            const studio=panel.locator('.course-guide')
            await studio.locator('summary').click()
            await studio.getByRole('button',{name:'Add draft lesson'}).click()
            await studio.getByRole('button',{name:'Validate draft'}).click()
            await studio.getByText(/Check educationLevel/).waitFor()
            await capture('draft-studio')
            await group.selectOption({index:0})
            assert.equal(await studio.count(),0)
          }
          if(role==='owner'&&tab==='Academics'){
           await panel.locator('input[type=file]').setInputFiles('public/campus.png')
           await panel.locator('img[src^="blob:"]').waitFor()
           await panel.locator('.vpreview').scrollIntoViewIfNeeded()
           await capture('preview')
           await panel.getByText('Cancel preview').click()
           for(const label of ['Save photograph','Replace photograph']){
            await panel.locator('input[type=file]').setInputFiles('public/campus.png')
            await panel.getByText(label,{exact:true}).click()
            await panel.getByText('Photograph saved.').waitFor()
            await panel.locator('img.vpreview[src^="blob:"]').waitFor()
            assert.equal(stored.size,1)
           }
           await panel.getByText('Remove and restore default').click()
           await page.getByRole('dialog').getByText('Continue').click()
           await panel.getByText('Default photograph restored.').waitFor()
           assert.equal(stored.size,0)
          }
        }
      }
      for (const width of [390,768,1440]) {
        await page.setViewportSize({width,height:900})
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),role+' overflow at '+width)
      }
      await page.goto(origin + '/#/' + (role === 'owner' ? 'admin' : 'super-admin'))
      await page.getByRole('heading',{name:'Access denied'}).waitFor()
      await capture('denied')
      await page.goto(origin+'/#/study')
      await page.getByRole('button',{name:'Account & backup'}).click()
      await page.getByLabel('New password').fill('synthetic-replacement')
      await page.getByLabel('Confirm password').fill('synthetic-mismatch')
      await page.getByRole('button',{name:'Update password'}).click()
      await page.getByText(/Passwords do not match/).waitFor()
      assert.equal(updates,0)
      await page.getByLabel('Confirm password').fill('synthetic-replacement')
      await page.getByRole('button',{name:'Update password'}).click()
      await page.getByText('Password updated.',{exact:true}).waitFor()
      assert.equal(updates,1)
      assert.equal(await page.getByLabel('New password').inputValue(),'')
      assert.equal(await page.getByLabel('Confirm password').inputValue(),'')
      await page.getByRole('button',{name:'Revoke all staging sessions'}).click()
      await page.getByRole('dialog').getByText('Continue',{exact:true}).click()
      await page.getByRole('button',{name:'Revoke all staging sessions'}).waitFor({state:'detached'})
      await page.getByRole('button',{name:'Account & backup'}).click()
      await page.locator('input[type=email]').waitFor()
      assert.equal(revoked,true)
      assert.deepEqual(errors,[])
      console.log(role, 'sign-in UI, scoped portal and wrong-route denial passed')
    } catch(e) {
      console.log(role,errors,(await page.locator('body').innerText()).slice(-420))
      throw e
    } finally { await page.close() }
  }
} finally {
  await browser?.close()
  server?.close()
  await db.close()
}
