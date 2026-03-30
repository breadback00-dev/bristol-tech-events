import Link from 'next/link'
import type { Route } from 'next'
import { isAdminAuthenticated } from '@/src/lib/admin-auth'

const NAV_LINKS: { href: Route; label: string }[] = [
  { href: '/this-week', label: 'This Week' },
  { href: '/free-events', label: 'Free' },
  { href: '/ai-events', label: 'AI' },
]

const FOOTER_LINKS: { href: Route; label: string }[] = [
  { href: '/this-week', label: 'This Week' },
  { href: '/free-events', label: 'Free Events' },
  { href: '/ai-events', label: 'AI Events' },
  { href: '/blockchain-events', label: 'Blockchain' },
  { href: '/creative-tech-events', label: 'Creative Tech' },
  { href: '/green-tech-events', label: 'Green Tech' },
  { href: '/cyber-events', label: 'Cyber Events' },
  { href: '/networking-events', label: 'Networking Events' },
  { href: '/talks-events', label: 'Talks & Panels' },
  { href: '/founder-events', label: 'Founder Events' },
]

interface Props {
  children: React.ReactNode
}

export async function SiteLayout({ children }: Props) {
  const isAdmin = await isAdminAuthenticated()

  return (
    <div className="min-h-screen flex flex-col bg-stone-50">
      {/* Dark header with red accent */}
      <header className="bg-gray-900 sticky top-0 z-50 shadow-md">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2 shrink-0 group">
            <span className="w-1 h-5 rounded-full bg-red-600 shrink-0" />
            <span className="font-extrabold text-white text-lg tracking-tight leading-none">
              Bristol Tech Events
            </span>
          </Link>

          <nav className="hidden sm:flex items-center gap-1">
            {NAV_LINKS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                className="px-3 py-1.5 rounded-md text-sm font-semibold text-gray-300 hover:text-white hover:bg-gray-800 transition-colors"
              >
                {label}
              </Link>
            ))}
          </nav>

          {isAdmin && (
            <Link
              href="/admin"
              className="text-xs text-gray-500 hover:text-gray-300 transition-colors shrink-0"
            >
              Admin
            </Link>
          )}
        </div>
      </header>

      {/* Page content */}
      <div className="flex-1">{children}</div>

      {/* Footer */}
      <footer className="bg-gray-900 border-t border-gray-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-10">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="w-2 h-5 rounded-sm bg-red-600" />
                <span className="font-bold text-white text-sm">Bristol Tech Events</span>
              </div>
              <p className="text-xs text-gray-500 pl-4">
                Updated daily · All events link to original sources
              </p>
            </div>

            <nav className="flex flex-wrap gap-x-5 gap-y-2">
              {FOOTER_LINKS.map(({ href, label }) => (
                <Link
                  key={href}
                  href={href}
                  className="text-xs text-gray-500 hover:text-gray-200 transition-colors"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </footer>
    </div>
  )
}
