import test from 'node:test'
import assert from 'node:assert/strict'
import { campusRows } from '../src/campusRows.js'

const check = async ({ data }) => data

test('campus reads beyond a server cap with stable composite ordering', async () => {
  const orders = []
  const table = () => ({
    select() { return this },
    order(field) { orders.push(field); return this },
    range(offset) { return { data: [offset], count: 3 } },
  })
  assert.deepEqual(await campusRows(table, 'members', check), [0, 1, 2])
  assert.deepEqual(orders, Array(3).fill(['cohort', 'student']).flat())
})

test('resource lists omit transcripts and fail visibly on incomplete pagination', async () => {
  const table = () => ({
    select(fields) {
      assert.doesNotMatch(fields, /transcript|\*/)
      return this
    },
    order() { return this },
    range() { return { data: [], count: 2 } },
  })
  await assert.rejects(campusRows(table, 'resources', check), /incomplete/)
})
