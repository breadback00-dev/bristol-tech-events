import type { Browser } from 'playwright-core'

/**
 * Launch a Chromium browser appropriate for the current environment.
 *
 * - Vercel (production): uses playwright-core + @sparticuz/chromium, which is a
 *   serverless-compatible Chromium binary that fits within Vercel's function size limits.
 * - Local dev / CI: uses the bundled Chromium that ships with the `playwright` package.
 */
export async function launchBrowser(): Promise<Browser> {
  if (process.env.VERCEL === '1') {
    const [{ default: chromiumCore }, { chromium }] = await Promise.all([
      import('@sparticuz/chromium'),
      import('playwright-core'),
    ])
    return chromium.launch({
      args: chromiumCore.args,
      executablePath: await chromiumCore.executablePath(),
      headless: true,
    })
  }

  const { chromium } = await import('playwright')
  return chromium.launch({ headless: true })
}
