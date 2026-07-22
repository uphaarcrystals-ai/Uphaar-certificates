/**
 * Client-side image compression, run before anything reaches Supabase storage.
 *
 * Photos go out as JPEG. Logos keep their alpha channel — a retailer logo sits
 * on the dark header strip, and flattening it onto white would put a white tile
 * behind it — so they go out as WebP, which supports transparency and is far
 * smaller than the PNG most logos arrive as.
 */

async function load(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file)
  try {
    return await new Promise((resolve, reject) => {
      const img = new Image()
      img.onload = () => resolve(img)
      img.onerror = () => reject(new Error('Could not read that image'))
      img.src = url
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

function encode(canvas: HTMLCanvasElement, type: string, quality: number) {
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Could not encode image'))),
      type,
      quality
    )
  )
}

/**
 * Fits the image inside `max` (keeping aspect ratio, never upscaling) and
 * re-encodes it as WebP with the alpha channel intact.
 */
export async function compressLogo(file: File, max = 256, quality = 0.85) {
  const img = await load(file)

  const scale = Math.min(1, max / Math.max(img.width, img.height))
  const w = Math.max(1, Math.round(img.width * scale))
  const h = Math.max(1, Math.round(img.height * scale))

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')!
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(img, 0, 0, w, h) // no fillRect — transparency is preserved

  const webp = await encode(canvas, 'image/webp', quality)

  // Only keep the re-encode if it actually helped.
  return webp.size < file.size
    ? new File([webp], 'logo.webp', { type: 'image/webp' })
    : file
}
