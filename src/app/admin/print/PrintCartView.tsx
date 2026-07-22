'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import QRCode from 'qrcode'
import { getPrintCartData } from '@/app/admin/actions'
import { CertificateCard } from '@/components/CertificateCard'
import { CardsPdfActions } from '@/components/CardsPdfButton'
import { CARDS_PER_SHEET } from '@/lib/cards-pdf'
import { isUnsafeForPrint } from '@/lib/site-url'
import { usePrintCart } from '@/lib/print-cart'
import type { Batch, Certificate } from '@/lib/types'

const PER_PAGE = CARDS_PER_SHEET

type CartRow = Certificate & { batches: Batch }

export function PrintCartView({ siteUrl }: { siteUrl: string }) {
  const { ids, remove, removeMany, clear } = usePrintCart()
  const [rows, setRows] = useState<CartRow[] | null>(null)
  const [qrs, setQrs] = useState<Record<string, string>>({})
  const [error, setError] = useState<string | null>(null)
  const [ackUnsafe, setAckUnsafe] = useState(false)

  // Fetch card data whenever the cart contents change.
  useEffect(() => {
    if (ids === null) return
    if (ids.length === 0) {
      setRows([])
      return
    }
    let cancelled = false
    getPrintCartData(ids)
      .then((data) => {
        if (cancelled) return
        const fetched = data as unknown as CartRow[]
        setRows(fetched)
        // Drop IDs that no longer resolve so the badge never over-counts.
        const alive = new Set(fetched.map((r) => r.id))
        const stale = ids.filter((id) => !alive.has(id))
        if (stale.length) removeMany(stale)
      })
      .catch((e) => !cancelled && setError(e instanceof Error ? e.message : 'Could not load cart'))
    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids?.join(',')])

  // Render a QR per certificate.
  useEffect(() => {
    if (!rows?.length) return
    let cancelled = false
    Promise.all(
      rows.map(async (c) => [
        c.id,
        await QRCode.toDataURL(`${siteUrl}/v/${c.qr_token}`, {
          margin: 0,
          width: 400,
          errorCorrectionLevel: 'M',
          color: { dark: '#0b1b2b', light: '#ffffff' },
        }),
      ])
    ).then((pairs) => {
      if (!cancelled) setQrs(Object.fromEntries(pairs as [string, string][]))
    })
    return () => { cancelled = true }
  }, [rows, siteUrl])

  // Group for the on-screen summary — one line per product.
  const groups = useMemo(() => {
    const map = new Map<string, { batch: Batch; certs: CartRow[] }>()
    for (const r of rows ?? []) {
      const g = map.get(r.batch_id) ?? { batch: r.batches, certs: [] }
      g.certs.push(r)
      map.set(r.batch_id, g)
    }
    return [...map.values()]
  }, [rows])

  const pageCount = Math.ceil((rows?.length ?? 0) / PER_PAGE)
  const qrsReady = rows !== null && Object.keys(qrs).length >= rows.length

  // A QR printed onto a card is permanent. If the origin is a dev server the
  // whole run of stock is wasted, so printing is gated behind an explicit
  // acknowledgement rather than a warning that can be scrolled past.
  const unsafeOrigin = isUnsafeForPrint(siteUrl)

  if (ids === null || rows === null) {
    return <p className="no-print mt-8 text-sm text-ink/50">Loading print cart…</p>
  }

  if (error) {
    return <p className="no-print mt-8 text-sm text-red-600">{error}</p>
  }

  return (
    <div>
      {unsafeOrigin && rows.length > 0 && (
        <div className="no-print mt-4 rounded-xl border border-red-300 bg-red-50 p-4">
          <p className="text-sm font-medium text-red-800">
            QR codes would point at <code className="font-mono">{siteUrl}</code>
          </p>
          <p className="mt-1 text-sm text-red-800/80">
            That is not a public address, so every card printed now would scan
            to a dead link — and a printed card cannot be corrected. Set{' '}
            <code className="font-mono">NEXT_PUBLIC_SITE_URL</code> to
            https://www.realgemstestinglab.in and restart, then reload this page.
          </p>
          <label className="mt-3 flex items-center gap-2 text-sm text-red-800">
            <input
              type="checkbox"
              checked={ackUnsafe}
              onChange={(e) => setAckUnsafe(e.target.checked)}
            />
            I am only testing — do not use these cards
          </label>
        </div>
      )}

      {/* ── Header ── */}
      <div className="no-print flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl">Print cart</h1>
          <p className="mt-1 text-sm text-ink/55">
            {rows.length} card{rows.length !== 1 ? 's' : ''} from {groups.length} product
            {groups.length !== 1 ? 's' : ''} · {pageCount} A4 page{pageCount !== 1 ? 's' : ''}
            {rows.length > 0 && !qrsReady && ' · generating QR codes…'}
          </p>
        </div>

        {rows.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              onClick={clear}
              className="rounded-md border border-line bg-white px-4 py-2.5 text-sm text-ink/60 transition hover:bg-paper"
            >
              Empty cart
            </button>
            <CardsPdfActions
              disabled={!qrsReady || (unsafeOrigin && !ackUnsafe)}
              filename={`rgst-cards-${new Date().toISOString().slice(0, 10)}.pdf`}
              items={rows.map((c) => ({
                id: c.id,
                qrDataUrl: qrs[c.id],
                data: {
                  ...c.batches,
                  report_no: c.report_no,
                  pin: c.pin,
                  issued_on: c.issued_on,
                },
              }))}
            />
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="no-print mt-8 rounded-xl border border-dashed border-line bg-white px-6 py-16 text-center">
          <p className="text-ink/55">Your print cart is empty.</p>
          <p className="mt-1 text-sm text-ink/40">
            Open any batch and use <strong>Add to print cart</strong> to collect cards
            from different products onto one sheet.
          </p>
          <Link
            href="/admin"
            className="mt-5 inline-block rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft"
          >
            Back to dashboard
          </Link>
        </div>
      ) : (
        <>
          {/* ── Per-product summary ── */}
          <div className="no-print mt-6 overflow-hidden rounded-xl border border-line bg-white">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line text-left text-xs tracking-wide text-ink/50">
                  <th className="px-4 py-3 font-medium">PRODUCT</th>
                  <th className="px-4 py-3 font-medium">CARDS</th>
                  <th className="px-4 py-3 font-medium">REPORT NUMBERS</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody>
                {groups.map(({ batch, certs }) => (
                  <tr key={batch.id} className="border-b border-line/70 last:border-0">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/batches/${batch.id}`}
                        className="flex items-center gap-3"
                      >
                        {batch.image_url ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={batch.image_url} alt="" className="h-9 w-9 rounded object-cover" />
                        ) : (
                          <div className="h-9 w-9 rounded bg-line" />
                        )}
                        <span className="font-medium">
                          {batch.identification || batch.crystal_name}
                        </span>
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-medium">{certs.length}</td>
                    <td className="px-4 py-3 text-xs text-ink/55">
                      {certs.map((c) => c.report_no).join(', ')}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        onClick={() => removeMany(certs.map((c) => c.id))}
                        className="text-xs text-ink/50 underline hover:text-ink"
                      >
                        Remove all
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── Card previews ── */}
          <div className="no-print mt-8">
            <h2 className="text-xs font-medium tracking-[0.16em] text-ink/50">
              SHEET PREVIEW — 10 CARDS PER A4
            </h2>
            <div className="mt-3 flex flex-wrap gap-4">
              {rows.map((c) => (
                <div key={c.id} className="group relative">
                  <div className="overflow-hidden rounded-lg shadow-lg shadow-black/10">
                    <CertificateCard
                      scale={0.42}
                      qrDataUrl={qrs[c.id]}
                      data={{ ...c.batches, report_no: c.report_no, pin: c.pin, issued_on: c.issued_on }}
                    />
                  </div>
                  <button
                    onClick={() => remove(c.id)}
                    title="Remove from cart"
                    className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full border border-line bg-white text-sm text-ink/60 opacity-0 shadow transition group-hover:opacity-100 hover:text-red-600"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>

        </>
      )}
    </div>
  )
}
