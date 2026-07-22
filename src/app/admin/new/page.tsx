'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import QRCode from 'qrcode'
import { createBatch, listCrystals, uploadGemImage, uploadShopLogo } from '@/app/admin/actions'
import { CrystalCombobox } from '@/components/CrystalCombobox'
import { ImageCropper } from '@/components/ImageCropper'
import { CertificateCard } from '@/components/CertificateCard'
import { compressLogo } from '@/lib/compress-image'
import { usePrintCart } from '@/lib/print-cart'
import { COMMENT_TYPES, SHAPE_CUTS, type Crystal } from '@/lib/types'

type Form = {
  crystal_id: string | null
  crystal_name: string
  indian_name: string
  identification: string
  colour: string
  shape_cut: string
  beads: string
  weight_ct: string
  dimension: string
  ri: string
  sg: string
  hardness: string
  inclusions: string
  comment_type: string
  remark: string
  issued_via_name: string
}

const EMPTY: Form = {
  crystal_id: null,
  crystal_name: '',
  indian_name: '',
  identification: '',
  colour: '',
  shape_cut: 'Beads',
  // Most pieces the lab certifies are 24-bead bracelets; still editable.
  beads: '24',
  weight_ct: '',
  dimension: '',
  ri: '',
  sg: '',
  hardness: '',
  inclusions: 'Natural Inclusions',
  comment_type: 'Natural',
  remark: 'Observation confirmed natural formation',
  issued_via_name: '',
}

/**
 * A stone queued for this session but NOT yet written to the database.
 *
 * Certificates are minted with permanent report numbers, so a typo caught on
 * the second stone would otherwise mean editing an already-issued batch.
 * Drafts stay client-side until "Generate all", which is the single point where
 * anything is committed.
 *
 * Blobs cannot be serialised to localStorage, so these live in memory only —
 * hence the unload guard below.
 */
type Draft = {
  id: string
  form: Form
  copies: number
  croppedBlob: Blob | null
  previewUrl: string | null
  shopLogoFile: File | null
  shopLogoPreviewUrl: string | null
}

