import type { ReactNode } from 'react'

interface BtnProps {
  onClick: () => void
  children: ReactNode
  /** Tombol utama / sedang aktif */
  primary?: boolean
  disabled?: boolean
  pressed?: boolean
  className?: string
}

export function Btn({ onClick, children, primary, disabled, pressed, className = '' }: BtnProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-pressed={pressed}
      className={`min-h-11 rounded-xl px-3 py-1.5 text-base font-bold transition active:scale-95 disabled:opacity-35 ${
        primary || pressed ? 'bg-sun text-ink' : 'bg-white/12 text-white'
      } ${className}`}
    >
      {children}
    </button>
  )
}

/** Lapisan pesan di atas arena (menang, jeda). */
export function Overlay({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-night/90 p-4 text-center text-white">
      <div className="text-3xl leading-tight font-extrabold">{title}</div>
      {note && <div className="text-base opacity-80">{note}</div>}
      <div className="flex flex-wrap items-center justify-center gap-2">{children}</div>
    </div>
  )
}
