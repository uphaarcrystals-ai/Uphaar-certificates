'use client'

import { useCallback, useState } from 'react'
import Cropper, { type Area } from 'react-easy-crop'

/** Output size of the cropped gem image (square, matches the card slot at 4×). */
const OUTPUT = 600

async function cropToBlob(src: string, area: Area): Promise<Blob> {
  const image = await new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })

  const canvas = document.createElement('canvas')
  canvas.width = OUTPUT
  canvas.height = OUTPUT
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, OUTPUT, OUTPUT)
  ctx.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    OUTPUT,
    OUTPUT
  )

  // 0.82 is visually indistinguishable from 0.92 on a 600 px gem photo but
  // roughly halves the file, and this image is stored once per product.
  return new Promise((resolve) =>
    canvas.toBlob((b) => resolve(b!), 'image/jpeg', 0.82)
  )
}

export function ImageCropper({
  src,
  onCropped,
  onCancel,
}: {
  src: string
  onCropped: (blob: Blob, previewUrl: string) => void
  onCancel: () => void
}) {
  const [crop, setCrop] = useState({ x: 0, y: 0 })
  const [zoom, setZoom] = useState(1)
  const [area, setArea] = useState<Area | null>(null)
  const [busy, setBusy] = useState(false)

  const onCropComplete = useCallback((_: Area, pixels: Area) => setArea(pixels), [])

  async function confirm() {
    if (!area) return
    setBusy(true)
    const blob = await cropToBlob(src, area)
    onCropped(blob, URL.createObjectURL(blob))
    setBusy(false)
  }

  return (
    <div>
      <div className="relative h-[340px] w-full overflow-hidden rounded-lg bg-ink">
        <Cropper
          image={src}
          crop={crop}
          zoom={zoom}
          aspect={1}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={onCropComplete}
          showGrid
        />
      </div>

      <div className="mt-4 flex items-center gap-4">
        <span className="text-xs text-ink/60">Zoom</span>
        <input
          type="range"
          min={1}
          max={4}
          step={0.01}
          value={zoom}
          onChange={(e) => setZoom(Number(e.target.value))}
          className="flex-1 accent-gold"
        />
      </div>

      <div className="mt-5 flex gap-3">
        <button
          type="button"
          onClick={confirm}
          disabled={busy || !area}
          className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft disabled:opacity-50"
        >
          {busy ? 'Cropping…' : 'Use this crop'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-md border border-line px-5 py-2.5 text-sm transition hover:bg-paper"
        >
          Choose another image
        </button>
      </div>
    </div>
  )
}
