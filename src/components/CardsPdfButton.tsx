'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { CertificateCard, type CardData } from './CertificateCard'
import {
  inlineImageMap,
  rasteriseCards,
  savePdf,
  buildPrintUrl,
  openPrintDialog,
} from '@/lib/cards-pdf'

export type PdfItem = {
  id: string
  data: CardData
  qrDataUrl?: string | null
}

type Cache = { key: string; images: string[]; printUrl: string }

/**
 * Download and Print both produce the same PDF; printing the generated file
 * rather than the page's HTML is what keeps the 85 × 55 mm layout intact.
 *
 * Rasterising the cards is the slow part, so it runs in the background as soon
 * as the cards are ready and the result is cached. By the time the admin
 * clicks, there is usually nothing left to do but assemble the pages.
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
  const cacheRef = useRef<Cache | null>(null)
  const runningRef = useRef<Promise<Cache> | null>(null)

  const [busy, setBusy] = useState<'print' | 'download' | null>(null)
  const [done, setDone] = useState(0)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const total = items.length

  // Identity of the current card set — invalidates the cache when it changes.
  const key = useMemo(
    () => items.map((i) => `${i.id}:${i.qrDataUrl ? 1 : 0}`).join('|'),
    [items]
  )

  /**
   * Remote gem photos / logos swapped for data URLs so html-to-image never has
   * to fetch anything per card.
   *
   * Stored with the key they belong to, so "are these inlined yet" is derived
   * rather than tracked in a second state that has to be reset in step.
   */
  const [inlinedImages, setInlinedImages] = useState<{
    key: string
    map: Record<string, string>
  }>({ key: '', map: {} })

  const inlined = inlinedImages.key === key
  const imageMap = inlined ? inlinedImages.map : {}

  useEffect(() => {
    if (!items.length) return
    let cancelled = false
    inlineImageMap(items.flatMap((i) => [i.data.image_url, i.data.issued_via_logo]))
      .then((map) => !cancelled && setInlinedImages({ key, map }))
      // Fall back to the remote URLs rather than blocking the render.
      .catch(() => !cancelled && setInlinedImages({ key, map: {} }))
    return () => {
      cancelled = true
    }
  }, [key, items])

  /**
   * Rasterises the cards AND assembles the print file, caching both. Assembly
   * is a real cost at 10+ cards, so doing it here rather than on click is what
   * makes Print feel instant.
   */
  const prepare = useCallback(async (): Promise<Cache> => {
    if (cacheRef.current?.key === key) return cacheRef.current
    if (runningRef.current) return runningRef.current

    const job = (async () => {
      const nodes = Array.from(
        hostRef.current?.querySelectorAll<HTMLElement>('[data-pdf-card]') ?? []
      )
      const images = await rasteriseCards(nodes, (n) => setDone(n))
      const printUrl = buildPrintUrl(images)

      // Release the previous run's blob before replacing it.
      if (cacheRef.current) URL.revokeObjectURL(cacheRef.current.printUrl)
      const next = { key, images, printUrl }
      cacheRef.current = next
      return next
    })()

    runningRef.current = job
    try {
      return await job
    } finally {
      runningRef.current = null
    }
  }, [key])

  // Drop the blob when the component goes away.
  useEffect(
    () => () => {
      if (cacheRef.current) URL.revokeObjectURL(cacheRef.current.printUrl)
    },
    []
  )

  /**
   * Pre-render ahead of the click.
   *
   * Started on the next tick rather than requestIdleCallback: this is the whole
   * point of the screen, and waiting for idle meant a click that landed early
   * still paid the full cost. rasteriseCards awaits between every card, so the
   * UI keeps responding while it runs.
   */
  useEffect(() => {
    setReady(cacheRef.current?.key === key)
    if (!inlined || !total || disabled || cacheRef.current?.key === key) return

    let cancelled = false
    const timer = window.setTimeout(() => {
      if (cancelled) return
      prepare()
        .then(() => !cancelled && setReady(true))
        .catch(() => {
          /* surfaced on click instead */
        })
        .finally(() => !cancelled && setDone(0))
    }, 0)

    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [key, inlined, total, disabled, prepare])

  async function run(mode: 'print' | 'download') {
    setBusy(mode)
    setError(null)
    try {
      const cache = await prepare()
      if (mode === 'download') savePdf(cache.images, filename)
      else openPrintDialog(cache.printUrl)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not build the PDF')
    } finally {
      setBusy(null)
      setDone(0)
    }
  }

  const label = (mode: 'print' | 'download', idle: string) =>
    busy === mode ? (done ? `Building… ${done}/${total}` : 'Building…') : idle

  const blocked = disabled || busy !== null || total === 0

  return (
    <>
      <button
        onClick={() => run('download')}
        disabled={blocked}
        className="rounded-md border border-line bg-white px-5 py-2.5 text-sm transition hover:bg-paper disabled:opacity-40"
      >
        {label('download', `Download PDF (${total})`)}
      </button>

      <button
        onClick={() => run('print')}
        disabled={blocked}
        className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft disabled:opacity-40"
      >
        {label('print', `Print ${total} card${total !== 1 ? 's' : ''}`)}
      </button>

      {!busy && total > 0 && (
        <span className="text-xs text-ink/45">
          {ready ? 'Ready to print' : 'Preparing…'}
        </span>
      )}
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
            <CertificateCard
              scale={1}
              qrDataUrl={it.qrDataUrl}
              data={{
                ...it.data,
                image_url: it.data.image_url
                  ? (imageMap[it.data.image_url] ?? it.data.image_url)
                  : it.data.image_url,
                issued_via_logo: it.data.issued_via_logo
                  ? (imageMap[it.data.issued_via_logo] ??
                    it.data.issued_via_logo)
                  : it.data.issued_via_logo,
              }}
            />
          </div>
        ))}
      </div>
    </>
  )
}
