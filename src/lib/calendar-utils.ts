import { fromZonedTime, toZonedTime } from 'date-fns-tz'

const LONDON_TZ = 'Europe/London'

export interface CalendarMonth {
  key: string
  year: number
  monthIndex: number
  label: string
  startIso: string
  endIsoExclusive: string
}

export function getCalendarMonth(monthParam?: string): CalendarMonth {
  const nowLondon = toZonedTime(new Date(), LONDON_TZ)
  let year = nowLondon.getFullYear()
  let monthIndex = nowLondon.getMonth()

  if (monthParam && /^\d{4}-\d{2}$/.test(monthParam)) {
    const [y, m] = monthParam.split('-').map(Number)
    if (typeof y === 'number' && typeof m === 'number' && y >= 2024 && m >= 1 && m <= 12) {
      year = y
      monthIndex = m - 1
    }
  }

  const startLocal = `${year}-${String(monthIndex + 1).padStart(2, '0')}-01 00:00:00`
  const nextYear = monthIndex === 11 ? year + 1 : year
  const nextMonthIndex = (monthIndex + 1) % 12
  const nextStartLocal = `${nextYear}-${String(nextMonthIndex + 1).padStart(2, '0')}-01 00:00:00`
  const start = fromZonedTime(startLocal, LONDON_TZ)
  const endExclusive = fromZonedTime(nextStartLocal, LONDON_TZ)

  return {
    key: `${year}-${String(monthIndex + 1).padStart(2, '0')}`,
    year,
    monthIndex,
    label: new Intl.DateTimeFormat('en-GB', {
      month: 'long',
      year: 'numeric',
      timeZone: LONDON_TZ,
    }).format(start),
    startIso: start.toISOString(),
    endIsoExclusive: endExclusive.toISOString(),
  }
}

export function shiftCalendarMonth(month: CalendarMonth, delta: number): string {
  const totalMonths = month.year * 12 + month.monthIndex + delta
  const year = Math.floor(totalMonths / 12)
  const monthIndex = totalMonths % 12
  return `${year}-${String(monthIndex + 1).padStart(2, '0')}`
}
