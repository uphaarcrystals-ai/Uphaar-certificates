'use client'

import { useRef, useState } from 'react'
import { CertificateCard, type CardData } from './CertificateCard'
import { downloadCardsPdf, printCardsPdf } from '@/lib/cards-pdf'

export type PdfItem = {
  id: string
  data: CardData
  qrDataUrl?: string | null
}

/**
 * Both actions produce the SAME PDF — one saves it, the other sends it to the
 * printer. Printing the generated PDF instead of the page's HTML is what keeps
 * the 85 × 55 mm layout intact.
 *
 * The cards are rendered once, off-screen, at their natural 850 × 550 px size
 * so the rasteriser has full detail. They must stay laid out — `display: none`
 * would give html-to-image nothing to measure — so they are parked off-canvas.
 */
export function CardsPdfActions({
  items,
  filename,
  disabled,
}: {
  items: PdfItem[]
  filename: string
  disabled?: boolean
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState<'print' | 'download' | null>(null)
  const [done, setDone] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const total = items.length

  async function run(mode: 'print' | 'download') {
    if (!hostRef.current) return
    setBusy(mode)
    setError(null)
    setDone(0)
    try {
      const nodes = Array.from(
        hostRef.current.querySelectorAll<HTMLElement>('[data-pdf-card]')
      )
      const onProgress = (n: number) => setDone(n)
      if (mode === 'download') {
        await downloadCardsPdf(nodes, filename, onProgress)
      } else {
        await printCardsPdf(nodes, onProgress)
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not build the PDF')
    } finally {
      setBusy(null)
      setDone(0)
    }
  }

  const label = (mode: 'print' | 'download', idle: string) =>
    busy === mode ? `Building… ${done}/${total}` : idle

  return (
    <>
      <button
        onClick={() => run('download')}
        disabled={disabled || busy !== null || total === 0}
        className="rounded-md border border-line bg-white px-5 py-2.5 text-sm transition hover:bg-paper disabled:opacity-40"
      >
        {label('download', `Download PDF (${total})`)}
      </button>

      <button
        onClick={() => run('print')}
        disabled={disabled || busy !== null || total === 0}
        className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft disabled:opacity-40"
      >
        {label('print', `Print ${total} card${total !== 1 ? 's' : ''}`)}
      </button>

      {error && <span className="text-xs text-red-600">{error}</span>}

      {/* Off-screen full-size render source for the rasteriser. */}
      <div
        ref={hostRef}
        aria-hidden
        className="no-print"
        style={{
          position: 'fixed',
          left: '-100000px',
          top: 0,
          pointerEvents: 'none',
          zIndex: -1,
        }}
      >
        {items.map((it) => (
          <div key={it.id} data-pdf-card>
            <CertificateCard scale={1} qrDataUrl={it.qrDataUrl} data={it.data} />
          </div>
        ))}
      </div>
    </>
  )
}
