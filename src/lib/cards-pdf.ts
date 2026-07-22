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
        pixelRatio: 2, // 850 px card -> 1700 px across 85 mm ≈ 500 dpi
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
    compress: true,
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
 * Sends the generated PDF to the printer instead of printing the page's HTML,
 * which is what keeps the 85 × 55 mm layout intact.
 *
 * `autoPrint()` writes an OpenAction into the file so the viewer in the hidden
 * iframe raises the print dialog on load. The iframe must stay in the layout —
 * `display: none` stops the viewer rendering at all.
 */
export function printPdf(images: string[]) {
  const pdf = assemblePdf(images)
  pdf.autoPrint()

  const url = URL.createObjectURL(pdf.output('blob'))
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText =
    'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0;'
  frame.src = url
  document.body.appendChild(frame)

  // The print dialog is modal and reports nothing back, so the blob is held
  // well past any realistic interaction with it.
  window.setTimeout(() => {
    URL.revokeObjectURL(url)
    frame.remove()
  }, 120_000)
}
