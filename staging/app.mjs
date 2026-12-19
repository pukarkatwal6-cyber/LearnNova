import { rollupOptions } from '../vite.config.js'
import { build } from 'vite'
import react from '@vitejs/plugin-react'
import { web } from '../backend/web.js'
import { mkdir, mkdtemp } from 'node:fs/promises'
import { resolve } from 'node:path'
import { load } from './config.mjs'
import { pathToFileURL } from 'node:url'

export async function start({ url, key, aiKey = '', model = '', offlineStudy = false }, port) {
  // Isolate the backend process and inline only the two public browser values.
  Object.assign(process.env, {
    VITE_SUPABASE_URL: url, VITE_SUPABASE_PUBLISHABLE_KEY: key,
    GEMINI_API_KEY: aiKey, SUK_MODEL: model,
  })
  await mkdir('.v8-check', {recursive:true})
  const directory = await mkdtemp(resolve('.v8-check', 'stage-'))
  await build({
    configFile: false, envFile: false, envPrefix: 'LN_NO_IMPORT_',
    plugins: [react()], base: './', logLevel: 'error',
    define: {
      'import.meta.env.LN_OFFLINE_STUDY': JSON.stringify(offlineStudy?'true':'false'),
      'import.meta.env.LN_STAGING_ROTATION': JSON.stringify('enabled'),
      'import.meta.env.VITE_V10_CURRICULUM': JSON.stringify(process.env.LN_STAGE_CURRICULUM==='true'?'true':'false'),
      'import.meta.env.VITE_V10_PRACTICE': JSON.stringify(process.env.LN_STAGE_PRACTICE==='true'?'true':'false'),
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(url),
      'import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY': JSON.stringify(key),
    },
    build: {rollupOptions, outDir: directory, emptyOutDir: false},
  })
  const app = web(directory)
  return new Promise((resolve, reject) => {
    const server = app.listen(port, '127.0.0.1', () => resolve(server))
    server.once('error', reject)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const settings = {...load(),offlineStudy:true,aiKey:'',model:''}
  await start(settings, 4178)
  console.log('Staging only at http://127.0.0.1:4178/ | Offline study library')
}
