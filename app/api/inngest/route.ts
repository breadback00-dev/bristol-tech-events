import { serve } from 'inngest/next'
import { inngest } from '@/src/inngest/client'
import { sendWeeklyDigestJob } from '@/src/inngest/functions/weekly-digest'

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [sendWeeklyDigestJob],
})
