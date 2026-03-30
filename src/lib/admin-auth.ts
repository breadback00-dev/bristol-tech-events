import { createHash, timingSafeEqual } from 'node:crypto'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'

const ADMIN_COOKIE_NAME = 'bte_admin_session'
const SESSION_MAX_AGE_SECONDS = 60 * 60 * 8 // 8 hours

function getAdminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD?.trim()
  return password ? password : null
}

function safeEqual(a: string, b: string): boolean {
  const aBuf = Buffer.from(a)
  const bBuf = Buffer.from(b)
  if (aBuf.length !== bBuf.length) return false
  return timingSafeEqual(aBuf, bBuf)
}

function buildSessionValue(adminPassword: string): string {
  const sessionSecret = process.env.ADMIN_SESSION_SECRET ?? adminPassword
  return createHash('sha256').update(`${adminPassword}:${sessionSecret}`).digest('hex')
}

export async function isAdminAuthenticated(): Promise<boolean> {
  const adminPassword = getAdminPassword()
  if (!adminPassword) return false

  const cookieStore = await cookies()
  const session = cookieStore.get(ADMIN_COOKIE_NAME)?.value
  if (!session) return false

  const expected = buildSessionValue(adminPassword)
  return safeEqual(session, expected)
}

export async function requireAdminPage(): Promise<void> {
  if (!(await isAdminAuthenticated())) {
    redirect('/admin')
  }
}

export async function requireAdminAction(): Promise<void> {
  if (!(await isAdminAuthenticated())) {
    throw new Error('Unauthorized admin action')
  }
}

export async function setAdminSessionCookie(): Promise<void> {
  const adminPassword = getAdminPassword()
  if (!adminPassword) {
    throw new Error('ADMIN_PASSWORD is not configured')
  }

  const cookieStore = await cookies()
  cookieStore.set(ADMIN_COOKIE_NAME, buildSessionValue(adminPassword), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  })
}

export async function clearAdminSessionCookie(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.delete(ADMIN_COOKIE_NAME)
}

export async function verifyAdminPassword(input: string): Promise<boolean> {
  const adminPassword = getAdminPassword()
  if (!adminPassword) return false
  return safeEqual(input, adminPassword)
}
