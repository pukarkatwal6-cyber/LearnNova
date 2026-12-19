import express from 'express'
import { reportHandler } from './reports.js'
import { pathToFileURL } from 'node:url'

// Same-origin staging and production. No local backup routes or project files.
export function web(directory) {
  const app = express()
  app.disable('x-powered-by')
  app.use((req,res,next) => {
    res.set('X-Content-Type-Options','nosniff')
    res.set('Referrer-Policy','no-referrer')
    res.set('Content-Security-Policy',"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; script-src 'self'")
    next()
  })
  app.use('/api', (_req,res,next) => { res.set('Cache-Control','no-store'); next() })
  app.get('/api/health', (_req,res) => res.json({status:'ok'}))
  app.post('/api/suk', express.json({limit:'32kb'}), (_req,res)=>res.status(410).json({error:'Use the offline study library.'}))
  app.get('/api/management/:portal/report.csv',reportHandler())
  app.use('/api', (_req,res) => res.sendStatus(404))
  app.use(express.static(directory, {dotfiles:'deny'}))
  app.use((err,_req,res,_next) => {
    const status = [400,403,404,413,415].includes(err.status) ? err.status : 500
    res.status(status).json({error:'Request could not be processed.'})
  })
  return app
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { VITE_SUPABASE_URL:url, VITE_SUPABASE_PUBLISHABLE_KEY:key, PORT='4000' } = process.env
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(url || '') || !key?.startsWith('sb_publishable_'))
    throw Error('Set the same public Supabase configuration as the build')
  const port = Number(PORT)
  if (!Number.isInteger(port) || port<1 || port>65535) throw Error('Invalid PORT')
  web('dist').listen(port, process.env.HOST || '127.0.0.1', () => console.log('LearnNova web service started'))
}
