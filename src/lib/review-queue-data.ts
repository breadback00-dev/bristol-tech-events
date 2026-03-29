import { supabase } from './supabase'

export interface ReviewQueueItem {
  id: string
  canonical_event_id: string | null
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
  resolved_at: string | null
  event_title: string | null
  event_start_at: string | null
}

export async function getPendingReviewItems(limit = 50): Promise<ReviewQueueItem[]> {
  const { data, error } = await supabase
    .from('review_queue')
    .select(`
      id,
      canonical_event_id,
      reason,
      status,
      created_at,
      resolved_at,
      canonical_events ( title, start_at )
    `)
    .eq('status', 'pending')
    .order('created_at', { ascending: true })
    .limit(limit)

  if (error) {
    console.error('[review-queue] getPendingReviewItems:', error.message)
    return []
  }

  return (data ?? []).map((row) => {
    const evt = row.canonical_events as unknown as { title: string; start_at: string } | null
    return {
      id: row.id as string,
      canonical_event_id: row.canonical_event_id as string | null,
      reason: row.reason as string,
      status: row.status as ReviewQueueItem['status'],
      created_at: row.created_at as string,
      resolved_at: row.resolved_at as string | null,
      event_title: evt?.title ?? null,
      event_start_at: evt?.start_at ?? null,
    }
  })
}

export async function getReviewQueueStats(): Promise<{
  pending: number
  approved: number
  rejected: number
}> {
  const { data, error } = await supabase
    .from('review_queue')
    .select('status')

  if (error) return { pending: 0, approved: 0, rejected: 0 }

  const rows = (data ?? []) as Array<{ status: string }>
  return {
    pending: rows.filter((r) => r.status === 'pending').length,
    approved: rows.filter((r) => r.status === 'approved').length,
    rejected: rows.filter((r) => r.status === 'rejected').length,
  }
}
