import { readFileSync } from 'node:fs'
import { parseEnv } from 'node:util'

export function config(input, existing) {
  const { STAGING_PROJECT_REF: ref, STAGING_PUBLISHABLE_KEY: key } = input
  if (!/^[a-z0-9]{20}$/.test(ref || '') || !/^sb_publishable_[\w-]+$/.test(key || ''))
    throw Error('Set a staging project reference and publishable key in .env.staging.local')
  const production = existing.VITE_SUPABASE_URL?.trim()
  if (!/^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/i.test(production || ''))
    throw Error('Cannot identify the existing project for exclusion')
  const url = 'https://' + ref + '.supabase.co'
  if (new URL(production).origin === url || existing.VITE_SUPABASE_PUBLISHABLE_KEY?.trim() === key)
    throw Error('Refusing the existing project or its key')
  return { url, key }
}

export function load() {
  const read = file => parseEnv(readFileSync(file, 'utf8'))
  const input = read('.env.staging.local')
  const settings = config(input, read('.env.local'))
  return { ...settings, aiKey: input.STAGING_GEMINI_API_KEY || '', model: input.STAGING_SUK_MODEL || '' }
}