export default function NewCertificatePage() {
  const router = useRouter()

  const [step, setStep] = useState(1)
  const [crystals, setCrystals] = useState<Crystal[]>([])
  const [form, setForm] = useState<Form>(EMPTY)

  const [rawSrc, setRawSrc] = useState<string | null>(null)
  const [croppedBlob, setCroppedBlob] = useState<Blob | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  const [copies, setCopies] = useState(1)
  const [qrPreview, setQrPreview] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const [shopLogoFile, setShopLogoFile] = useState<File | null>(null)
  const [shopLogoPreviewUrl, setShopLogoPreviewUrl] = useState<string | null>(null)
  const shopLogoRef = useRef<HTMLInputElement>(null)
  // Same logo file across several stones uploads once, not once per batch.
  const uploadedLogos = useRef(new Map<File, string>())

  const [libraryError, setLibraryError] = useState<string | null>(null)

  const [drafts, setDrafts] = useState<Draft[]>([])
  const [editingId, setEditingId] = useState<string | null>(null)
  const [progress, setProgress] = useState<string | null>(null)

  const { add: addToCart } = usePrintCart()

  // Drafts are in-memory only; a refresh would silently lose the queue.
  useEffect(() => {
    if (!drafts.length) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [drafts.length])

  useEffect(() => {
    listCrystals()
      .then((data) => setCrystals(data as Crystal[]))
      .catch((e) =>
        setLibraryError(e instanceof Error ? e.message : 'Could not load crystals')
      )
  }, [])

  // Sample QR just so the preview looks like the real card.
  useEffect(() => {
    QRCode.toDataURL('https://realgemstestinglab.in/v/preview', {
      margin: 0,
      width: 300,
      color: { dark: '#0b1b2b', light: '#ffffff' },
    }).then(setQrPreview)
  }, [])

  const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }))

  /** Picking a crystal fills R.I. / S.G. / hardness / colour — all still editable. */
  function pickCrystal(c: Crystal) {
    set({
      crystal_id: c.id,
      crystal_name: c.name,
      indian_name: c.indian_name ?? '',
      ri: c.ri ?? '',
      sg: c.sg ?? '',
      hardness: c.hardness ?? '',
      colour: c.default_colour ?? '',
      shape_cut: c.default_shape ?? 'Beads',
    })
  }

  function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    setCroppedBlob(null)
    setPreviewUrl(null)
    setRawSrc(URL.createObjectURL(file))
  }

  const identification =
    form.identification ||
    [form.comment_type, form.crystal_name].filter(Boolean).join(' ')

  async function onShopLogoFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    // Compress on pick, not on upload, so the preview is what actually ships.
    const slim = await compressLogo(file).catch(() => file)
    setShopLogoFile(slim)
    setShopLogoPreviewUrl(URL.createObjectURL(slim))
  }

  const canQueue = form.crystal_name.trim().length > 0

  /** Queues the stone on screen. Nothing is written to the database here. */
  function queueStone() {
    if (!canQueue) return
    const draft: Draft = {
      id: editingId ?? crypto.randomUUID(),
      form: { ...form },
      copies,
      croppedBlob,
      previewUrl,
      shopLogoFile,
      shopLogoPreviewUrl,
    }

    setDrafts((list) =>
      editingId ? list.map((d) => (d.id === editingId ? draft : d)) : [...list, draft]
    )
    setEditingId(null)
    resetForNextStone()
  }

  /** Pulls a queued stone back into the form for correction. */
  function editDraft(id: string) {
    const d = drafts.find((x) => x.id === id)
    if (!d) return

    // Hand the blobs back to the form; the draft keeps its slot until re-saved.
    setForm(d.form)
    setCopies(d.copies)
    setCroppedBlob(d.croppedBlob)
    setPreviewUrl(d.previewUrl)
    setRawSrc(null)
    setShopLogoFile(d.shopLogoFile)
    setShopLogoPreviewUrl(d.shopLogoPreviewUrl)
    setEditingId(id)
    setStep(2)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function removeDraft(id: string) {
    setDrafts((list) => list.filter((d) => d.id !== id))
    if (editingId === id) {
      setEditingId(null)
      resetForNextStone()
    }
  }

  /** Uploads a draft's images, reusing an already-uploaded logo where possible. */
  async function uploadFor(d: Draft) {
    let image_url: string | null = null
    if (d.croppedBlob) {
      const fd = new FormData()
      fd.append('file', d.croppedBlob, 'gem.jpg')
      image_url = await uploadGemImage(fd)
    }

    let issued_via_logo = ''
    if (d.shopLogoFile) {
      const cached = uploadedLogos.current.get(d.shopLogoFile)
      if (cached) {
        issued_via_logo = cached
      } else {
        const fd = new FormData()
        fd.append('file', d.shopLogoFile, d.shopLogoFile.name)
        issued_via_logo = await uploadShopLogo(fd)
        uploadedLogos.current.set(d.shopLogoFile, issued_via_logo)
      }
    }

    return { image_url, issued_via_logo }
  }

  /**
   * The only place anything is committed. Every queued stone (plus whatever is
   * currently in the form, if it is complete) becomes a batch, and all the new
   * cards go into the print cart together.
   */
  async function generateAll() {
    const pending = [...drafts]
    if (canQueue) {
      pending.push({
        id: editingId ?? 'current',
        form: { ...form },
        copies,
        croppedBlob,
        previewUrl,
        shopLogoFile,
        shopLogoPreviewUrl,
      })
    }
    if (!pending.length) return

    setBusy(true)
    setError(null)
    const created: string[] = []
    let lastBatchId = ''

    try {
      for (const [i, d] of pending.entries()) {
        const name =
          d.form.identification ||
          [d.form.comment_type, d.form.crystal_name].filter(Boolean).join(' ')
        setProgress(`Saving ${i + 1} of ${pending.length} — ${name}`)

        const { image_url, issued_via_logo } = await uploadFor(d)
        const { batchId, certificateIds } = await createBatch(
          { ...d.form, identification: name, issued_via_logo },
          image_url,
          d.copies
        )
        created.push(...certificateIds)
        lastBatchId = batchId
      }

      addToCart(created)
      setDrafts([])
      router.push(pending.length === 1 ? `/admin/batches/${lastBatchId}` : '/admin/print')
    } catch (e) {
      setError(
        `${e instanceof Error ? e.message : 'Something went wrong'}${
          created.length ? ` — ${created.length} card(s) were already created.` : ''
        }`
      )
      setBusy(false)
      setProgress(null)
    }
  }

  /**
   * Clears the stone-specific fields but keeps the retailer and the copy count,
   * which are usually the same across a run of certificates.
   */
  function resetForNextStone() {
    setForm((f) => ({
      ...EMPTY,
      issued_via_name: f.issued_via_name,
    }))

    // rawSrc is what the cropper renders from — leaving it set re-opens the
    // previous stone's photo on the upload step. previewUrl is NOT revoked:
    // the queued draft still uses it for its thumbnail.
    if (rawSrc) URL.revokeObjectURL(rawSrc)
    setRawSrc(null)
    setCroppedBlob(null)
    setPreviewUrl(null)

    // Without this, re-picking the SAME file fires no change event.
    if (fileRef.current) fileRef.current.value = ''

    setStep(1)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <div>
      <h1 className="font-display text-2xl">New certificate</h1>
      <Steps step={step} />

      {drafts.length > 0 && (
        <div className="mt-4 rounded-xl border border-gold/40 bg-gold/5 p-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xs font-medium tracking-[0.16em] text-ink/60">
              STONES IN THIS RUN — {drafts.length} stone
              {drafts.length !== 1 ? 's' : ''} ·{' '}
              {drafts.reduce((n, d) => n + d.copies, 0)} card
              {drafts.reduce((n, d) => n + d.copies, 0) !== 1 ? 's' : ''}
            </h2>
            <span className="text-xs text-ink/45">
              Nothing is saved until you press Generate all
            </span>
          </div>

          <ul className="mt-3 flex flex-wrap gap-2">
            {drafts.map((d) => {
              const name =
                d.form.identification ||
                [d.form.comment_type, d.form.crystal_name].filter(Boolean).join(' ')
              const active = editingId === d.id
              return (
                <li
                  key={d.id}
                  className={`flex items-center gap-3 rounded-lg border bg-white px-3 py-2 ${
                    active ? 'border-gold ring-2 ring-gold/25' : 'border-line'
                  }`}
                >
                  {d.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={d.previewUrl} alt="" className="h-9 w-9 rounded object-cover" />
                  ) : (
                    <div className="h-9 w-9 rounded bg-line" />
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{name}</div>
                    <div className="text-xs text-ink/50">{d.copies} cards</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => editDraft(d.id)}
                    className="rounded border border-line px-2 py-1 text-xs transition hover:bg-paper"
                  >
                    {active ? 'Editing…' : 'Edit'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeDraft(d.id)}
                    title="Remove from run"
                    className="text-sm text-ink/35 transition hover:text-red-600"
                  >
                    ×
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="mt-7 grid gap-8 lg:grid-cols-[minmax(0,1fr)_460px]">
        <div className="rounded-xl border border-line bg-white p-6">
          {/* ------------------------------------------------ step 1: image */}
          {step === 1 && (
            <section>
              <h2 className="font-display text-lg">1 · Gem photograph</h2>
              <p className="mt-1 text-sm text-ink/55">
                Upload a photo of the piece, then crop it square.
              </p>

              {!rawSrc && (
                <div
                  onClick={() => fileRef.current?.click()}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault()
                    const file = e.dataTransfer.files?.[0]
                    if (file) setRawSrc(URL.createObjectURL(file))
                  }}
                  className="mt-5 cursor-pointer rounded-lg border-2 border-dashed border-line py-16 text-center transition hover:border-gold hover:bg-paper"
                >
                  <p className="text-sm font-medium">Drop an image here</p>
                  <p className="mt-1 text-xs text-ink/50">or click to browse</p>
                </div>
              )}
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                hidden
                onChange={onFile}
              />

              {rawSrc && !croppedBlob && (
                <div className="mt-5">
                  <ImageCropper
                    src={rawSrc}
                    onCropped={(blob, url) => {
                      setCroppedBlob(blob)
                      setPreviewUrl(url)
                    }}
                    onCancel={() => {
                      setRawSrc(null)
                      fileRef.current?.click()
                    }}
                  />
                </div>
              )}

              {previewUrl && (
                <div className="mt-5 flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt="Cropped gem"
                    className="h-28 w-28 rounded-md border border-line object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setCroppedBlob(null)
                      setPreviewUrl(null)
                    }}
                    className="text-sm text-ink/60 underline"
                  >
                    Re-crop
                  </button>
                </div>
              )}

              <Nav
                onNext={() => setStep(2)}
                nextLabel="Gem details →"
                nextDisabled={!croppedBlob}
                hint={!croppedBlob ? 'Crop an image to continue' : undefined}
              />
            </section>
          )}

          {/* ---------------------------------------------- step 2: details */}
          {step === 2 && (
            <section>
              <h2 className="font-display text-lg">2 · Gem details &amp; copies</h2>
              <p className="mt-1 text-sm text-ink/55">
                Choosing a crystal fills in R.I., S.G. and hardness automatically.
              </p>

              {libraryError && (
                <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                  {libraryError} — check your Supabase settings and that
                  <code className="mx-1">seed-crystals.sql</code>
                  has been run. You can still type names manually.
                </p>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <Field label="Crystal name" className="sm:col-span-2">
                  <CrystalCombobox
                    crystals={crystals}
                    value={form.crystal_name}
                    onTextChange={(name) =>
                      set({ crystal_name: name, crystal_id: null })
                    }
                    onSelect={pickCrystal}
                  />
                </Field>

                <Field label="Indian name">
                  <input
                    value={form.indian_name}
                    onChange={(e) => set({ indian_name: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Colour">
                  <input
                    value={form.colour}
                    onChange={(e) => set({ colour: e.target.value })}
                    className={inputCls}
                  />
                </Field>

                <Field label="Shape & cut">
                  <select
                    value={form.shape_cut}
                    onChange={(e) => set({ shape_cut: e.target.value })}
                    className={inputCls}
                  >
                    {SHAPE_CUTS.map((s) => (
                      <option key={s}>{s}</option>
                    ))}
                  </select>
                </Field>
                <Field label="No. of beads">
                  <input
                    value={form.beads}
                    onChange={(e) => set({ beads: e.target.value })}
                    placeholder="24"
                    className={inputCls}
                  />
                </Field>

                <Field label="Weight">
                  <input
                    value={form.weight_ct}
                    onChange={(e) => set({ weight_ct: e.target.value })}
                    placeholder="89.35 CT"
                    className={inputCls}
                  />
                </Field>
                <Field label="Dimension">
                  <input
                    value={form.dimension}
                    onChange={(e) => set({ dimension: e.target.value })}
                    placeholder="8.50 × 8.00 mm (approx)"
                    className={inputCls}
                  />
                </Field>

                <Field label="R.I." hint="auto">
                  <input
                    value={form.ri}
                    onChange={(e) => set({ ri: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="S.G." hint="auto">
                  <input
                    value={form.sg}
                    onChange={(e) => set({ sg: e.target.value })}
                    className={inputCls}
                  />
                </Field>

                <Field label="Hardness" hint="auto">
                  <input
                    value={form.hardness}
                    onChange={(e) => set({ hardness: e.target.value })}
                    className={inputCls}
                  />
                </Field>
                <Field label="Inclusions">
                  <input
                    value={form.inclusions}
                    onChange={(e) => set({ inclusions: e.target.value })}
                    className={inputCls}
                  />
                </Field>

                <Field label="Comments">
                  <select
                    value={form.comment_type}
                    onChange={(e) => set({ comment_type: e.target.value })}
                    className={inputCls}
                  >
                    {COMMENT_TYPES.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </Field>
                <Field label="Remarks">
                  <input
                    value={form.remark}
                    onChange={(e) => set({ remark: e.target.value })}
                    className={inputCls}
                  />
                </Field>

                <Field
                  label="Identification line"
                  hint="shown in the gold banner"
                  className="sm:col-span-2"
                >
                  <input
                    value={form.identification}
                    onChange={(e) => set({ identification: e.target.value })}
                    placeholder={identification || 'NATURAL PYRITE (BRACELET)'}
                    className={inputCls}
                  />
                </Field>
              </div>

              {/* Issued via — optional */}
              <div className="mt-5 border-t border-line pt-5">
                <p className="mb-3 text-xs font-medium text-ink/50 tracking-wide">
                  ISSUED VIA (optional)
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Retailer / shop name">
                    <input
                      value={form.issued_via_name}
                      onChange={(e) => set({ issued_via_name: e.target.value })}
                      placeholder="e.g. Crystal Palace Gems"
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Shop logo" hint="optional">
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => shopLogoRef.current?.click()}
                        className="rounded-md border border-line bg-white px-3 py-2 text-sm text-ink/60 transition hover:border-gold hover:text-ink"
                      >
                        {shopLogoFile ? 'Change logo' : 'Upload logo'}
                      </button>
                      {shopLogoPreviewUrl && (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={shopLogoPreviewUrl}
                            alt="Shop logo"
                            className="h-8 w-8 rounded object-contain border border-line"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setShopLogoFile(null)
                              setShopLogoPreviewUrl(null)
                            }}
                            className="text-xs text-ink/50 underline"
                          >
                            Remove
                          </button>
                        </>
                      )}
                    </div>
                    <input
                      ref={shopLogoRef}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={onShopLogoFile}
                    />
                  </Field>
                </div>
              </div>

              {/* ------------------------------------------- copies */}
              <div className="mt-8 border-t border-line pt-6">
                <h3 className="font-display text-base">How many copies?</h3>
                <p className="mt-1 text-sm text-ink/55">
                  Every copy carries the same gem details but its own report
                  number, PIN and QR code.
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setCopies((n) => Math.max(1, n - 1))}
                    className="h-11 w-11 rounded-md border border-line text-lg transition hover:bg-paper"
                  >
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={500}
                    value={copies}
                    onChange={(e) =>
                      setCopies(Math.min(500, Math.max(1, Number(e.target.value) || 1)))
                    }
                    className="h-11 w-28 rounded-md border border-line text-center text-lg font-medium outline-none focus:border-gold"
                  />
                  <button
                    type="button"
                    onClick={() => setCopies((n) => Math.min(500, n + 1))}
                    className="h-11 w-11 rounded-md border border-line text-lg transition hover:bg-paper"
                  >
                    +
                  </button>

                  <div className="flex flex-wrap gap-2">
                    {[5, 10, 25, 50, 100].map((n) => (
                      <button
                        key={n}
                        type="button"
                        onClick={() => setCopies(n)}
                        className={`rounded-md border px-3 py-1.5 text-sm transition ${
                          copies === n
                            ? 'border-gold bg-gold/10 font-medium'
                            : 'border-line hover:bg-paper'
                        }`}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-5 rounded-lg bg-paper p-4 text-sm">
                  <div className="font-medium">{identification || '—'}</div>
                  <div className="mt-1 text-ink/60">
                    {copies} certificate{copies > 1 ? 's' : ''} · {copies} unique QR
                    code{copies > 1 ? 's' : ''} and PIN{copies > 1 ? 's' : ''}
                  </div>
                </div>
              </div>

              {error && (
                <p className="mt-4 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="mt-8 flex flex-wrap items-center gap-3 border-t border-line pt-5">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="rounded-md border border-line px-4 py-2.5 text-sm transition hover:bg-paper"
                >
                  ← Back
                </button>

                <button
                  type="button"
                  onClick={queueStone}
                  disabled={busy || !canQueue}
                  className="rounded-md border border-line bg-white px-4 py-2.5 text-sm font-medium transition hover:border-gold hover:bg-paper disabled:opacity-40"
                >
                  {editingId ? 'Save changes' : '+ Add stone to this run'}
                </button>

                <button
                  type="button"
                  onClick={generateAll}
                  disabled={busy || (!canQueue && drafts.length === 0)}
                  className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft disabled:opacity-40"
                >
                  {busy
                    ? (progress ?? 'Saving…')
                    : `Generate all (${drafts.length + (canQueue ? 1 : 0)} stone${
                        drafts.length + (canQueue ? 1 : 0) !== 1 ? 's' : ''
                      }, ${drafts.reduce((n, d) => n + d.copies, 0) + (canQueue ? copies : 0)} cards)`}
                </button>

                {!canQueue && drafts.length === 0 && (
                  <span className="text-xs text-ink/45">Crystal name is required</span>
                )}
                {!canQueue && drafts.length > 0 && (
                  <span className="text-xs text-ink/45">
                    Fill this stone in, or press Generate all to commit the {drafts.length} queued
                  </span>
                )}
              </div>
            </section>
          )}
        </div>

        {/* ------------------------------------------------------- preview */}
        <div className="lg:sticky lg:top-6 lg:self-start">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-xs font-medium tracking-[0.16em] text-ink/50">
              LIVE PREVIEW
            </h3>
            <span className="text-xs text-ink/40">sample QR &amp; number</span>
          </div>
          <div className="overflow-hidden rounded-lg shadow-xl shadow-black/10">
            <CertificateCard
              scale={0.53}
              qrDataUrl={qrPreview}
              data={{
                ...form,
                identification,
                image_url: previewUrl ?? undefined,
                issued_via_logo: shopLogoPreviewUrl ?? undefined,
                report_no: 'RGST-S50001',
                pin: '0000',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

const inputCls =
  'w-full rounded-md border border-line bg-white px-3 py-2 text-sm outline-none focus:border-gold focus:ring-2 focus:ring-gold/20'

function Field({
  label,
  hint,
  className = '',
  children,
}: {
  label: string
  hint?: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 flex items-center gap-2 text-xs font-medium tracking-wide text-ink/70">
        {label}
        {hint && (
          <span className="rounded bg-gold/15 px-1.5 py-0.5 text-[10px] font-normal text-gold">
            {hint}
          </span>
        )}
      </span>
      {children}
    </label>
  )
}

function Steps({ step }: { step: number }) {
  const labels = ['Photograph', 'Gem details & copies']
  return (
    <ol className="mt-4 flex items-center gap-2 text-sm">
      {labels.map((label, i) => {
        const n = i + 1
        const done = step > n
        const active = step === n
        return (
          <li key={label} className="flex items-center gap-2">
            <span
              className={`flex h-6 w-6 items-center justify-center rounded-full text-xs font-medium ${
                active
                  ? 'bg-ink text-white'
                  : done
                    ? 'bg-gold text-ink'
                    : 'bg-line text-ink/50'
              }`}
            >
              {done ? '✓' : n}
            </span>
            <span className={active ? 'font-medium' : 'text-ink/50'}>{label}</span>
            {n < labels.length && <span className="mx-1 text-ink/25">—</span>}
          </li>
        )
      })}
    </ol>
  )
}

function Nav({
  onBack,
  onNext,
  nextLabel,
  nextDisabled,
  hint,
}: {
  onBack?: () => void
  onNext: () => void
  nextLabel: string
  nextDisabled?: boolean
  hint?: string
}) {
  return (
    <div className="mt-8 flex items-center gap-3 border-t border-line pt-5">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          className="rounded-md border border-line px-4 py-2.5 text-sm transition hover:bg-paper"
        >
          ← Back
        </button>
      )}
      <button
        type="button"
        onClick={onNext}
        disabled={nextDisabled}
        className="rounded-md bg-ink px-5 py-2.5 text-sm font-medium text-white transition hover:bg-ink-soft disabled:opacity-40"
      >
        {nextLabel}
      </button>
      {hint && <span className="text-xs text-ink/45">{hint}</span>}
    </div>
  )
}
