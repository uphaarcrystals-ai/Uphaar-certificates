import { headers } from 'next/headers'
import Link from 'next/link'
import { createPublicClient } from '@/lib/supabase/public'
import { Wordmark } from '@/components/Logo'
import { CARD_FIELDS, type Batch } from '@/lib/types'

export const dynamic = 'force-dynamic'

type Result = {
  found: boolean
  status?: 'active' | 'revoked'
  revoked_reason?: string | null
  report_no?: string
  issued_on?: string
  scan_count?: number
  gem?: Batch
}

export default async function VerifyTokenPage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const h = await headers()
  const supabase = createPublicClient()

  const { data } = await supabase.rpc('verify_by_token', {
    p_token: token,
    p_ua: h.get('user-agent'),
    p_ref: h.get('referer'),
  })

  const result = (data ?? { found: false }) as Result

  return (
    <main className="min-h-screen bg-ink pb-16 security-weave">
      <header className="px-5 py-6">
        <div className="mx-auto flex max-w-xl justify-center">
          <Wordmark dark />
        </div>
      </header>

      <div className="mx-auto max-w-xl px-5">
        {!result.found ? (
          <Panel tone="bad" title="Certificate not found">
            <p>
              This QR code does not match any certificate issued by R.G.S.T.
              Treat the item as unverified.
            </p>
            <Link href="/verify" className="mt-4 inline-block underline">
              Try a manual lookup instead →
            </Link>
          </Panel>
        ) : result.status === 'revoked' ? (
          <Panel tone="bad" title="Certificate revoked">
            <p>
              Report <strong>{result.report_no}</strong> was issued by R.G.S.T
              but has since been revoked.
            </p>
            {result.revoked_reason && (
              <p className="mt-2 text-sm opacity-80">
                Reason: {result.revoked_reason}
              </p>
            )}
          </Panel>
        ) : (
          <Authentic result={result} />
        )}
      </div>

      <footer className="mt-10 text-center text-xs text-white/35">
        realgemstestinglab.in · Real Gem Stone Testing Lab
      </footer>
    </main>
  )
}

function Authentic({ result }: { result: Result }) {
  const gem = result.gem!
  const rows = CARD_FIELDS.filter(({ key }) => {
    const v = gem[key]
    return v !== null && v !== undefined && String(v).trim() !== ''
  })

  return (
    <>
      <Panel tone="good" title="Authentic certificate">
        <p>
          Report <strong>{result.report_no}</strong> is a genuine R.G.S.T
          certificate.
        </p>
      </Panel>

      <div className="mt-5 overflow-hidden rounded-xl bg-white">
        {gem.image_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={gem.image_url}
            alt={gem.crystal_name}
            className="aspect-square w-full object-cover"
          />
        )}

        <div className="bg-gold px-5 py-3 text-center">
          <div className="font-display text-lg font-bold tracking-[0.08em] text-ink">
            {(gem.identification || gem.crystal_name).toUpperCase()}
          </div>
        </div>

        <dl className="divide-y divide-line">
          {rows.map(({ key, label }) => (
            <div key={key} className="flex gap-4 px-5 py-3 text-sm">
              <dt className="w-32 shrink-0 text-ink/55">{label}</dt>
              <dd className="font-medium">{String(gem[key])}</dd>
            </div>
          ))}
          <div className="flex gap-4 px-5 py-3 text-sm">
            <dt className="w-32 shrink-0 text-ink/55">Report No.</dt>
            <dd className="font-mono font-medium">{result.report_no}</dd>
          </div>
          {result.issued_on && (
            <div className="flex gap-4 px-5 py-3 text-sm">
              <dt className="w-32 shrink-0 text-ink/55">Issued on</dt>
              <dd className="font-medium">
                {new Date(result.issued_on).toLocaleDateString('en-GB')}
              </dd>
            </div>
          )}
        </dl>

        <p className="border-t border-line px-5 py-4 text-xs leading-relaxed text-ink/50">
          This report refers only to the item described above at the time of
          examination. It is not a valuation. Viewed {result.scan_count} time
          {result.scan_count === 1 ? '' : 's'}.
        </p>
      </div>
    </>
  )
}

function Panel({
  tone,
  title,
  children,
}: {
  tone: 'good' | 'bad'
  title: string
  children: React.ReactNode
}) {
  const good = tone === 'good'
  return (
    <div
      className={`rounded-xl p-6 text-center ${
        good ? 'bg-white' : 'bg-red-50'
      }`}
    >
      <div
        className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl ${
          good ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}
      >
        {good ? '✓' : '!'}
      </div>
      <h1
        className={`mt-4 font-display text-xl ${good ? 'text-ink' : 'text-red-800'}`}
      >
        {title}
      </h1>
      <div className={`mt-2 text-sm ${good ? 'text-ink/65' : 'text-red-800/80'}`}>
        {children}
      </div>
    </div>
  )
}
