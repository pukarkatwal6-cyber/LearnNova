import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import express from 'express'
import { suk } from '../backend/suk.js'

test('math, escaped text and guest navigation targets', async (t) => {
  const vite = await createServer({
    configFile: false,
    envFile: false,
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  })
  t.after(() => vite.close())
  const { MathText, default: Tutor } =
    await vite.ssrLoadModule('/src/Tutor.jsx')
  const {
    default: Campus,
    PlatformDashboard,
    InstitutionDashboard,
    TeacherDashboard,
  } = await vite.ssrLoadModule('/src/Campus.jsx')
  const data = {
    roles: [],
    institutions: [{ name: 'Campus' }],
    programs: [],
    settings: [],
    usage: [],
    audit: [],
    groups: [],
    subjects: [],
    members: [],
    resources: [],
  }
  const render = (Page) =>
    renderToStaticMarkup(createElement(Page, { data, save: () => () => {} }))
  assert.match(render(PlatformDashboard), /Create institution/)
  assert.match(render(PlatformDashboard), /Administrative audit/)
  assert.match(render(InstitutionDashboard), /Create program/)
  assert.doesNotMatch(
    render(InstitutionDashboard),
    /Create institution|Platform Super Admin/,
  )
  assert.match(render(TeacherDashboard), /My teaching groups/)
  assert.doesNotMatch(render(TeacherDashboard), /Grant access/)
  const html = renderToStaticMarkup(
    createElement(MathText, { text: '<img> $x^2$' }),
  )
  assert.match(html, /class="katex"/)
  assert.match(html, /&lt;img&gt;/)
  const doc = renderToStaticMarkup(
    createElement(Tutor, { session: {}, documentId: 'doc' }),
  )
  assert.match(doc, /matching excerpts/)
  assert.doesNotMatch(doc, /name="subject"/)
  for (const Page of [Tutor, Campus])
    assert.match(renderToStaticMarkup(createElement(Page, {})), /Sign in/)
})
test('HTTP endpoint fails closed without a provider key', async (t) => {
  delete process.env.GEMINI_API_KEY
  const app = express()
  app.post('/api/suk', suk)
  const server = app.listen(0, '127.0.0.1')
  t.after(() => server.close())
  await new Promise((resolve) => server.once('listening', resolve))
  const r = await fetch(
    'http://127.0.0.1:' + server.address().port + '/api/suk',
    { method: 'POST' },
  )
  assert.equal(r.status, 503)
})
