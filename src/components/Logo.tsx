export function Logo({
  size = 40,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden
    >
      <circle cx="32" cy="32" r="30" stroke="currentColor" strokeWidth="1.5" opacity=".35" />
      {/* brilliant-cut gem */}
      <path d="M32 10 L50 26 L32 54 L14 26 Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      <path d="M14 26 H50" stroke="currentColor" strokeWidth="1.5" />
      <path d="M32 10 L26 26 L32 54 L38 26 Z" stroke="currentColor" strokeWidth="1.2" opacity=".7" />
      <path d="M22 18 L26 26 M42 18 L38 26" stroke="currentColor" strokeWidth="1.2" opacity=".7" />
    </svg>
  )
}

export function Wordmark({ dark = false }: { dark?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <Logo size={38} className={dark ? 'text-gold' : 'text-ink'} />
      <div className="leading-none">
        <div
          className={`font-display text-xl tracking-[0.2em] ${dark ? 'text-white' : 'text-ink'}`}
        >
          R.G.S.T
        </div>
        <div
          className={`text-[9px] tracking-[0.18em] mt-1 ${dark ? 'text-gold-soft' : 'text-ink/55'}`}
        >
          REAL GEM STONE TESTING LAB
        </div>
      </div>
    </div>
  )
}
