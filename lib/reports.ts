export type ReportType = 'weekly' | 'monthly'

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]

function startOfWeek(d: Date) {
  const date = new Date(d.getFullYear(), d.getMonth(), d.getDate())
  const day = date.getDay() // 0 = Sun ... 6 = Sat
  const diff = (day - 6 + 7) % 7 // back up to Saturday
  date.setDate(date.getDate() - diff)
  return date
}

function startOfMonth(d: Date) {
  return new Date(d.getFullYear(), d.getMonth(), 1)
}

function addDays(d: Date, n: number) {
  const r = new Date(d)
  r.setDate(r.getDate() + n)
  return r
}

function addMonths(d: Date, n: number) {
  const r = new Date(d)
  r.setMonth(r.getMonth() + n)
  return r
}

function formatDate(d: Date) {
  return `${MONTH_NAMES[d.getMonth()].slice(0, 3)} ${d.getDate()}`
}

export type ReportBucket = { key: string; label: string; from: Date; to: Date }

/** Continuous list of week/month buckets spanning from `earliest` to now (inclusive), oldest first. */
export function buildBuckets(earliest: Date, type: ReportType): ReportBucket[] {
  const now = new Date()
  const buckets: ReportBucket[] = []

  if (type === 'monthly') {
    let cursor = startOfMonth(earliest)
    const end = startOfMonth(now)
    while (cursor <= end) {
      const year = cursor.getFullYear()
      buckets.push({
        key: `${year}-${cursor.getMonth()}`,
        label: `${MONTH_NAMES[cursor.getMonth()]} ${year}`,
        from: cursor,
        to: addDays(addMonths(cursor, 1), -1),
      })
      cursor = addMonths(cursor, 1)
    }
    return buckets
  }

  let cursor = startOfWeek(earliest)
  const end = startOfWeek(now)
  while (cursor <= end) {
    const to = addDays(cursor, 6)
    const sameMonth = cursor.getMonth() === to.getMonth()
    buckets.push({
      key: cursor.toISOString().slice(0, 10),
      label: sameMonth
        ? `${MONTH_NAMES[cursor.getMonth()].slice(0, 3)} ${cursor.getDate()}–${to.getDate()}`
        : `${formatDate(cursor)} – ${formatDate(to)}`,
      from: cursor,
      to,
    })
    cursor = addDays(cursor, 7)
  }
  return buckets
}

export function bucketKeyFor(dateStr: string, type: ReportType): string {
  const d = new Date(dateStr)
  if (type === 'monthly') return `${d.getFullYear()}-${d.getMonth()}`
  return startOfWeek(d).toISOString().slice(0, 10)
}
