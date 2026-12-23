import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import { version } from '../../package.json'
import { punchTitle, showTitle, skipIntro } from '../game/game'
import { playTitle } from '../game/sounds'
import { useApp, useLaga } from '../store'
import { enterFullscreen } from './device'
import { HelpList } from './help'
import { Logo } from './Logo'
import { Btn, Overlay } from './ui'

const touch = () => matchMedia('(pointer: coarse)').matches

function IconButton({ label, onClick, children }: { label: string; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} className="ikon">
      <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        {children}
      </svg>
    </button>
  )
}

export function Title() {
  const { go, opened, open } = useApp()
  const { sound, heroes, set } = useLaga()
  const [phase, setPhase] = useState<'intro' | 'logo' | 'press' | 'menu'>(opened ? 'menu' : 'intro')
  const [help, setHelp] = useState(false)
  const menu = useRef<HTMLDivElement>(null)

  useEffect(
    () =>
      showTitle({
        intro: !opened && !matchMedia('(prefers-reduced-motion: reduce)').matches,
        onLogo: () => setPhase((p) => (p === 'intro' ? 'logo' : p)),
        onReady: () => setPhase((p) => (p === 'menu' ? p : 'press')),
      }),
    [],
  )

  const press = () => {
    if (phase === 'intro' || phase === 'logo') return skipIntro()
    playTitle('mulai')
    punchTitle()
    open()
    setPhase('menu')
    // Di HP/tablet layar penuh membantu; di komputer lewat tombol di pojok
    if (touch()) void enterFullscreen()
  }
  const latest = useRef(press)
  latest.current = press
  const inMenu = phase === 'menu'
  useEffect(() => {
    if (inMenu) {
      if (!touch()) menu.current?.querySelector('button')?.focus()
      return
    }
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey || ['Tab', 'Shift', 'F5', 'F11', 'F12'].includes(e.key)) return
      e.preventDefault()
      latest.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [inMenu])

  const move = (e: KeyboardEvent) => {
    const step = { ArrowDown: 1, ArrowUp: -1, KeyS: 1, KeyW: -1 }[e.code]
    if (!step) return
    e.preventDefault()
    const items = [...e.currentTarget.querySelectorAll('button')]
    items[(items.indexOf(document.activeElement as HTMLButtonElement) + step + items.length) % items.length].focus()
  }
  const fullscreen = () => (document.fullscreenElement ? void document.exitFullscreen() : void enterFullscreen())

  return (
    <div className="relative h-full w-full overflow-hidden text-white">
      <h1 className="sr-only">Laga Wayang</h1>
      {phase !== 'intro' && <Logo className={`logo ${opened ? '' : 'logo-hantam'}`} />}

      {!inMenu && (
        <button type="button" onClick={press} aria-label={phase === 'press' ? 'Mulai' : 'Lewati pembuka'} className="absolute inset-0 cursor-pointer outline-none">
          {phase === 'press' && <span className="ketuk">{touch() ? 'Ketuk untuk mulai' : 'Tekan tombol apa saja'}</span>}
        </button>
      )}

      {inMenu && (
        <>
          <div ref={menu} className="menu" onKeyDown={move} onFocus={() => playTitle('pilih')}>
            <button type="button" className="papan" onClick={() => go('pick')}>
              <span><b>Arena</b><small>Satu lawan satu</small></span>
            </button>
            <button type="button" className="papan" aria-disabled>
              <span>
                <b>Susur Peta</b>
                <small>Segera hadir</small>
              </span>
            </button>
          </div>
          <div className="absolute top-[max(12px,env(safe-area-inset-top))] right-[max(12px,env(safe-area-inset-right))] flex gap-2">
            <IconButton label="Cara bermain" onClick={() => setHelp(true)}>
              <path d="M8.5 9a3.5 3.5 0 1 1 5 3.2c-1 .5-1.5 1.2-1.5 2.3M12 18.5v.01" />
            </IconButton>
            <IconButton label={sound ? 'Matikan suara' : 'Nyalakan suara'} onClick={() => set({ sound: !sound })}>
              <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5Z" fill="currentColor" />
              <path d={sound ? 'M15.5 9a4.5 4.5 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11' : 'M16 9.5l5 5M21 9.5l-5 5'} />
            </IconButton>
            {document.fullscreenEnabled && (
              <IconButton label="Layar penuh" onClick={fullscreen}>
                <path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
              </IconButton>
            )}
          </div>
          <span className="absolute bottom-[max(8px,env(safe-area-inset-bottom))] left-[max(12px,env(safe-area-inset-left))] text-sm font-semibold text-white/70">v{version}</span>
        </>
      )}
      {help && (
        <Overlay title="Cara bermain" note="Menang dua ronde untuk jadi juara. Bar biru terisi saat memukul atau terpukul; kalau penuh, pamungkas siap dipakai.">
          <HelpList solo touch={touch()} heroes={heroes} />
          <Btn primary onClick={() => setHelp(false)}>Tutup</Btn>
        </Overlay>
      )}
    </div>
  )
}
