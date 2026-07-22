'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import QRCode from 'qrcode'
import { mintMoreCertificates, setCertificateStatus } from '@/app/admin/actions'
import { CertificateCard } from '@/components/CertificateCard'
import { usePrintCart } from '@/lib/print-cart'
import type { Batch, Certificate } from '@/lib/types'

export function BatchView({
  batch,
  certificates,
  siteUrl,
}: {
  batch: Batch
  certificates: Certificate[]
  siteUrl: string
}) {
  const router = useRouter()
  const [qrs, setQrs] = useState<Record<string, string>>({})
  const [busy, setBusy] = useState<string | null>(null)

  // Generate more
  const [genOpen, setGenOpen] = useState(false)
  const [genCount, setGenCount] = useState(1)
  const [genBusy, setGenBusy] = useState(false)
  const [genError, setGenError] = useState<string | null>(null)

  // Print cart range picker
  const { ids: cartIds, add: addToCart } = usePrintCart()
  const [printOpen, setPrintOpen] = useState(false)
  const [printFrom, setPrintFrom] = useState(0)
  const [printTo, setPrintTo] = useState(Math.max(0, certificates.length - 1))
  const [justAdded, setJustAdded] = useState(0)

  // Keep printTo in bounds when more certs are generated
  useEffect(() => {
    setPrintTo((prev) => Math.max(prev, certificates.length - 1))
  }, [certificates.length])

  const verifyUrl = (c: Certificate) => `${siteUrl}/v/${c.qr_token}`

  useEffect(() => {
    let cancelled = false
    Promise.all(
      certificates.map(async (c) => [
        c.id,
        await QRCode.toDataURL(verifyUrl(c), {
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [certificates, siteUrl])

  async function toggleRevoke(c: Certificate) {
    const revoking = c.status === 'active'
    const reason = revoking ? prompt('Reason for revoking this certificate?') ?? '' : null
    if (revoking && reason === '') return
    setBusy(c.id)
    await setCertificateStatus(c.id, revoking ? 'revoked' : 'active', reason)
    setBusy(null)
    router.refresh()
  }

  async function handleGenMore() {
    setGenBusy(true)
    setGenError(null)
    try {
      await mintMoreCertificates(batch.id, genCount)
      setGenOpen(false)
      setGenCount(1)
      router.refresh()
    } catch (e) {
      setGenError(e instanceof Error ? e.message : 'Something went wrong')
      setGenBusy(false)
    }
  }

  function copyAll() {
    const text = certificates
      .map((c) => `${c.report_no}\t${c.pin}\t${verifyUrl(c)}`)
      .join('\n')
    navigator.clipboard.writeText(text)
  }

  function setFrom(idx: number) {
    setPrintFrom(idx)
    if (idx > printTo) setPrintTo(idx)
  }
  function setTo(idx: number) {
    setPrintTo(idx)
    if (idx < printFrom) setPrintFrom(idx)
  }

  const active = certificates.filter((c) => c.status === 'active').length
  // Revoked cards must never reach the cart — reprinting one puts a dead
  // certificate back into circulation.
  const selectedCerts = certificates
    .slice(printFrom, printTo + 1)
    .filter((c) => c.status === 'active')
  const cartCount = cartIds?.length ?? 0
  const inCart = new Set(cartIds ?? [])
  const alreadyInCart = selectedCerts.filter((c) => inCart.has(c.id)).length

  function handleAddToCart() {
    addToCart(selectedCerts.map((c) => c.id))
    setJustAdded(selectedCerts.length)
    setPrintOpen(false)
  }

  // Page preset buttons — one per group of 10
  const pagePresets = Array.from(
    { length: Math.ceil(certificates.length / 10) },
    (_, i) => ({ from: i * 10, to: Math.min((i + 1) * 10 - 1, certificates.length - 1), label: `P${i + 1}` })
  )

  return (
    <div>
      {/* ── Screen header ── */}
      <div className="no-print mt-3 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl">
            {batch.identification || batch.crystal_name}
          </h1>
          <p className="mt-1 text-sm text-ink/55">
            {certificates.length} certificate{certificates.length !== 1 ? 's' : ''} ·{' '}
            {active} active · issued{' '}
            {new Date(batch.created_at).toLocaleDateString('en-GB')}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Generate more */}
          {genOpen ? (
            <div className="flex items-center gap-2 rounded-xl border border-gold/40 bg-white px-3 py-2">
              <button type="button" onClick={() => setGenCount((n) => Math.max(1, n - 1))}
                className="flex h-7 w-7 items-center justify-center rounded border border-line text-base transition hover:bg-paper">−</button>
              <input type="number" min={1} max={500} value={genCount}
                onChange={(e) => setGenCount(Math.min(500, Math.max(1, Number(e.target.value) || 1)))}
                className="h-7 w-16 rounded border border-line text-center text-sm font-medium outline-none focus:border-gold" />
              <button type="button" onClick={() => setGenCount((n) => Math.min(500, n + 1))}
                className="flex h-7 w-7 items-center justify-center rounded border border-line text-base transition hover:bg-paper">+</button>
              <button type="button" onClick={handleGenMore} disabled={genBusy}
                className="rounded-md bg-ink px-3 py-1.5 text-sm font-medium text-white transition hover:bg-ink-soft disabled:opacity-40">
                {genBusy ? 'Generating…' : `Generate ${genCount}`}
              </button>
              <button type="button" onClick={() => { setGenOpen(false); setGenError(null) }}
                className="text-sm text-ink/50 hover:text-ink">Cancel</button>
              {genError && <span className="text-xs text-red-600">{genError}</span>}
            </div>
          ) : (
            <button onClick={() => setGenOpen(true)}
              className="rounded-md border border-line bg-white px-4 py-2.5 text-sm transition hover:border-gold hover:bg-paper">
              + Generate more
            </button>
          )}

          <button onClick={copyAll}
            className="rounded-md border border-line bg-white px-4 py-2.5 text-sm transition hover:bg-paper">
            Copy report no + PIN
          </button>

          <button
            onClick={() => { setPrintOpen((o) => !o); setJustAdded(0) }}
            className="rounded-md bg-ink px-4 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft"
          >
            Add to print cart
          </button>
        </div>
      </div>

      {/* Confirmation after adding — the cart lives on another page, so this is
          the only feedback that the click did anything. */}
      {justAdded > 0 && (
        <div className="no-print mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-gold/40 bg-gold/10 px-4 py-3 text-sm">
          <span>
            Added <strong>{justAdded}</strong> card{justAdded !== 1 ? 's' : ''} to the print cart
            {cartCount > 0 && <> · <strong>{cartCount}</strong> card{cartCount !== 1 ? 's' : ''} total</>}
          </span>
          <Link
            href="/admin/print"
            className="ml-auto rounded-md bg-ink px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-ink-soft"
          >
            Go to print cart →
          </Link>
          <button onClick={() => setJustAdded(0)} className="text-xs text-ink/50 hover:text-ink">
            Dismiss
          </button>
        </div>
      )}

      {/* ── Print range panel ── */}
      {printOpen && (
        <div className="no-print mt-3 rounded-xl border border-line bg-white p-4">
          <div className="flex flex-wrap items-end gap-4">
            {/* From */}
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/55">From</label>
              <select value={printFrom} onChange={(e) => setFrom(Number(e.target.value))}
                className="rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-gold">
                {certificates.map((c, i) => (
                  <option key={c.id} value={i}>{c.report_no}</option>
                ))}
              </select>
            </div>

            {/* To */}
            <div>
              <label className="mb-1 block text-xs font-medium text-ink/55">To</label>
              <select value={printTo} onChange={(e) => setTo(Number(e.target.value))}
                className="rounded-md border border-line px-3 py-2 text-sm outline-none focus:border-gold">
                {certificates.map((c, i) => (
                  <option key={c.id} value={i} disabled={i < printFrom}>{c.report_no}</option>
                ))}
              </select>
            </div>

            {/* Page preset quick-selects */}
            {pagePresets.length > 1 && (
              <div>
                <div className="mb-1 text-xs font-medium text-ink/55">Quick select</div>
                <div className="flex flex-wrap gap-1">
                  <button
                    onClick={() => { setFrom(0); setTo(certificates.length - 1) }}
                    className="rounded border border-line px-2 py-1 text-xs transition hover:bg-paper"
                  >All</button>
                  {pagePresets.map((p) => (
                    <button key={p.label}
                      onClick={() => { setFrom(p.from); setTo(p.to) }}
                      className={`rounded border px-2 py-1 text-xs transition ${
                        printFrom === p.from && printTo === p.to
                          ? 'border-gold bg-gold/10 font-medium text-ink'
                          : 'border-line hover:bg-paper'
                      }`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Summary + actions */}
            <div className="ml-auto flex items-center gap-3">
              <span className="text-sm text-ink/55">
                {selectedCerts.length} card{selectedCerts.length !== 1 ? 's' : ''}
                {alreadyInCart > 0 && ` · ${alreadyInCart} already in cart`}
              </span>
              <button onClick={() => setPrintOpen(false)}
                className="text-sm text-ink/50 hover:text-ink">Cancel</button>
              <button
                onClick={handleAddToCart}
                disabled={selectedCerts.length === 0}
                className="rounded-md bg-ink px-4 py-2 text-sm font-medium text-white transition hover:bg-ink-soft disabled:opacity-40"
              >
                Add {selectedCerts.length} to cart
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Certificate table ── */}
      <div className="no-print mt-6 overflow-hidden rounded-xl border border-line bg-white">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line text-left text-xs tracking-wide text-ink/50">
              <th className="px-4 py-3 font-medium">REPORT NO.</th>
              <th className="px-4 py-3 font-medium">PIN</th>
              <th className="px-4 py-3 font-medium">DATE</th>
              <th className="px-4 py-3 font-medium">VERIFY LINK</th>
              <th className="px-4 py-3 font-medium">SCANS</th>
              <th className="px-4 py-3 font-medium">STATUS</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody>
            {certificates.map((c) => (
              <tr key={c.id} className="border-b border-line/70 last:border-0">
                <td className="px-4 py-2.5 font-mono text-xs">{c.report_no}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{c.pin}</td>
                <td className="px-4 py-2.5 text-xs text-ink/60">
                  {new Date(c.issued_on).toLocaleDateString('en-GB')}
                </td>
                <td className="px-4 py-2.5">
                  <a href={`/v/${c.qr_token}`} target="_blank" rel="noreferrer"
                    className="text-xs text-ink/55 underline">
                    /v/{c.qr_token.slice(0, 10)}…
                  </a>
                </td>
                <td className="px-4 py-2.5 text-ink/60">{c.scan_count}</td>
                <td className="px-4 py-2.5">
                  <span className={`rounded px-2 py-0.5 text-xs ${
                    c.status === 'active' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
                  }`}>
                    {c.status}
                  </span>
                </td>
                <td className="px-4 py-2.5 text-right">
                  <button onClick={() => toggleRevoke(c)} disabled={busy === c.id}
                    className="text-xs text-ink/55 underline disabled:opacity-40">
                    {c.status === 'active' ? 'Revoke' : 'Restore'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Screen card previews ── */}
      <div className="no-print mt-8">
        <h2 className="text-xs font-medium tracking-[0.16em] text-ink/50">CARDS</h2>
        <div className="mt-3 flex flex-wrap gap-5">
          {certificates.map((c) => (
            <div key={c.id} className="overflow-hidden rounded-lg shadow-lg shadow-black/10">
              <CertificateCard
                scale={0.55}
                qrDataUrl={qrs[c.id]}
                data={{ ...batch, report_no: c.report_no, pin: c.pin, issued_on: c.issued_on }}
              />
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}
