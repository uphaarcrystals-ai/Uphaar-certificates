import Link from 'next/link'
import { PrintCartView } from './PrintCartView'

export const dynamic = 'force-dynamic'

export default function PrintCartPage() {
  return (
    <div>
      <Link href="/admin" className="no-print text-sm text-ink/55 hover:underline">
        ← Dashboard
      </Link>
      <PrintCartView
        siteUrl={process.env.NEXT_PUBLIC_SITE_URL || 'https://realgemstestinglab.in'}
      />
    </div>
  )
}
