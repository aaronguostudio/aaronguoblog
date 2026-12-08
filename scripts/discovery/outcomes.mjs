// Opt-in, read-only observation of the public site's previous two complete periods.
import { readFile } from 'node:fs/promises'
import { parseEnv } from 'node:util'

const tz = 'America/Edmonton'
const hostnames = ['www.aaronguo.com', 'aaronguo.com']
const hostFilter = { parameter: 'hostname', type: 'equals', value: hostnames }
const env = process.argv[2] ? parseEnv(await readFile(process.argv[2], 'utf8')) : {}
const key = process.env.RYBBIT_API_KEY || env.RYBBIT_API_KEY
const site = process.env.RYBBIT_SITE_ID || env.RYBBIT_SITE_ID
const calendarDay = new Intl.DateTimeFormat('en-CA', {
  timeZone: tz,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
}).format(new Date())

function offset(day, n) {
  const date = new Date(day + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + n)
  return date.toISOString().slice(0, 10)
}

async function get(endpoint, params = {}) {
  const url = new URL('https://app.rybbit.io/api/sites/' + encodeURIComponent(site) + endpoint)
  for (const [name, val] of Object.entries(params)) url.searchParams.set(name, String(val))
  const res = await fetch(url, {
    headers: { Authorization: 'Bearer ' + key, Accept: 'application/json' },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  })
  if (!res.ok) throw new Error('Rybbit ' + endpoint + ' returned HTTP ' + res.status)
  return res.json()
}

function rows(body) {
  const values = body.data?.data ?? body.data
  if (!Array.isArray(values)) throw new Error('Unexpected response from the analytics provider.')
  return values
}
function count(value) {
  if (
    value === null ||
    value === undefined ||
    value === '' ||
    !Number.isSafeInteger(Number(value)) ||
    Number(value) < 0
  )
    throw new Error('Analytics returned an invalid count.')
  return Number(value)
}
function publicPath(raw) {
  try {
    const u = new URL(raw, 'https://www.aaronguo.com')
    return hostnames.includes(u.hostname) && u.protocol === 'https:' ? u.pathname : null
  } catch {
    return null
  }
}
async function readPart(read) {
  try {
    return { state: 'observed', ...(await read()) }
  } catch (err) {
    return { state: 'unavailable', reason: err.message }
  }
}
async function period(end) {
  const start = offset(end, -27)
  const dates = { start_date: start, end_date: end, time_zone: tz }
  const filters = JSON.stringify([hostFilter])
  const referrals = await readPart(async () => {
    const data = rows(
      await get('/metric', { ...dates, filters, parameter: 'channel', page_size: 100 }),
    )
    if (data.length >= 100) throw new Error('Channel results were truncated.')
    const channels = new Map(data.map((r) => [r.value, count(r.count)]))
    return {
      organicSearchSessions: channels.get('Organic Search') ?? 0,
      aiReferralSessions: channels.get('AI') ?? 0,
    }
  })
  const traffic = await readPart(async () => {
    const daily = rows(await get('/overview/time-series', { ...dates, filters, bucket: 'day' }))
    const unique = new Set(daily.map((r) => String(r.time).slice(0, 10)))
    if (
      daily.length !== 28 ||
      Array.from({ length: 28 }, (_, i) => offset(start, i)).some((d) => !unique.has(d))
    )
      throw new Error('The provider did not return all 28 calendar days.')
    const views = daily.map((r) => count(r.pageviews))
    return {
      days: views.length,
      pageviews: views.reduce((a, b) => a + b, 0),
      dailyRange: [Math.min(...views), Math.max(...views)],
    }
  })
  const entries = {}
  for (const channel of ['Organic Search', 'AI']) {
    entries[channel] = await readPart(async () => {
      const filters = JSON.stringify([
        hostFilter,
        { parameter: 'channel', type: 'equals', value: [channel] },
      ])
      const data = rows(
        await get('/metric', { ...dates, filters, parameter: 'entry_page', page_size: 10 }),
      )
      return {
        pages: data
          .map((r) => ({ path: publicPath(r.value), sessions: count(r.count) }))
          .filter((r) => r.path),
      }
    })
  }
  return { start, end, referrals, traffic, entries }
}

const report = {
  version: 1,
  observedAt: new Date().toISOString(),
  hostnames,
  timeZone: tz,
  windows: [],
  searchConsole: { state: 'unavailable' },
  bingCitations: { state: 'unmeasured' },
}
if (key && site) {
  for (const end of [offset(calendarDay, -29), offset(calendarDay, -1)])
    report.windows.push(await period(end))
  report.searchConsole = await readPart(async () => {
    const connection = await get('/gsc/status')
    if (typeof connection.connected !== 'boolean')
      throw new Error('Search Console connection status was unavailable.')
    if (!connection.connected) return { state: 'not-connected' }
    const end = offset(calendarDay, -4)
    const start = offset(end, -27)
    const filters = [
      {
        dimension: 'page',
        operator: 'includingRegex',
        expression: '^https://(www\\.)?aaronguo\\.com/',
      },
    ]
    const pages = rows(
      await get('/gsc/data', {
        start_date: start,
        end_date: end,
        dimensions: 'page,query',
        filters: JSON.stringify(filters),
        data_state: 'final',
        row_limit: 100,
      }),
    )
    return {
      start,
      end,
      timeZone: 'America/Los_Angeles',
      scope: 'Up to 100 page/query rows returned by Search Console',
      rows: pages
        .map((r) => ({
          path: publicPath(r.page),
          query: r.query,
          clicks: count(r.clicks),
          impressions: count(r.impressions),
        }))
        .filter((r) => r.path && typeof r.query === 'string'),
    }
  })
} else {
  report.searchConsole = {
    state: 'unavailable',
    reason: 'RYBBIT_API_KEY and RYBBIT_SITE_ID are required.',
  }
}
process.stdout.write(JSON.stringify(report) + '\n')
