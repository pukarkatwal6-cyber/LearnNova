const keys = {
  members: ['cohort', 'student'],
  roles: ['user_id'],
  institutions: ['name'],
  programs: ['institution', 'name'],
  semesters: ['institution', 'program', 'name'],
  settings: ['singleton'],
  announcements: ['published', 'id'],
}

export async function campusRows(table, name, check) {
  const columns = name === 'resources'
    ? 'id,subject,title,owner_id,category,chapter'
    : '*'
  const rows = []
  let total
  do {
    let query = table(name).select(columns, { count: 'exact' })
    for (const key of keys[name] ?? ['id'])
      query = query.order(key, { ascending: key !== 'published' })
    const result = await query.range(rows.length, rows.length + 249)
    const page = await check(result)
    total ??= result.count
    if (!Number.isInteger(total) || total !== result.count ||
        (!page.length && rows.length < total))
      throw Error('Campus list changed or is incomplete. Please retry.')
    rows.push(...page)
  } while (rows.length < total)
  return rows
}
