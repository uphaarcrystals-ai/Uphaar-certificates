'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  checkPassword,
  createSessionValue,
} from '@/lib/auth'

export async function login(
  _prev: { error?: string } | undefined,
  formData: FormData
) {
  const password = String(formData.get('password') ?? '')
  const next = String(formData.get('next') ?? '/admin')

  if (!checkPassword(password)) {
    // Slow down brute-forcing a little without blocking the server.
    await new Promise((r) => setTimeout(r, 600))
    return { error: 'Incorrect password.' }
  }

  const jar = await cookies()
  jar.set(SESSION_COOKIE, await createSessionValue(), {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  })

  redirect(next.startsWith('/admin') ? next : '/admin')
}

export async function logout() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
  redirect('/login')
}
