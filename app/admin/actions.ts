'use server'

import { redirect } from 'next/navigation'
import {
  clearAdminSessionCookie,
  setAdminSessionCookie,
  verifyAdminPassword,
} from '@/src/lib/admin-auth'

export interface AdminLoginState {
  error?: string
}

export async function adminLoginAction(
  _prev: AdminLoginState,
  formData: FormData
): Promise<AdminLoginState> {
  const password = (formData.get('password') as string | null)?.trim() ?? ''

  if (!password) {
    return { error: 'Password is required.' }
  }

  const ok = await verifyAdminPassword(password)
  if (!ok) {
    return { error: 'Invalid admin password.' }
  }

  await setAdminSessionCookie()
  redirect('/admin')
}

export async function adminLogoutAction(): Promise<void> {
  await clearAdminSessionCookie()
  redirect('/')
}
