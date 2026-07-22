import { Logo } from './Logo'
import { CARD_FIELDS, type Batch } from '@/lib/types'

/**
 * Natural render size, at exactly 10 px per millimetre of finished card.
 * 850 × 550 px therefore IS 85 mm × 55 mm — the ratio can never drift out of
 * step with the print grid.
 */
export const CARD_W = 850
export const CARD_H = 550

/**
 * Converts the 10 px/mm design space to CSS px, which are 1/96 in when
 * printing:  (96 / 25.4) / 10 = 0.3779528
 *
 *   850 × 0.3779528 = 321.26 px = 85.00 mm
 *   550 × 0.3779528 = 207.87 px = 55.00 mm
 */
export const PRINT_SCALE = 96 / 25.4 / 10

export type CardData = Partial<Batch> & {
  report_no?: string
  pin?: string
  issued_on?: string
}

export function CertificateCard({
  data,
  qrDataUrl,
  scale = 1,
}: {
  data: CardData
  qrDataUrl?: string | null
  scale?: number
}) {
  const rows: { label: string; value: string }[] = CARD_FIELDS.filter(({ key }) => {
    const v = data[key]
    return v !== null && v !== undefined && String(v).trim() !== ''
  }).map(({ key, label }) => ({ label, value: String(data[key]) }))

  if (data.issued_via_name?.trim()) {
    rows.push({ label: 'Issued Via', value: data.issued_via_name.trim() })
  }

  /**
   * A card normally carries 8-10 rows, and the type is sized for that. The
   * occasional fully-populated stone would overflow 55 mm at that size, so
   * those step down a notch rather than getting clipped by the card's
   * overflow:hidden.
   */
  const t =
    rows.length <= 10
      ? { value: 21, label: 19, gap: 2, lead: 1.18 }
      : rows.length <= 12
        ? { value: 18, label: 16.5, gap: 1.5, lead: 1.15 }
        : { value: 16, label: 15, gap: 1, lead: 1.12 }

  return (
    <div
      style={{ width: CARD_W * scale, height: CARD_H * scale }}
      className="shrink-0 overflow-hidden"
    >
      <div
        style={{
          width: CARD_W,
          height: CARD_H,
          transform: `scale(${scale})`,
          transformOrigin: 'top left',
        }}
        className="relative flex flex-col bg-white text-ink"
      >
        {/* Borders */}
        <div className="pointer-events-none absolute inset-0 z-20 border-[6px] border-gold" />
        <div className="pointer-events-none absolute inset-[14px] z-20 border border-gold/35" />
        {(['tl', 'tr', 'bl', 'br'] as const).map((p) => (
          <CornerDiamond key={p} pos={p} />
        ))}
        <div className="security-weave pointer-events-none absolute inset-0 z-0" />

        {/* ── Header ── */}
        <div
          className="relative z-10 flex items-center gap-4 px-8 pb-3.5 pt-5 text-white"
          style={{ background: 'linear-gradient(120deg, #0b1b2b 0%, #16304a 55%, #0b1b2b 100%)' }}
        >
          <Logo size={52} className="text-gold" />
          <div>
            <div className="font-display text-[34px] leading-none tracking-[0.18em]">R.G.S.T</div>
            <div className="mt-1.5 text-[12px] tracking-[0.28em] text-gold-soft">
              REAL GEM STONE TESTING LAB
            </div>
          </div>

          {/* Retailer logo — no border/tile, just the image on the dark strip */}
          <div className="flex flex-1 items-center justify-center">
            {data.issued_via_logo && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={data.issued_via_logo}
                alt="Shop logo"
                crossOrigin="anonymous"
                style={{ height: 56, width: 56, objectFit: 'contain', borderRadius: 6 }}
              />
            )}
          </div>

          <div className="my-1 self-stretch w-px bg-gold/25" />
          <div className="pl-2 text-right">
            <div className="font-display text-[16px] leading-snug tracking-[0.14em] text-gold">
              CERTIFICATE OF<br />AUTHENTICITY
            </div>
            <div className="mt-2 text-[10px] tracking-[0.2em] text-white/45">realgemstestinglab.in</div>
          </div>
        </div>

        {/* Double gold rule */}
        <div className="relative z-10 h-[3px] bg-gold" />
        <div className="relative z-10 h-px" style={{ background: 'rgba(200,160,70,0.2)' }} />

        {/* ── Body ── */}
        <div className="relative z-10 flex flex-1">

          {/* Left column: meta + fields */}
          <div className="flex flex-1 flex-col pl-8 pr-4 pt-4">
            {/* Report meta row */}
            <div
              className="flex items-baseline gap-5 pb-2.5"
              style={{ borderBottom: '2px solid rgba(200,160,70,0.18)' }}
            >
              <Meta label="REPORT NO." value={data.report_no ?? '—'} />
              <div className="h-5 w-px bg-line" />
              <Meta label="REPORT PIN" value={data.pin ?? '—'} />
            </div>

            {/* Gem property rows */}
            <dl
              className="mt-2 grid grid-cols-[186px_1fr] gap-x-2"
              style={{ rowGap: t.gap, fontSize: t.value, lineHeight: t.lead }}
            >
              {rows.map(({ label, value }) => (
                <div key={label} className="contents">
                  <dt
                    className="tracking-wide text-ink/50"
                    style={{ fontSize: t.label }}
                  >
                    {label}
                  </dt>
                  <dd className="font-semibold">
                    <span className="mr-1 text-[12px] text-gold/50">›</span>
                    {value}
                  </dd>
                </div>
              ))}
            </dl>

          </div>

          {/* Right column: QR → image → verified seal */}
          <div
            className="flex w-[178px] shrink-0 flex-col items-center pb-2 pl-2.5 pr-4 pt-3"
            style={{ borderLeft: '1px solid rgba(226,221,210,0.6)' }}
          >
            <div className="mb-1.5 text-[10px] font-semibold tracking-[0.2em] text-gold">
              ◆ SCAN TO VERIFY ◆
            </div>

            {/* QR code */}
            <div
              className="flex h-[96px] w-[96px] items-center justify-center overflow-hidden rounded-[3px] bg-white p-1.5"
              style={{ border: '1px solid #e2ddd2', boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}
            >
              {qrDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={qrDataUrl} alt="QR code" className="h-full w-full" />
              ) : (
                <span className="text-[9px] text-ink/30">QR</span>
              )}
            </div>

            <div className="my-2 w-12" style={{ height: 1, background: 'rgba(200,160,70,0.3)' }} />

            {/* Gem image */}
            <div
              className="flex h-[128px] w-[128px] items-center justify-center overflow-hidden rounded-[3px] bg-paper"
              style={{ border: '1px solid #e2ddd2', boxShadow: '0 1px 4px rgba(0,0,0,0.07)' }}
            >
              {data.image_url ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={data.image_url}
                  alt=""
                  className="h-full w-full object-cover"
                  crossOrigin="anonymous"
                />
              ) : (
                <span className="text-[10px] text-ink/30">GEM IMAGE</span>
              )}
            </div>

            {/* Verified seal — bottom of right column */}
            <div className="mt-1.5">
              <VerifiedSeal />
            </div>
          </div>
        </div>

        {/* ── Identification banner ── */}
        <div className="relative z-10 mx-8 mb-1 mt-1.5">
          <div
            className="px-4 py-[6px] text-center"
            style={{
              background:
                'linear-gradient(90deg, #9a7222 0%, #c8a046 25%, #ead490 50%, #c8a046 75%, #9a7222 100%)',
            }}
          >
            <div className="font-display text-[24px] font-bold tracking-[0.1em] text-ink">
              {data.identification?.toUpperCase() ||
                [data.comment_type?.toUpperCase(), data.crystal_name?.toUpperCase()]
                  .filter(Boolean)
                  .join(' ') ||
                'GEMSTONE'}
            </div>
          </div>
        </div>

        {/* ── Footer ── */}
        <div className="relative z-10 px-8 pb-3 pt-1">
          <p className="text-[11px] leading-snug text-ink/45" style={{ maxWidth: 620 }}>
            This report refers only to the item described above at the time of examination.
            This is not an appraisal of value. Terms &amp; conditions apply.
            Verify authenticity online at realgemstestinglab.in
          </p>
        </div>
      </div>
    </div>
  )
}

