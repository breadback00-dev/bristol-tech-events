// Fields we consider significant for change detection.
// Title changes are included since they may indicate a completely different event.
const SIGNIFICANT_FIELDS = [
  'title',
  'start_at',
  'end_at',
  'venue_name',
  'venue_postcode',
] as const

type SignificantField = (typeof SIGNIFICANT_FIELDS)[number]

export interface FieldChange {
  field: SignificantField
  oldValue: unknown
  newValue: unknown
}

export interface ChangeDetectionResult {
  hasChange: boolean
  changes: FieldChange[]
}

/**
 * Compare two parsed_snapshot_json snapshots and return significant differences.
 *
 * Date fields are normalised to UTC milliseconds before comparison so that
 * equivalent timestamps expressed differently (e.g. +01:00 vs Z) are not
 * falsely flagged as changes.
 */
export function detectChanges(
  oldSnapshot: Record<string, unknown>,
  newSnapshot: Record<string, unknown>
): ChangeDetectionResult {
  const changes: FieldChange[] = []

  for (const field of SIGNIFICANT_FIELDS) {
    const oldVal = oldSnapshot[field] ?? null
    const newVal = newSnapshot[field] ?? null

    if (oldVal === newVal) continue

    if (field === 'start_at' || field === 'end_at') {
      const oldMs = oldVal ? new Date(oldVal as string).getTime() : null
      const newMs = newVal ? new Date(newVal as string).getTime() : null
      if (oldMs === newMs) continue // same point in time, different string representation
      if (Number.isNaN(oldMs) && Number.isNaN(newMs)) continue
    }

    changes.push({ field, oldValue: oldVal, newValue: newVal })
  }

  return { hasChange: changes.length > 0, changes }
}

/**
 * Return a human-readable summary of changes for the review queue reason field.
 */
export function formatChangeReason(changes: FieldChange[]): string {
  return changes
    .map(({ field, oldValue, newValue }) => `${field}: "${String(oldValue)}" → "${String(newValue)}"`)
    .join('; ')
}
