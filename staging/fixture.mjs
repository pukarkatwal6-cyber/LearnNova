import { PGlite } from '@electric-sql/pglite'
import { readFile } from 'node:fs/promises'
import { bundle } from './bundle.mjs'

export async function fixture() {
  const db = new PGlite()
  await db.exec(await readFile('staging/mock.sql', 'utf8'))
  await db.exec(await bundle())
  const users = (await db.query('select id,email from auth.users')).rows
  const as = async email => {
    const user = users.find(row => row.email === email)
    if (!user) throw Error('Unknown test account')
    await db.exec("set role authenticated; set test.uid='" + user.id + "'")
    return user
  }
  return { db, users, as }
}
