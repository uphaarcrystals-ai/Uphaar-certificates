import Link from 'next/link'
import { createAdminClient } from '@/lib/supabase/admin'
import { PrintCartBanner } from '@/components/PrintCartBanner'
import type { Batch } from '@/lib/types'

export const dynamic = 'force-dynamic'

type Search = { q?: string; from?: string; to?: string }

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Search>
}) {
  const { q, from, to } = await searchParams
  const supabase = createAdminClient()

  const hasDateFilter = !!(from || to)

  // ── Batch list (filtered) ──────────────────────────────────────────────
  let batchQuery = supabase
    .from('batches')
    .select('*, certificates(count)')
    .order('created_at', { ascending: false })
    .limit(200)

  if (q?.trim()) batchQuery = batchQuery.ilike('crystal_name', `%${q.trim()}%`)
  if (from)      batchQuery = batchQuery.gte('created_at', from)
  if (to)        batchQuery = batchQuery.lte('created_at', `${to}T23:59:59.999`)

  // ── Certificate counts ─────────────────────────────────────────────────
  // Total all-time
  const totalCountQuery = supabase
    .from('certificates')
    .select('*', { count: 'exact', head: true })

  // Count of certs issued within the selected date range
  let rangeCountQuery = supabase
    .from('certificates')
    .select('*', { count: 'exact', head: true })
  if (from) rangeCountQuery = rangeCountQuery.gte('issued_on', from)
  if (to)   rangeCountQuery = rangeCountQuery.lte('issued_on', to)

  const [
    { data: batches },
    { count: totalCertCount },
    { count: rangeCertCount },
  ] = await Promise.all([batchQuery, totalCountQuery, rangeCountQuery])

  // Report-number direct hit
  let directHit: { batch_id: string; report_no: string } | null = null
  if (q?.trim()) {
    const { data } = await supabase
      .from('certificates')
      .select('batch_id, report_no')
      .ilike('report_no', `%${q.trim()}%`)
      .limit(1)
      .maybeSingle()
    directHit = data
  }

  const rows = (batches ?? []) as (Batch & { certificates: { count: number }[] })[]
  const batchCount = rows.length
  // Sum certificates across visible batch rows (so it matches when filtering by name)
  const visibleCertCount = rows.reduce((n, b) => n + (b.certificates?.[0]?.count ?? 0), 0)

  return (
    <div>
      {/* ── Page header ── */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="font-display text-2xl">Dashboard</h1>
        <Link
          href="/admin/new"
          className="rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft"
        >
          + New certificate
        </Link>
      </div>

      <PrintCartBanner />

      {/* ── Stats row ── */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard
          label="Total certificates"
          value={totalCertCount ?? 0}
          sub="all time"
        />
        {hasDateFilter ? (
          <StatCard
            label="In selected range"
            value={rangeCertCount ?? 0}
            sub={[from, to].filter(Boolean).join(' → ')}
            highlight
          />
        ) : (
          <StatCard
            label="Showing"
            value={visibleCertCount}
            sub={`${batchCount} batch${batchCount === 1 ? '' : 'es'}`}
          />
        )}
        <StatCard
          label="Batches shown"
          value={batchCount}
          sub={hasDateFilter ? 'in range' : 'most recent 200'}
        />
        <StatCard
          label="Filtered certs"
          value={visibleCertCount}
          sub="from rows below"
        />
      </div>

      {/* ── Search + date filter ── */}
      <form className="mt-6 flex flex-wrap gap-2" action="/admin">
        <input
          name="q"
          defaultValue={q ?? ''}
          placeholder="Search by crystal name or report number…"
          className="min-w-0 flex-1 rounded-md border border-line bg-white px-3.5 py-2.5 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20"
        />
        <div className="flex items-center gap-2 rounded-md border border-line bg-white px-3 py-2">
          <span className="text-xs text-ink/50">From</span>
          <input
            type="date"
            name="from"
            defaultValue={from ?? ''}
            className="text-sm outline-none"
          />
        </div>
        <div className="flex items-center gap-2 rounded-md border border-line bg-white px-3 py-2">
          <span className="text-xs text-ink/50">To</span>
          <input
            type="date"
            name="to"
            defaultValue={to ?? ''}
            className="text-sm outline-none"
          />
        </div>
        <button
          type="submit"
          className="rounded-md border border-line bg-white px-4 py-2.5 text-sm transition hover:bg-paper"
        >
          Filter
        </button>
        {(q || from || to) && (
          <Link
            href="/admin"
            className="rounded-md border border-line bg-white px-4 py-2.5 text-sm text-ink/55 transition hover:bg-paper"
          >
            Clear
          </Link>
        )}
      </form>

      {directHit && (
        <Link
          href={`/admin/batches/${directHit.batch_id}`}
          className="mt-3 block rounded-md border border-gold/40 bg-gold/10 px-4 py-3 text-sm"
        >
          Report <strong>{directHit.report_no}</strong> — open its batch →
        </Link>
      )}

      {/* ── Batch table ── */}
      <div className="mt-5 overflow-hidden rounded-xl border border-line bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs tracking-wide text-ink/50">
              <th className="px-4 py-3 font-medium">GEM</th>
              <th className="px-4 py-3 font-medium">DETAILS</th>
              <th className="px-4 py-3 font-medium">COPIES</th>
              <th className="px-4 py-3 font-medium">ISSUED</th>
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-12 text-center text-ink/45">
                  {hasDateFilter || q
                    ? 'No batches match the current filter.'
                    : <>No certificates yet. <Link href="/admin/new" className="underline">Create the first one</Link>.</>
                  }
                </td>
              </tr>
            )}
            {rows.map((b) => (
              <tr key={b.id} className="border-b border-line/70 last:border-0 hover:bg-paper/60">
                <td className="px-4 py-3">
                  <Link href={`/admin/batches/${b.id}`} className="flex items-center gap-3">
                    {b.image_url ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={b.image_url} alt="" className="h-10 w-10 rounded object-cover" />
                    ) : (
                      <div className="h-10 w-10 rounded bg-line" />
                    )}
                    <span className="font-medium">{b.crystal_name}</span>
                  </Link>
                </td>
                <td className="px-4 py-3 text-ink/60">
                  {[b.colour, b.weight_ct, b.beads].filter(Boolean).join(' · ') || '—'}
                </td>
                <td className="px-4 py-3 font-medium">{b.certificates?.[0]?.count ?? 0}</td>
                <td className="px-4 py-3 text-ink/60">
                  {new Date(b.created_at).toLocaleDateString('en-GB')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function StatCard({
  label,
  value,
  sub,
  highlight = false,
}: {
  label: string
  value: number
  sub?: string
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        highlight ? 'border-gold/40 bg-gold/8' : 'border-line bg-white'
      }`}
    >
      <div className="text-xs tracking-wide text-ink/50">{label}</div>
      <div className={`mt-1 font-display text-3xl font-bold ${highlight ? 'text-ink' : ''}`}>
        {value.toLocaleString()}
      </div>
      {sub && <div className="mt-0.5 text-[11px] text-ink/40">{sub}</div>}
    </div>
  )
}
