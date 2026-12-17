import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { fixture } from '../staging/fixture.mjs'
import { accounts, email } from '../staging/bundle.mjs'
import { start } from '../staging/app.mjs'

const fake = 'https://learnnovafixturetest.supabase.co'
const { db, as } = await fixture()
let server, browser
try {
  server = await start({url: fake, key: 'sb_publishable_fixture'}, 0)
  const origin = 'http://127.0.0.1:' + server.address().port
  browser = await chromium.launch({channel: process.env.BROWSER_CHANNEL || 'chrome'})
  for (const role of accounts) {
    const user = await as(email(role))
    const page = await browser.newPage({serviceWorkers:'block'})
    page.setDefaultTimeout(7000)
    const errors = []
    page.on('pageerror', e => errors.push(e.message))
    const token = crypto.randomUUID()
    await page.route('**/*', async route => {
      const req = route.request()
      const url = new URL(req.url())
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
      if (path === '/auth/v1/user') return respond(user)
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
      errors.push(path)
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
      if (role === 'student') {
        await page.locator('nav button').filter({hasText:'BIT campus'}).click()
        await page.getByText('Alpha study session').first().waitFor()
        await page.getByRole('button',{name:/Mark all as read/}).click()
        await page.getByText('No unread announcements').waitFor()
        const body = await page.locator('main').innerText()
        assert.match(body,/Demo calculus/)
        assert.match(body,/Verification \| pending/)
        assert.doesNotMatch(body,/South only/)
      } else {
        await page.locator('.portal-link').click()
        const panel = page.locator('.management')
        await panel.getByRole('button',{name:'Students'}).click()
        assert.equal(await panel.locator('h3').filter({hasText:'Demo '}).count(),
          {owner:3,admin:2,teacher:1}[role])
        const tabs = await panel.locator('nav').innerText()
        assert.equal(tabs.includes('Users & roles'),role==='owner')
        assert.equal(tabs.includes('Academics'),role!=='teacher')
        if (role === 'owner') {
          await panel.getByRole('button',{name:'Users & roles'}).click()
          await page.getByLabel('Search users').fill(email('teacher'))
          await panel.getByRole('button',{name:'Find users'}).click()
          await panel.getByText(/lnv8-teacher@example.com/).getByRole('button').click()
          assert.match(await panel.getByLabel('Account UUID').inputValue(),/^[0-9a-f-]{36}$/)
        }
        for (const tab of ['Materials','Announcements',...(role==='owner' ?
          ['Academics','System & AI','Audit log'] : role==='admin' ? ['Academics'] : [])]) {
          await panel.getByRole('button',{name:tab,exact:true}).click()
          await panel.locator('fieldset').first().waitFor()
        }
      }
      for (const width of [390,768,1440]) {
        await page.setViewportSize({width,height:900})
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),role+' overflow at '+width)
      }
      await page.goto(origin + '/#/' + (role === 'owner' ? 'admin' : 'super-admin'))
      await page.getByRole('heading',{name:'Access denied'}).waitFor()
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
