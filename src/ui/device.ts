/** Masuk fullscreen + kunci landscape jika didukung. Harus dipanggil dari sentuhan pengguna. */
export async function enterFullscreen(): Promise<void> {
  const el = document.documentElement as HTMLElement & {
    webkitRequestFullscreen?: () => Promise<void> | void
  }
  try {
    if (!document.fullscreenElement) {
      if (el.requestFullscreen) await el.requestFullscreen({ navigationUI: 'hide' })
      else if (el.webkitRequestFullscreen) await el.webkitRequestFullscreen()
    }
  } catch {
    /* tidak didukung (mis. iPhone) — abaikan */
  }
  try {
    const orientation = screen.orientation as ScreenOrientation & {
      lock?: (o: string) => Promise<void>
    }
    await orientation.lock?.('landscape')
  } catch {
    /* tidak didukung — abaikan */
  }
}

/**
 * Mencegah gesture yang mengganggu permainan: pinch-zoom, double-tap zoom,
 * long-press menu, ctrl+scroll zoom. (Pull-to-refresh & text selection
 * dicegah lewat CSS di index.css.)
 */
export function installGestureGuards(): void {
  const prevent = (e: Event) => e.preventDefault()
  const opts = { passive: false } as const

  document.addEventListener('contextmenu', prevent, opts)
  document.addEventListener('selectstart', (e) => {
    if (!(e.target instanceof HTMLInputElement)) e.preventDefault()
  })
  document.addEventListener('dragstart', prevent, opts)
  // Safari iOS: pinch
  document.addEventListener('gesturestart', prevent, opts)
  document.addEventListener('gesturechange', prevent, opts)
  // Multi-touch pinch & scroll/pull-to-refresh
  document.addEventListener(
    'touchmove',
    (e) => {
      const t = e.target as HTMLElement | null
      if (e.touches.length > 1 || !t?.closest('[data-allow-scroll]')) e.preventDefault()
    },
    opts,
  )
  document.addEventListener('dblclick', prevent, opts)
  // Ctrl + scroll / ctrl +/- zoom di desktop
  document.addEventListener('wheel', (e) => e.ctrlKey && e.preventDefault(), opts)
  document.addEventListener('keydown', (e) => {
    if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].includes(e.key)) e.preventDefault()
  })
}
