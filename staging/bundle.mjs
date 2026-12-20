import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { pathToFileURL } from 'node:url'

export const accounts = ['owner', 'admin', 'teacher', 'student']
export const email = role => 'lnv8-' + role + '@example.com'
export const migrations = ['schema', 'v8', 'v8-admin', 'v8-portals', 'v8-controls', 'v9', 'first-platform-admin']

// Compose the canonical files into one transaction. No network or credentials.
export async function bundle() {
  const parts = [await readFile('staging/guard.sql', 'utf8')]
  for (const name of migrations) {
    const sql = await readFile('database/' + name + '.sql', 'utf8')
    const match = sql.match(/^(?:--[^\n]*\n|\s)*begin;([\s\S]*?)commit;\s*$/i)
    if (!match || /^\s*(?:commit|rollback|begin);/im.test(match[1]))
      throw Error('Review transaction boundaries in ' + name)
    let body = match[1]
    if (name === 'first-platform-admin') {
      body = body.replace("'REPLACE_ACCOUNT_UUID'::uuid",
        "(select id from auth.users where email='lnv8-owner@example.com')")
        .replace('REPLACE_VERIFIED_EMAIL', email('owner'))
      if (body.includes('REPLACE_')) throw Error('Review admin bootstrap')
    }
    parts.push('-- database/' + name + '.sql\n' + body)
  }
  parts.push(await readFile('staging/seed.sql', 'utf8'))
  parts.push(await readFile('staging/check-access.sql', 'utf8'))
  return ['-- ONLY for a new synthetic staging project', 'begin;', ...parts, 'commit;', ''].join('\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await mkdir('.v8-check', { recursive: true })
  await writeFile('.v8-check/staging-setup.sql', await bundle())
  console.log('Prepared .v8-check/staging-setup.sql locally. No database contacted.')
  console.log(accounts.map(email).join('\n'))
}