function CornerDiamond({ pos }: { pos: 'tl' | 'tr' | 'bl' | 'br' }) {
  const style: React.CSSProperties = {
    position: 'absolute',
    width: 9,
    height: 9,
    zIndex: 21,
    pointerEvents: 'none',
    top: pos.startsWith('t') ? 10 : undefined,
    bottom: pos.startsWith('b') ? 10 : undefined,
    left: pos.endsWith('l') ? 10 : undefined,
    right: pos.endsWith('r') ? 10 : undefined,
  }
  return (
    <div style={style}>
      <svg width="9" height="9" viewBox="0 0 9 9" xmlns="http://www.w3.org/2000/svg">
        <polygon points="4.5,0 9,4.5 4.5,9 0,4.5" fill="#c8a046" opacity="0.65" />
      </svg>
    </div>
  )
}

function VerifiedSeal() {
  return (
    <svg width="62" height="62" viewBox="0 0 62 62" xmlns="http://www.w3.org/2000/svg">
      <circle cx="31" cy="31" r="29" fill="rgba(200,160,70,0.06)" stroke="#c8a046" strokeWidth="1.5" />
      <circle cx="31" cy="31" r="23" fill="none" stroke="#c8a046" strokeWidth="0.75" strokeDasharray="2 2.5" />
      <text x="31" y="18" textAnchor="middle" fontSize="5.8" fill="#c8a046" letterSpacing="1.8" fontFamily="Arial,sans-serif" fontWeight="bold">VERIFIED</text>
      <text x="31" y="46" textAnchor="middle" fontSize="5" fill="#c8a046" letterSpacing="1.4" fontFamily="Arial,sans-serif">BY EXPERTS</text>
      <text x="31" y="35" textAnchor="middle" fontSize="13" fill="#c8a046" fontFamily="serif">✦</text>
      <text x="31" y="57" textAnchor="middle" fontSize="3.8" fill="rgba(200,160,70,0.55)" letterSpacing="2.5" fontFamily="Arial,sans-serif">R.G.S.T</text>
    </svg>
  )
}

function Meta({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <div className="text-[11px] tracking-[0.2em] text-ink/45">{label}</div>
      <div className="font-mono text-[24px] font-bold tracking-wider">{value}</div>
    </div>
  )
}
