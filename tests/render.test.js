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
  const math = text => renderToStaticMarkup(createElement(MathText, {text}))
  const mixed = math('\\(x^2\\) and \\[\n\\frac{1}{2}\n\\] and $$y$$')
  assert.equal(mixed.match(/class="katex"/g).length, 3)
  assert.equal(mixed.match(/class="katex-display"/g).length, 2)
  assert.doesNotMatch(math('\x60\x60\x60txt\n$x$\x60\x60\x60 \\(\\frac{\\)'), /katex/)
  const {
    default: Campus,
    Management,
    readCampusRole,
    portalFor,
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
    /Create institution|Platform Super Admin|Grant access|Revoke/,
  )
  assert.match(render(TeacherDashboard), /My teaching groups/)
  assert.doesNotMatch(render(TeacherDashboard), /Grant access/)
  for (const role of [
    undefined,
    null,
    'guest',
    'student',
    'unknown',
    'admin',
    'teacher',
    'super_admin',
  ]) {
    for (const portal of ['admin', 'super-admin']) {
      const valid =
        portal === 'admin'
          ? role === 'admin' || role === 'teacher'
          : role === 'super_admin'
      const view = renderToStaticMarkup(
        createElement(Management, {
          portal,
          props: { data: { ...data, role, report: {} } },
        }),
      )
      assert.equal(portalFor(role) === portal, valid)
      assert.equal(view.includes('Access denied'), !valid)
      assert.equal(
        view.includes('Users &amp; roles'),
        valid && role === 'super_admin',
      )
    }
  }
  await assert.rejects(
    readCampusRole({
      rpc: async () => {
        throw Error('offline')
      },
    }),
    /could not be checked/,
  )
  const html = renderToStaticMarkup(
    createElement(MathText, { text: '<img> $x^2$' }),
  )
  assert.match(html, /class="katex"/)
  assert.match(html, /&lt;img&gt;/)
  const doc = renderToStaticMarkup(
    createElement(Tutor, { session: {}, documentId: 'doc' }),
  )
  assert.match(doc, /Offline study library/)
  assert.doesNotMatch(doc, /api\/suk|Gemini|Ask SUK AI/)
  for (const Page of [Campus])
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
  const {error}=await r.json()
  assert.match(error,/offline study library/)
  assert.doesNotMatch(error,/GEMINI_API_KEY|SUK_MODEL/)
})
