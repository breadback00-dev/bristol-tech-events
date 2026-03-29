'use server'

import { revalidatePath } from 'next/cache'
import { supabase } from '@/src/lib/supabase'

export async function approveReviewItem(
  reviewId: string,
  canonicalEventId: string | null
): Promise<void> {
  const now = new Date().toISOString()

  await supabase
    .from('review_queue')
    .update({ status: 'approved', resolved_at: now })
    .eq('id', reviewId)

  if (canonicalEventId) {
    // If the event was held in an uncertain state, publish it on approval
    await supabase
      .from('canonical_events')
      .update({ status: 'published' })
      .eq('id', canonicalEventId)
      .eq('status', 'uncertain') // only update if it was uncertain, not already published
  }

  revalidatePath('/admin/review-queue')
}

export async function rejectReviewItem(
  reviewId: string,
  canonicalEventId: string | null
): Promise<void> {
  const now = new Date().toISOString()

  await supabase
    .from('review_queue')
    .update({ status: 'rejected', resolved_at: now })
    .eq('id', reviewId)

  if (canonicalEventId) {
    // Mark the event as rejected so it won't show on the public feed
    await supabase
      .from('canonical_events')
      .update({ status: 'rejected' })
      .eq('id', canonicalEventId)
  }

  revalidatePath('/admin/review-queue')
}
