'use server'

import { cookies } from 'next/headers'
import { revalidatePath } from 'next/cache'
import { createAdminClient } from '@/lib/supabase/admin'
import { SESSION_COOKIE, verifySessionValue } from '@/lib/auth'

/**
 * Every action below writes with the service-role key, which bypasses RLS.
 * This guard is therefore the ONLY thing standing between the public internet
 * and the database — call it first in every action, no exceptions.
 */
export async function requireSession() {
  const jar = await cookies()
  const ok = await verifySessionValue(jar.get(SESSION_COOKIE)?.value)
  if (!ok) throw new Error('Not authorised')
}

export type NewBatch = {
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
  issued_via_logo: string
}

/** Uploads the shop logo and returns its public URL. */
export async function uploadShopLogo(formData: FormData) {
  await requireSession()

  const file = formData.get('file')
  if (!(file instanceof File)) throw new Error('No image supplied')
  if (file.size > 2 * 1024 * 1024) throw new Error('Logo is larger than 2 MB')

  const supabase = createAdminClient()
  const ext = file.type.split('/')[1]?.replace('jpeg', 'jpg') || 'png'
  const path = `logos/${crypto.randomUUID()}.${ext}`

  const { error } = await supabase.storage
    .from('gems')
    .upload(path, file, { contentType: file.type })
  if (error) throw new Error(error.message)

  return supabase.storage.from('gems').getPublicUrl(path).data.publicUrl
}

/** Uploads the cropped gem photo and returns its public URL. */
export async function uploadGemImage(formData: FormData) {
  await requireSession()

  const file = formData.get('file')
  if (!(file instanceof File)) throw new Error('No image supplied')
  if (file.size > 8 * 1024 * 1024) throw new Error('Image is larger than 8 MB')

  const supabase = createAdminClient()
  const path = `${crypto.randomUUID()}.jpg`

  const { error } = await supabase.storage
    .from('gems')
    .upload(path, file, { contentType: 'image/jpeg' })
  if (error) throw new Error(error.message)

  return supabase.storage.from('gems').getPublicUrl(path).data.publicUrl
}

/** Creates the batch and mints `copies` certificates. Returns the batch id. */
export async function createBatch(
  batch: NewBatch,
  imageUrl: string | null,
  copies: number
) {
  await requireSession()

  const n = Math.min(500, Math.max(1, Math.floor(copies)))
  const supabase = createAdminClient()

  const { data, error } = await supabase
    .from('batches')
    .insert({ ...batch, image_url: imageUrl, copies: n })
    .select('id')
    .single()
  if (error) throw new Error(error.message)

  const { data: minted, error: mintErr } = await supabase.rpc('mint_certificates', {
    p_batch_id: data.id,
    p_count: n,
  })

  // A batch with no certificates is useless and clutters the dashboard, so
  // roll it back rather than leaving it orphaned.
  if (mintErr) {
    await supabase.from('batches').delete().eq('id', data.id)
    throw new Error(`Could not issue certificates: ${mintErr.message}`)
  }

  revalidatePath('/admin')

  // The ids come back so the caller can drop the fresh cards straight into the
  // print cart without a second round trip.
  return {
    batchId: data.id as string,
    certificateIds: ((minted ?? []) as { id: string }[]).map((c) => c.id),
  }
}

/** Mints additional certificates for an existing batch (same gem data, fresh report numbers). */
export async function mintMoreCertificates(batchId: string, count: number) {
  await requireSession()

  const n = Math.min(500, Math.max(1, Math.floor(count)))
  const supabase = createAdminClient()

  const { error } = await supabase.rpc('mint_certificates', {
    p_batch_id: batchId,
    p_count: n,
  })
  if (error) throw new Error(`Could not issue certificates: ${error.message}`)

  revalidatePath(`/admin/batches/${batchId}`)
  revalidatePath('/admin')
}

/**
 * Resolves print-cart certificate IDs into everything the card needs.
 *
 * The cart lives in the browser, so the IDs arriving here are untrusted input —
 * they are only ever used as an `in` filter, and anything stale (a certificate
 * deleted since it was added) simply drops out of the result. Revoked
 * certificates are excluded: reprinting one would put a dead card in circulation.
 */
export async function getPrintCartData(ids: string[]) {
  await requireSession()
  if (!ids.length) return []

  const supabase = createAdminClient()
  const { data, error } = await supabase
    .from('certificates')
    .select('*, batches(*)')
    .in('id', ids.slice(0, 500))
    .eq('status', 'active')
    .order('report_no')
  if (error) throw new Error(error.message)

  return data ?? []
}

export async function setCertificateStatus(
  id: string,
  status: 'active' | 'revoked',
  reason: string | null
) {
  await requireSession()

  const supabase = createAdminClient()
  const { error } = await supabase
    .from('certificates')
    .update({ status, revoked_reason: status === 'revoked' ? reason : null })
    .eq('id', id)
  if (error) throw new Error(error.message)

  revalidatePath('/admin')
}

// --------------------------------------------------------------- crystals

export type CrystalDraft = {
  name: string
  indian_name: string
  ri: string
  sg: string
  hardness: string
  default_colour: string
  default_shape: string
  category: string
}

export async function listCrystals() {
  await requireSession()
  const { data, error } = await createAdminClient()
    .from('crystals')
    .select('*')
    .order('name')

  // Surface failures instead of returning an empty list — an empty library and
  // an unreachable database look identical in the UI otherwise.
  if (error) throw new Error(`Could not load the crystal library: ${error.message}`)
  return data ?? []
}

export async function saveCrystal(draft: CrystalDraft, id: string | null) {
  await requireSession()
  if (!draft.name.trim()) throw new Error('Name is required')

  const supabase = createAdminClient()
  const { error } = id
    ? await supabase.from('crystals').update(draft).eq('id', id)
    : await supabase.from('crystals').insert(draft)
  if (error) throw new Error(error.message)

  revalidatePath('/admin/crystals')
}

export async function deleteCrystal(id: string) {
  await requireSession()
  const { error } = await createAdminClient()
    .from('crystals')
    .delete()
    .eq('id', id)
  if (error) throw new Error(error.message)

  revalidatePath('/admin/crystals')
}
