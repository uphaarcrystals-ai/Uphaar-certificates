import Link from 'next/link'
import { notFound } from 'next/navigation'
import { createAdminClient } from '@/lib/supabase/admin'
import { resolveSiteUrl } from '@/lib/site-url'
import { BatchView } from './BatchView'
import type { Batch, Certificate } from '@/lib/types'

export const dynamic = 'force-dynamic'

export default async function BatchPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const supabase = createAdminClient()

  const { data: batch } = await supabase
    .from('batches')
    .select('*')
    .eq('id', id)
    .maybeSingle()

  if (!batch) notFound()

  const { data: certificates } = await supabase
    .from('certificates')
    .select('*')
    .eq('batch_id', id)
    .order('report_no')

  return (
    <div>
      <Link href="/admin" className="no-print text-sm text-ink/55 hover:underline">
        ← Dashboard
      </Link>
      <BatchView
        batch={batch as Batch}
        certificates={(certificates ?? []) as Certificate[]}
        siteUrl={resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)}
      />
    </div>
  )
}
