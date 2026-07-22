import Link from 'next/link'
import { resolveSiteUrl } from '@/lib/site-url'
import { PrintCartView } from './PrintCartView'

export const dynamic = 'force-dynamic'

export default function PrintCartPage() {
  return (
    <div>
      <Link href="/admin" className="no-print text-sm text-ink/55 hover:underline">
        ← Dashboard
      </Link>
      <PrintCartView siteUrl={resolveSiteUrl(process.env.NEXT_PUBLIC_SITE_URL)} />
    </div>
  )
}
