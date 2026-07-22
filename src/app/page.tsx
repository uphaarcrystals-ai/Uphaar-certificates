import Link from 'next/link'
import { Wordmark } from '@/components/Logo'

export default function HomePage() {
  return (
    <main className="flex min-h-screen flex-1 flex-col items-center justify-center bg-ink px-5 text-center security-weave">
      <Wordmark dark />

      <h1 className="mt-10 max-w-lg font-display text-3xl leading-snug text-white">
        Every stone we test carries a certificate you can check in seconds.
      </h1>
      <p className="mt-4 max-w-md text-sm text-white/55">
        Scan the QR code on your R.G.S.T card, or look it up manually with the
        report number and PIN.
      </p>

      <div className="mt-9 flex flex-wrap justify-center gap-3">
        <Link
          href="/verify"
          className="rounded-md bg-gold px-6 py-3 text-sm font-medium text-ink transition hover:bg-gold-soft"
        >
          Verify a certificate
        </Link>
        <Link
          href="/login"
          className="rounded-md border border-white/20 px-6 py-3 text-sm text-white/80 transition hover:bg-white/5"
        >
          Lab sign in
        </Link>
      </div>

      <p className="mt-16 text-xs text-white/30">realgemstestinglab.in</p>
    </main>
  )
}
