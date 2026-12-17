import { createClient } from '@supabase/supabase-js'

async function loadReport(token, portal) {
  const url = process.env.VITE_SUPABASE_URL
  const key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY
  if (!url || !key) throw Error('Server configuration unavailable')
  const db = createClient(url, key, {
    global: { headers: { Authorization: 'Bearer ' + token } },
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  })
  const {
    data: { user },
    error,
  } = await db.auth.getUser(token)
  if (error || !user || user.is_anonymous) return null
  const report = await db.rpc('ln_report', { portal })
  if (report.error) throw report.error
  return report.data
}

export function reportHandler(load = loadReport) {
  return async (req, res) => {
    res.set('Cache-Control', 'private, no-store')
    const token = req.get('authorization')?.match(/^Bearer ([^\s]+)$/i)?.[1]
    if (!token) return res.sendStatus(401)
    const { portal } = req.params
    if (!['admin', 'super-admin'].includes(portal)) return res.sendStatus(404)
    try {
      const result = await load(token, portal)
      if (!result) return res.sendStatus(401)
      const allowed =
        portal === 'admin' ? ['teacher', 'admin'] : ['super_admin']
      if (!allowed.includes(result.role)) return res.sendStatus(403)
      const fields = [
        'Groups',
        'Students',
        'Verified',
        'Pending',
        'Suspended',
        'Rejected',
        'Subjects',
        'Materials',
      ]
      if (!fields.every((k) => Number.isSafeInteger(result[k])))
        return res.sendStatus(503)
      res
        .attachment('learnnova-report.csv')
        .type('text/csv')
        .send(
          ['Metric,Count', ...fields.map((k) => k + ',' + result[k])].join(
            '\r\n',
          ),
        )
    } catch (e) {
      res.sendStatus(e.code === '42501' ? 403 : 503)
    }
  }
}
