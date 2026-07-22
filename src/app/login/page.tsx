'use client'

import { Suspense, useActionState } from 'react'
import { useSearchParams } from 'next/navigation'
import { login } from './actions'
import { Wordmark } from '@/components/Logo'

function LoginForm() {
  const params = useSearchParams()
  const [state, formAction, pending] = useActionState(login, undefined)

  return (
    <form action={formAction} className="w-full max-w-sm">
      <div className="mb-8 flex justify-center">
        <Wordmark dark />
      </div>

      <div className="rounded-xl bg-white p-7 shadow-xl shadow-black/20">
        <h1 className="font-display text-xl">Lab sign in</h1>
        <p className="mt-1 text-sm text-ink/55">Authorised personnel only.</p>

        <input type="hidden" name="next" value={params.get('next') ?? '/admin'} />

        <label className="mt-6 block text-xs font-medium tracking-wide text-ink/70">
          PASSWORD
        </label>
        <input
          type="password"
          name="password"
          required
          autoFocus
          className="mt-1.5 w-full rounded-md border border-line px-3 py-2.5 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/25"
        />

        {state?.error && (
          <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {state.error}
          </p>
        )}

        <button
          disabled={pending}
          className="mt-6 w-full rounded-md bg-ink py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft disabled:opacity-50"
        >
          {pending ? 'Signing in…' : 'Sign in'}
        </button>
      </div>

      <p className="mt-6 text-center text-xs text-white/45">
        realgemstestinglab.in
      </p>
    </form>
  )
}

export default function LoginPage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-ink px-4 security-weave">
      <Suspense>
        <LoginForm />
      </Suspense>
    </main>
  )
}
