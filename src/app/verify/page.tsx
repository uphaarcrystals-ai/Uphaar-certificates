'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createPublicClient } from '@/lib/supabase/public'
import { Wordmark } from '@/components/Logo'

export default function ManualVerifyPage() {
  const router = useRouter()
  const [report, setReport] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)

    // Built here rather than during render: this page is prerendered on the
    // server at build time, and constructing the client up there blows up
    // before NEXT_PUBLIC_* is ever read.
    const supabase = createPublicClient()

    const { data } = await supabase.rpc('verify_by_report', {
      p_report: report.trim(),
      p_pin: pin.trim(),
    })

    if (data?.found) {
      router.push(`/v/${data.token}`)
      return
    }

    setError('No certificate matches that report number and PIN.')
    setBusy(false)
  }

  return (
    <main className="flex min-h-screen flex-col items-center bg-ink px-5 security-weave">
      <header className="py-8">
        <Wordmark dark />
      </header>

      <form onSubmit={onSubmit} className="w-full max-w-sm rounded-xl bg-white p-7">
        <h1 className="font-display text-xl">Verify a certificate</h1>
        <p className="mt-1 text-sm text-ink/55">
          Enter the report number and PIN printed on the card.
        </p>

        <label className="mt-6 block text-xs font-medium tracking-wide text-ink/70">
          REPORT NUMBER
        </label>
        <input
          required
          value={report}
          onChange={(e) => setReport(e.target.value)}
          placeholder="RGST-S50001"
          className="mt-1.5 w-full rounded-md border border-line px-3 py-2.5 font-mono text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/25"
        />

        <label className="mt-4 block text-xs font-medium tracking-wide text-ink/70">
          PIN
        </label>
        <input
          required
          inputMode="numeric"
          maxLength={4}
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
          placeholder="0000"
          className="mt-1.5 w-full rounded-md border border-line px-3 py-2.5 font-mono text-sm tracking-[0.3em] outline-none focus:border-gold focus:ring-2 focus:ring-gold/25"
        />

        {error && (
          <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}

        <button
          disabled={busy}
          className="mt-6 w-full rounded-md bg-ink py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft disabled:opacity-50"
        >
          {busy ? 'Checking…' : 'Verify'}
        </button>
      </form>

      <p className="py-8 text-center text-xs text-white/35">
        realgemstestinglab.in
      </p>
    </main>
  )
}
