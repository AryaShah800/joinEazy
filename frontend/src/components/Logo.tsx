export function Logo({ inverse = false }: { inverse?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5 text-[22px] font-bold tracking-[-0.045em]">
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden>
        <rect width="32" height="32" rx="8" fill={inverse ? '#fff' : '#4b46d9'} />
        <path d="M10 9h8v9.5a5 5 0 0 1-10 0" fill="none" stroke={inverse ? '#4b46d9' : '#fff'} strokeWidth="3" strokeLinecap="round" />
        <circle cx="22.5" cy="22.5" r="2.5" fill="#f3a76b" />
      </svg>
      Joineazy
    </span>
  )
}
