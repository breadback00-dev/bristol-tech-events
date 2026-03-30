import { getUpcomingEvents, buildEventSlug } from '@/src/lib/events-data'

export const dynamic = 'force-dynamic'

const BASE_URL = 'https://bristoltechevents.co.uk'

const STATIC_PAGES = [
  { url: BASE_URL, priority: '1.0', changefreq: 'daily' },
  { url: `${BASE_URL}/this-week`, priority: '0.9', changefreq: 'daily' },
  { url: `${BASE_URL}/free-events`, priority: '0.8', changefreq: 'daily' },
  { url: `${BASE_URL}/founder-events`, priority: '0.8', changefreq: 'daily' },
  { url: `${BASE_URL}/ai-events`, priority: '0.8', changefreq: 'daily' },
  { url: `${BASE_URL}/blockchain-events`, priority: '0.8', changefreq: 'daily' },
  { url: `${BASE_URL}/creative-tech-events`, priority: '0.8', changefreq: 'daily' },
  { url: `${BASE_URL}/green-tech-events`, priority: '0.8', changefreq: 'daily' },
  { url: `${BASE_URL}/cyber-events`, priority: '0.8', changefreq: 'daily' },
  { url: `${BASE_URL}/networking-events`, priority: '0.8', changefreq: 'daily' },
  { url: `${BASE_URL}/talks-events`, priority: '0.8', changefreq: 'daily' },
]

export async function GET() {
  const events = await getUpcomingEvents(200)

  const eventUrls = events.map((e) => ({
    url: `${BASE_URL}/events/${buildEventSlug(e.title, e.id)}`,
    lastmod: new Date().toISOString().split('T')[0],
    priority: '0.7',
    changefreq: 'weekly',
  }))

  const allUrls = [
    ...STATIC_PAGES.map((p) => ({
      ...p,
      lastmod: new Date().toISOString().split('T')[0],
    })),
    ...eventUrls,
  ]

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${allUrls
  .map(
    (u) => `  <url>
    <loc>${u.url}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <changefreq>${u.changefreq}</changefreq>
    <priority>${u.priority}</priority>
  </url>`
  )
  .join('\n')}
</urlset>`

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml' },
  })
}
