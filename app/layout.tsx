import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'Bristol Tech Events',
  description:
    'The cleanest weekly feed of Bristol tech meetups, founder events, and startup community gatherings.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans bg-stone-50 text-gray-900`}>{children}</body>
    </html>
  )
}
