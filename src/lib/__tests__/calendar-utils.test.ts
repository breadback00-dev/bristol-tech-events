import { describe, expect, it } from 'vitest'
import { getCalendarMonth, shiftCalendarMonth } from '../calendar-utils'

describe('getCalendarMonth', () => {
  it('uses a valid YYYY-MM month param', () => {
    const month = getCalendarMonth('2026-05')
    expect(month.key).toBe('2026-05')
    expect(month.monthIndex).toBe(4)
    expect(month.year).toBe(2026)
  })

  it('falls back for invalid month params', () => {
    const month = getCalendarMonth('not-a-month')
    expect(month.key).toMatch(/^\d{4}-\d{2}$/)
  })
})

describe('shiftCalendarMonth', () => {
  it('shifts backwards across year boundaries', () => {
    const month = getCalendarMonth('2026-01')
    expect(shiftCalendarMonth(month, -1)).toBe('2025-12')
  })

  it('shifts forward across year boundaries', () => {
    const month = getCalendarMonth('2026-12')
    expect(shiftCalendarMonth(month, 1)).toBe('2027-01')
  })
})
