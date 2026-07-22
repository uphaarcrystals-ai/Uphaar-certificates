import { jsPDF } from 'jspdf'
import { toPng } from 'html-to-image'

/**
 * A4 sheet layout, in millimetres. Everything is derived from these five
 * numbers, so changing the card size only needs an edit here.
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

/**
 * Rasterises each card node and places it on an A4 page at an exact mm
 * position.
 *
 * The geometry lives in the PDF itself rather than in print CSS, so the
 * browser's print pipeline — which silently shrink-to-fits whenever it thinks
 * the document overflows — is out of the loop entirely. What is measured here
 * is what comes out of the printer.
 *
 * `toPng` is used over html2canvas because Tailwind v4 emits
 * `color-mix(in oklab, …)` for every `/opacity` modifier, which html2canvas
 * cannot parse; html-to-image renders through the browser's own engine.
 */
async function renderCardsPdf(
  nodes: HTMLElement[],
  onProgress?: (done: number, total: number) => void
) {
  const pdf = new jsPDF({
    unit: 'mm',
    format: 'a4',
    orientation: 'portrait',
    compress: true,
  })

  for (let i = 0; i < nodes.length; i++) {
    const slot = i % CARDS_PER_SHEET
    if (i > 0 && slot === 0) pdf.addPage()

    const col = slot % SHEET.cols
    const row = Math.floor(slot / SHEET.cols)
    const x = marginX + col * (SHEET.cardW + SHEET.colGap)
    const y = marginY + row * (SHEET.cardH + SHEET.rowGap)

    // pixelRatio 2 on an 850 px card => 1700 px across 85 mm ≈ 500 dpi.
    const dataUrl = await toPng(nodes[i], {
      pixelRatio: 2,
      cacheBust: true,
      backgroundColor: '#ffffff',
    })

    pdf.addImage(dataUrl, 'PNG', x, y, SHEET.cardW, SHEET.cardH, undefined, 'FAST')
    onProgress?.(i + 1, nodes.length)
  }

  return pdf
}

/** Builds the sheet and saves it to disk. */
export async function downloadCardsPdf(
  nodes: HTMLElement[],
  filename: string,
  onProgress?: (done: number, total: number) => void
) {
  const pdf = await renderCardsPdf(nodes, onProgress)
  pdf.save(filename)
}

/**
 * Builds the same PDF and sends THAT to the printer, rather than letting the
 * browser print the page's HTML.
 *
 * Printing the PDF is what preserves the layout: the page geometry is baked
 * into the file, so the browser's HTML print pipeline — which rescales
 * whenever it decides the document overflows — never gets a say.
 *
 * `autoPrint()` writes an OpenAction into the PDF, so the viewer embedded in
 * the hidden iframe raises the print dialog as soon as it loads. The iframe
 * needs to stay in the layout (not `display: none`) or the viewer will not
 * render at all.
 */
export async function printCardsPdf(
  nodes: HTMLElement[],
  onProgress?: (done: number, total: number) => void
) {
  const pdf = await renderCardsPdf(nodes, onProgress)
  pdf.autoPrint()

  const url = URL.createObjectURL(pdf.output('blob'))
  const frame = document.createElement('iframe')
  frame.setAttribute('aria-hidden', 'true')
  frame.style.cssText =
    'position:fixed;right:0;bottom:0;width:1px;height:1px;opacity:0;border:0;'
  frame.src = url
  document.body.appendChild(frame)

  // The print dialog is modal and gives no completion signal, so the blob is
  // held until well after any realistic interaction with it.
  window.setTimeout(() => {
    URL.revokeObjectURL(url)
    frame.remove()
  }, 120_000)
}
