import { jsPDF } from 'jspdf'
import { toPng } from 'html-to-image'

/**
 * A4 sheet layout, in millimetres. Everything is derived from these numbers,
 * so changing the card size only needs an edit here.
 *
 *   width  : 2 × 85 + 6  = 176 mm  ->  (210 - 176) / 2 = 17 mm side margins
 *   height : 5 × 55 + 12 = 287 mm  ->  (297 - 287) / 2 =  5 mm top/bottom
 */
export const SHEET = {
  pageW: 210,
  pageH: 297,
  cardW: 85,
  cardH: 55,
  cols: 2,
  rows: 5,
  colGap: 6,
  rowGap: 3,
} as const

export const CARDS_PER_SHEET = SHEET.cols * SHEET.rows

const gridW = SHEET.cols * SHEET.cardW + (SHEET.cols - 1) * SHEET.colGap
const gridH = SHEET.rows * SHEET.cardH + (SHEET.rows - 1) * SHEET.rowGap
const marginX = (SHEET.pageW - gridW) / 2
const marginY = (SHEET.pageH - gridH) / 2

/** How many cards are rasterised at once. */
const CONCURRENCY = 4

/**
 * Raster resolution, as a multiple of the 850 px design width.
 *
 *   1.5 -> 1275 px across 85 mm = 381 dpi
 *
 * 300 dpi is the standard for card stock, so this keeps a comfortable margin
 * while cutting the pixels the browser has to lay out, paint and encode by
 * ~44% against the old 2.0. Measured PNG encode alone: 25 ms/card at 2.0
 * versus 20 ms at 1.5, and the rasterisation it feeds is the larger cost.
 */
const PIXEL_RATIO = 1.5

type Progress = (done: number, total: number) => void

/**
 * Fetches a remote image once and returns it as a data URL.
 *
 * Cards in a batch share the same gem photo and retailer logo. Left as remote
 * URLs, html-to-image re-fetches and re-encodes them for EVERY card — 100
 * downloads for a 50-card batch of one product. Inlining up front makes it 2.
 */
export async function toDataUrl(url: string): Promise<string> {
  const res = await fetch(url, { mode: 'cors' })
  if (!res.ok) throw new Error(`Could not load image (${res.status})`)
  const blob = await res.blob()
  return new Promise((resolve, reject) => {
    const fr = new FileReader()
    fr.onload = () => resolve(fr.result as string)
    fr.onerror = () => reject(new Error('Could not read image'))
    fr.readAsDataURL(blob)
  })
}

/** Resolves several URLs to data URLs, once each, ignoring failures. */
export async function inlineImageMap(urls: (string | null | undefined)[]) {
  const unique = [...new Set(urls.filter((u): u is string => !!u))]
  const pairs = await Promise.all(
    unique.map(async (u) => {
      try {
        return [u, await toDataUrl(u)] as const
      } catch {
        return [u, u] as const // fall back to the remote URL
      }
    })
  )
  return Object.fromEntries(pairs) as Record<string, string>
}

/**
 * Rasterises each card node to a PNG data URL.
 *
 * PNG, not JPEG. The card is mostly flat fills, thin rules and text, which PNG
 * compresses far better than JPEG can: measured at 1700 px, one card is ~138 KB
 * as PNG against ~480 KB as JPEG q0.92. The security-weave widens that gap
 * rather than closing it, because the fine diagonal lines are exactly what JPEG
 * spends bits on.
 *
 * `skipFonts` is safe here — the card uses only Georgia / system-ui / monospace,
 * so there is nothing to embed, and skipping it avoids walking every stylesheet
 * and attempting font downloads per card. `cacheBust` is deliberately NOT set:
 * it would defeat the browser cache on every image.
 */
export async function rasteriseCards(
  nodes: HTMLElement[],
  onProgress?: Progress
): Promise<string[]> {
  const out = new Array<string>(nodes.length)
  let next = 0
  let done = 0

  async function worker() {
    for (;;) {
      const i = next++
      if (i >= nodes.length) return
      out[i] = await toPng(nodes[i], {
        pixelRatio: PIXEL_RATIO,
        skipFonts: true,
        backgroundColor: '#ffffff',
      })
      onProgress?.(++done, nodes.length)
    }
  }

  await Promise.all(
    Array.from({ length: Math.min(CONCURRENCY, nodes.length) }, worker)
  )
  return out
}

/**
 * Lays the rasterised cards onto A4 pages at exact mm positions.
 *
 * The geometry lives in the PDF rather than in print CSS, so the browser's
 * print pipeline — which rescales whenever it decides the document overflows —
 * never gets a say. This step is cheap; rasterising is the expensive part, so
 * callers cache the images and re-assemble per action.
 */
export function assemblePdf(images: string[]) {
  const pdf = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: 'portrait',
    // The PNG payload is already deflate-compressed. Running zlib over the
    // whole document again costs real time and saves essentially nothing.
    compress: false,
  })

  images.forEach((img, i) => {
    const slot = i % CARDS_PER_SHEET
    if (i > 0 && slot === 0) pdf.addPage()

    const col = slot % SHEET.cols
    const row = Math.floor(slot / SHEET.cols)
    const x = marginX + col * (SHEET.cardW + SHEET.colGap)
    const y = marginY + row * (SHEET.cardH + SHEET.rowGap)

    pdf.addImage(img, 'PNG', x, y, SHEET.cardW, SHEET.cardH, undefined, 'FAST')
  })

  return pdf
}

export function savePdf(images: string[], filename: string) {
  assemblePdf(images).save(filename)
}

/**
 * Builds the print-ready file and returns a blob URL for it.
 *
 * Assembling the pages is not free, so callers do this in the background and
 * hand the finished URL to `openPrintDialog` on click.
 *
 * `autoPrint()` writes an OpenAction into the file, which is what makes the
 * viewer raise the print dialog by itself.
 */
export function buildPrintUrl(images: string[]) {
  const pdf = assemblePdf(images)
  pdf.autoPrint()
  return URL.createObjectURL(pdf.output('blob'))
}

/**
 * Points a hidden iframe at an already-built PDF, which prints the generated
 * file rather than the page's HTML — that is what keeps the 85 × 55 mm layout
 * intact. The iframe must stay in the layout; `display: none` stops the PDF
 * viewer rendering at all.
 */
export function openPrintDialog(url: string) {
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText =
    'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0;'
  frame.src = url
  document.body.appendChild(frame)

  // The dialog is modal and reports nothing back, so the frame is left in
  // place well past any realistic interaction with it.
  window.setTimeout(() => frame.remove(), 120_000)
}

/** Convenience path for callers with no pre-built URL. */
export function printPdf(images: string[]) {
  openPrintDialog(buildPrintUrl(images))
}
