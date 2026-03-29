import { describe, it, expect } from 'vitest'
import { detectChanges, formatChangeReason } from '../change-detector'

const BASE_SNAPSHOT = {
  title: 'Bristol Tech Meetup',
  start_at: '2026-04-15T18:30:00+01:00',
  end_at: '2026-04-15T21:00:00+01:00',
  venue_name: 'Engine Shed',
  venue_postcode: 'BS1 6QH',
  description: 'Monthly tech meetup.',
  is_online: false,
}

describe('detectChanges', () => {
  describe('no changes', () => {
    it('returns hasChange=false when snapshots are identical', () => {
      const result = detectChanges(BASE_SNAPSHOT, { ...BASE_SNAPSHOT })
      expect(result.hasChange).toBe(false)
      expect(result.changes).toHaveLength(0)
    })

    it('ignores non-significant field changes (description, is_online)', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        description: 'Updated description text.',
        is_online: true,
      })
      expect(result.hasChange).toBe(false)
      expect(result.changes).toHaveLength(0)
    })

    it('treats equivalent ISO timestamps as unchanged', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        start_at: '2026-04-15T17:30:00Z', // same moment, UTC offset different from +01:00
      })
      expect(result.hasChange).toBe(false)
    })

    it('treats both-null values as unchanged', () => {
      const result = detectChanges(
        { ...BASE_SNAPSHOT, end_at: null },
        { ...BASE_SNAPSHOT, end_at: null }
      )
      expect(result.hasChange).toBe(false)
    })
  })

  describe('date changes', () => {
    it('detects start_at change', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        start_at: '2026-04-22T18:30:00+01:00', // different date
      })
      expect(result.hasChange).toBe(true)
      expect(result.changes).toHaveLength(1)
      expect(result.changes[0]?.field).toBe('start_at')
    })

    it('detects end_at change', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        end_at: '2026-04-15T22:00:00+01:00', // one hour later
      })
      expect(result.hasChange).toBe(true)
      expect(result.changes[0]?.field).toBe('end_at')
    })

    it('detects when start_at goes from null to a date', () => {
      const result = detectChanges(
        { ...BASE_SNAPSHOT, start_at: null },
        { ...BASE_SNAPSHOT, start_at: '2026-04-15T18:30:00+01:00' }
      )
      expect(result.hasChange).toBe(true)
    })

    it('detects when start_at goes from a date to null', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        start_at: null,
      })
      expect(result.hasChange).toBe(true)
    })

    it('records old and new values for date change', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        start_at: '2026-04-22T18:30:00+01:00',
      })
      expect(result.changes[0]?.oldValue).toBe('2026-04-15T18:30:00+01:00')
      expect(result.changes[0]?.newValue).toBe('2026-04-22T18:30:00+01:00')
    })
  })

  describe('venue changes', () => {
    it('detects venue_name change', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        venue_name: 'Watershed',
      })
      expect(result.hasChange).toBe(true)
      expect(result.changes[0]?.field).toBe('venue_name')
    })

    it('detects venue_postcode change', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        venue_postcode: 'BS1 5TX',
      })
      expect(result.hasChange).toBe(true)
      expect(result.changes[0]?.field).toBe('venue_postcode')
    })

    it('treats venue changes as hasChange=true', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        venue_name: null, // event moved online or cancelled
        venue_postcode: null,
      })
      expect(result.hasChange).toBe(true)
      expect(result.changes).toHaveLength(2)
    })
  })

  describe('title change', () => {
    it('detects title change', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        title: 'Bristol Tech Meetup — Special Edition',
      })
      expect(result.hasChange).toBe(true)
      expect(result.changes[0]?.field).toBe('title')
    })
  })

  describe('multiple changes', () => {
    it('captures all changed fields', () => {
      const result = detectChanges(BASE_SNAPSHOT, {
        ...BASE_SNAPSHOT,
        start_at: '2026-04-22T18:30:00+01:00',
        venue_name: 'Watershed',
        venue_postcode: 'BS1 5TX',
      })
      expect(result.changes).toHaveLength(3)
      const fields = result.changes.map((c) => c.field)
      expect(fields).toContain('start_at')
      expect(fields).toContain('venue_name')
      expect(fields).toContain('venue_postcode')
    })
  })

  describe('missing fields in snapshot', () => {
    it('treats missing field as null value', () => {
      const oldSnap = { title: 'Event', start_at: '2026-04-15T18:00:00Z' }
      const newSnap = { title: 'Event', start_at: '2026-04-15T18:00:00Z', venue_name: 'Engine Shed' }
      const result = detectChanges(oldSnap, newSnap)
      expect(result.hasChange).toBe(true)
      expect(result.changes[0]?.field).toBe('venue_name')
      expect(result.changes[0]?.oldValue).toBeNull()
      expect(result.changes[0]?.newValue).toBe('Engine Shed')
    })
  })
})

describe('formatChangeReason', () => {
  it('formats a single change', () => {
    const changes = [{ field: 'start_at' as const, oldValue: '2026-04-15', newValue: '2026-04-22' }]
    const result = formatChangeReason(changes)
    expect(result).toBe('start_at: "2026-04-15" → "2026-04-22"')
  })

  it('joins multiple changes with semicolons', () => {
    const changes = [
      { field: 'start_at' as const, oldValue: '2026-04-15', newValue: '2026-04-22' },
      { field: 'venue_name' as const, oldValue: 'Engine Shed', newValue: 'Watershed' },
    ]
    const result = formatChangeReason(changes)
    expect(result).toContain(';')
    expect(result).toContain('start_at')
    expect(result).toContain('venue_name')
  })

  it('handles null values in change format', () => {
    const changes = [{ field: 'venue_name' as const, oldValue: null, newValue: 'Engine Shed' }]
    const result = formatChangeReason(changes)
    expect(result).toContain('"null"')
    expect(result).toContain('"Engine Shed"')
  })
})
