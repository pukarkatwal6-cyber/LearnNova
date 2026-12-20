import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, open: false },
})
let browser
try {
  await server.listen()
  const origin = server.resolvedUrls.local[0]
  browser = await chromium.launch({
    channel: process.env.BROWSER_CHANNEL || 'chrome',
    headless: true,
  })
  console.log('Browser', browser.version())
  const page = await browser.newPage({ viewport: { width: 1440, height: 950 } })
  page.setDefaultTimeout(10000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().split('\n')[0].slice(0, 120))
  })
  await page.route('**/*', (route) =>
    route.request().url().startsWith(origin) ? route.continue() : route.abort(),
  )
  await page.goto(origin, { waitUntil: 'networkidle' })
  console.log('Console and exceptions:', errors)
  console.log(
    'Visible characters:',
    (await page.locator('body').innerText()).length,
  )
  assert.deepEqual(errors, [])
  const iconURL = await page
    .locator('link[rel=icon]')
    .evaluate((link) => link.href)
  assert.equal(iconURL, new URL('favicon.ico', origin).href)
  // Playwright intercepts /favicon.ico specially when page routing is enabled.
  const response = await page.request.get(iconURL)
  assert.equal(response.status(), 200)
  const icon = await page.evaluate(
    async (url) => {
      const img = new Image()
      img.src = url
      await img.decode()
      return [img.naturalWidth, img.naturalHeight]
    },
    'data:image/x-icon;base64,' + (await response.body()).toString('base64'),
  )
  assert.deepEqual(icon, [32, 32])
  console.log('Favicon HTTP 200, decoded 32x32')
  const assertStudy = async (view) => {
    assert.equal(await view.locator('aside').getByText(/admin/i).count(), 0)
    assert.ok(
      await view.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    )
  }
  await assertStudy(page)
  await page.evaluate(() => localStorage.setItem('role', 'super_admin'))
  for (const route of ['admin', 'super-admin']) {
    await page.goto(origin + '#/' + route)
    await page.getByRole('heading', { name: 'Access denied' }).waitFor()
    assert.equal(await page.locator('.management').count(), 0)
    await page.getByText('Return to study portal').click()
    await page.locator('main h1').first().waitFor()
    await assertStudy(page)
  }
  console.log('Guest direct routes blocked despite forged local role')
  const nav = (name) =>
    page.locator('aside nav').getByRole('button',{name,exact:true}).click()
  await page.locator('main h1').first().waitFor()
  const watched = Object.keys(server.watcher.getWatched())
  assert.ok(watched.some((path) => path.endsWith('src')))
  assert.ok(!watched.some((path) => path.includes('.v8-check')))
  console.log('Vite watcher excludes .v8-check')
  if (process.env.LEARNNOVA_SCREENSHOT)
    await page.screenshot({ path: '.v8-check/home.png' })
  await page.locator('.vhome .course-line').first().waitFor()
  assert.equal(await page.locator('.vhome .course-line').count(),5)
  await page.getByTitle('Pause animations').click()
  await page.reload()
  await page.getByTitle('Enable animations').click()
  await nav('Study desk')
  for (const name of [
    'Courses',
    'Interactive labs',
    'Written practice',
    'Exam practice',
    'Math formulas',
    'Revision',
    'Study planner',
    'SUK Study Assistant',
    'Campus',
    'Study desk',
  ]) {
    await nav(name)
    const main = page.locator('main')
    if (name === 'Campus') {
      await main.getByRole('button', { name: 'Sign in', exact: true }).click()
      await main.locator('input[type=email]').waitFor()
    }
    assert.ok((await main.innerText()).trim().length > 30)
    console.log('Rendered', name)
  }
  assert.deepEqual(errors, [])
  // Exercise the missing-function response without a Supabase connection.
  const message = await page.evaluate(async () => {
    const { readCampusRole } = await import('/src/Campus.jsx')
    try {
      await readCampusRole({
        rpc: async () => ({ error: { code: 'PGRST202' } }),
      })
    } catch (error) {
      return error.message
    }
  })
  assert.match(message, /awaiting the database upgrade/)
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  mobile.setDefaultTimeout(10000)
  mobile.on('pageerror', (e) => errors.push(e.message))
  mobile.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 120))
  })
  await mobile.route('**/*', (route) =>
    route.request().url().startsWith(origin) ? route.continue() : route.abort(),
  )
  await mobile.goto(origin, { waitUntil: 'networkidle' })
  await mobile.locator('main h1').first().waitFor()
  if (process.env.LEARNNOVA_SCREENSHOT)
    await mobile.screenshot({ path: '.v8-check/mobile.png' })
  await assertStudy(mobile)
  await mobile.getByRole('button', { name: 'Open menu' }).tap()
  await mobile.locator('nav button').filter({ hasText: 'Campus' }).tap()
  await mobile
    .locator('main')
    .getByRole('button', { name: 'Sign in', exact: true })
    .tap()
  await mobile.locator('main input[type=email]').waitFor()
  await mobile.reload({ waitUntil: 'networkidle' })
  await mobile.locator('main h1').first().waitFor()
  assert.deepEqual(errors, [])
  console.log('Missing schema handled and mobile reload passed')
  // Static UI fixtures exercise layout without creating Auth sessions.
  const { Management, portalFor } =
    await server.ssrLoadModule('/src/Campus.jsx')
  const { createElement } = await import('react')
  const { renderToStaticMarkup } = await import('react-dom/server')
  assert.equal(portalFor('student'), '')
  for (const role of ['teacher', 'admin', 'super_admin']) {
    const data = {
      role,
      report: { Groups: 0, Students: 0 },
      groups: [],
      members: [],
      subjects: [],
      resources: [],
      settings: [],
      institutions: [],
    }
    const html = renderToStaticMarkup(
      createElement(Management, { portal: portalFor(role), props: { data } }),
    )
    for (const view of [page, mobile]) {
      await view.evaluate((markup) => {
        const box = document.createElement('main')
        box.className = 'ln portal'
        box.innerHTML = markup
        document.body.replaceChildren(box)
      }, html)
      assert.equal(
        await view.getByText('Users & roles').count(),
        role === 'super_admin' ? 1 : 0,
      )
      assert.equal(
        await view.getByText('Audit log').count(),
        role === 'super_admin' ? 1 : 0,
      )
      for (const theme of ['light', 'dark']) {
        assert.ok(
          await view.evaluate((t) => {
            document.documentElement.dataset.theme = t
            return document.documentElement.scrollWidth <= innerWidth
          }, theme),
        )
      }
    }
  }
  console.log('Responsive management layout fixtures passed in both themes')
} finally {
  await browser?.close()
  await server.close()
}
