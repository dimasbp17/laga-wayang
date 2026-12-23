/** Kendali: keyboard, dan analog + tombol di layar. Semua ditulis ke `Pad`, dibaca sekali per langkah permainan. */
import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'
import type { Input } from '../core/logic'

type Btn = 'jump' | 'guard' | 'light' | 'skill' | 'skill2' | 'ulti'
type Key = Btn | 'left' | 'right'

export interface Pad {
  /** Tombol yang sedang ditahan, per sumber (kode tombol keyboard / nama tombol layar) */
  held: Map<string, Key>
  /** Baru ditekan sejak langkah terakhir: ketukan sangat singkat tetap terhitung */
  tapped: Set<Key>
  stick: { x: number; y: number }
}
export const newPad = (): Pad => ({ held: new Map(), tapped: new Set(), stick: { x: 0, y: 0 } })
export function releasePad(p: Pad) {
  p.held.clear()
  p.tapped.clear()
  p.stick = { x: 0, y: 0 }
}

export function readPad(p: Pad): Input {
  const on = (k: Key) => p.tapped.has(k) || [...p.held.values()].includes(k)
  const { x, y } = p.stick
  const keys = (on('right') ? 1 : 0) - (on('left') ? 1 : 0)
  return {
    x: keys || (Math.abs(x) < 0.22 ? 0 : Math.max(-1, Math.min(1, x * 1.25))),
    jump: on('jump') || y < -0.6,
    guard: on('guard') || y > 0.6,
    light: on('light'),
    skill: on('skill'),
    skill2: on('skill2'),
    ulti: on('ulti'),
  }
}

const WASD: Record<string, Key> = { KeyA: 'left', KeyD: 'right', KeyW: 'jump', KeyS: 'guard' }
const ARROWS: Record<string, Key> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'jump', ArrowDown: 'guard' }
const SOLO: Record<string, Key> = { ...WASD, ...ARROWS, Space: 'jump', KeyJ: 'light', KeyK: 'skill', KeyI: 'skill2', KeyL: 'ulti' }
const LEFT: Record<string, Key> = { ...WASD, KeyF: 'light', KeyG: 'skill', KeyT: 'skill2', KeyH: 'ulti' }
const RIGHT: Record<string, Key> = {
  ...ARROWS, Comma: 'light', Period: 'skill', KeyL: 'skill2', Slash: 'ulti', Numpad1: 'light', Numpad2: 'skill', Numpad5: 'skill2', Numpad3: 'ulti',
}

/** `onKey` dipanggil tiap ada tombol permainan ditekan (untuk menyembunyikan tombol layar). */
export function useKeyboard(pads: RefObject<[Pad, Pad]>, both: boolean, onPause: () => void, onKey: () => void) {
  const latest = useRef({ onPause, onKey })
  latest.current = { onPause, onKey }
  useEffect(() => {
    const find = (code: string): [Pad, Key] | null => {
      const [a, b] = pads.current
      if (!both) return SOLO[code] ? [a, SOLO[code]] : null
      return LEFT[code] ? [a, LEFT[code]] : RIGHT[code] ? [b, RIGHT[code]] : null
    }
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (e.repeat) return
        latest.current.onKey()
        latest.current.onPause()
        return
      }
      const hit = find(e.code)
      if (!hit) return
      e.preventDefault()
      if (e.repeat) return
      hit[0].held.set(e.code, hit[1])
      hit[0].tapped.add(hit[1])
      latest.current.onKey()
    }
    const up = (e: KeyboardEvent) => pads.current.forEach((p) => p.held.delete(e.code))
    // Pindah jendela saat tombol ditahan: `keyup` tidak pernah datang
    const blur = () => pads.current.forEach(releasePad)
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', blur)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', blur)
    }
  }, [both, pads])
}

/** Analog: muncul di tempat jempol menyentuh. Kiri/kanan = jalan, atas = loncat, bawah = tangkis. */
function Stick({ pad }: { pad: () => Pad }) {
  const base = useRef<HTMLDivElement>(null)
  const knob = useRef<HTMLDivElement>(null)
  const from = useRef<{ id: number; x: number; y: number } | null>(null)

  const start = (e: PointerEvent<HTMLDivElement>) => {
    if (from.current || !base.current) return
    e.currentTarget.setPointerCapture(e.pointerId)
    from.current = { id: e.pointerId, x: e.clientX, y: e.clientY }
    const b = base.current.getBoundingClientRect()
    base.current.style.transform = `translate(${e.clientX - b.left - b.width / 2}px, ${e.clientY - b.top - b.height / 2}px)`
    base.current.style.opacity = '0.9'
  }
  const move = (e: PointerEvent) => {
    const s = from.current
    if (!s || s.id !== e.pointerId || !base.current || !knob.current) return
    const r = base.current.offsetWidth * 0.36
    const [dx, dy] = [e.clientX - s.x, e.clientY - s.y]
    const k = Math.min(1, r / (Math.hypot(dx, dy) || 1))
    knob.current.style.transform = `translate(${dx * k}px, ${dy * k}px)`
    pad().stick = { x: (dx * k) / r, y: (dy * k) / r }
  }
  const end = (e: PointerEvent) => {
    if (from.current?.id !== e.pointerId) return
    from.current = null
    pad().stick = { x: 0, y: 0 }
    if (knob.current) knob.current.style.transform = ''
    if (base.current) base.current.style.cssText = ''
  }
  return (
    <div
      className="absolute bottom-0 left-0 h-[62%] w-[45%] portrait:w-[34%]"
      style={{ touchAction: 'none' }}
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={end}
    >
      <div
        ref={base}
        className="pointer-events-none absolute bottom-[max(5vmin,env(safe-area-inset-bottom))] left-[max(5vmin,env(safe-area-inset-left))] flex h-[34vmin] max-h-[190px] w-[34vmin] max-w-[190px] portrait:h-[27vmin] portrait:w-[27vmin] items-center justify-center rounded-full border-4 border-white/50 bg-black/30 opacity-60"
      >
        <span className="absolute top-[6%] text-[max(10px,2.7vmin)] leading-none font-extrabold">Loncat</span>
        <span className="absolute bottom-[6%] text-[max(10px,2.7vmin)] leading-none font-extrabold">Tangkis</span>
        <span className="absolute left-[3%] text-[max(9px,2.4vmin)] leading-none font-extrabold">Jalan</span>
        <span className="absolute right-[3%] text-[max(9px,2.4vmin)] leading-none font-extrabold">Jalan</span>
        <div ref={knob} className="relative h-[44%] w-[44%] rounded-full border-4 border-white/70 bg-white/45" />
      </div>
    </div>
  )
}

function PadButton({ pad, k, icon, label, className, ring }: { pad: () => Pad; k: Btn; icon: string; label: string; className: string; ring?: RefObject<HTMLButtonElement | null> }) {
  const release = () => pad().held.delete(`layar-${k}`)
  return (
    <button
      ref={ring}
      type="button"
      aria-label={label}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture(e.pointerId)
        pad().held.set(`layar-${k}`, k)
        pad().tapped.add(k)
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      className={`absolute flex flex-col items-center justify-center overflow-hidden rounded-full border-[3px] border-white/60 text-white active:scale-90 ${className}`}
      style={{ touchAction: 'none', textShadow: '0 1px 3px #000' }}
    >
      {ring && (
        // --isi: 0 = kosong, 1 = siap dipakai
        <span className="absolute inset-0" style={{ background: 'conic-gradient(transparent calc(var(--isi, 0) * 360deg), rgb(0 0 0 / 0.62) 0)' }} />
      )}
      <span className="relative text-[6.4vmin] leading-none">{icon}</span>
      <span className="relative text-[max(10px,2.7vmin)] leading-tight font-extrabold">{label}</span>
    </button>
  )
}

export interface Gauges {
  skill: RefObject<HTMLButtonElement | null>
  skill2: RefObject<HTMLButtonElement | null>
  ulti: RefObject<HTMLButtonElement | null>
}

export function TouchPad({ pad, gauges }: { pad: () => Pad; gauges: Gauges }) {
  // Hilang saat masih disentuh (pindah ke keyboard): lepaskan semua tombol layar
  useEffect(
    () => () => {
      const p = pad()
      for (const k of [...p.held.keys()]) if (k.startsWith('layar-')) p.held.delete(k)
      p.stick = { x: 0, y: 0 }
    },
    [],
  )
  const small = 'h-[17vmin] w-[17vmin]'
  return (
    <>
      <Stick pad={pad} />
      <div className="absolute right-[max(3vmin,env(safe-area-inset-right))] bottom-[max(3vmin,env(safe-area-inset-bottom))] h-[46vmin] w-[62vmin]">
        <PadButton pad={pad} k="light" icon="👊" label="Pukul" className="right-0 bottom-0 h-[23vmin] w-[23vmin] bg-[#E8590C]/75" />
        <PadButton pad={pad} k="skill" icon="⚡" label="Jurus 1" ring={gauges.skill} className={`right-[25vmin] bottom-0 ${small} bg-[#1C7ED6]/80`} />
        <PadButton pad={pad} k="skill2" icon="🌀" label="Jurus 2" ring={gauges.skill2} className={`right-[41vmin] bottom-[19vmin] ${small} bg-[#0C8599]/80`} />
        <PadButton pad={pad} k="ulti" icon="🌟" label="Pamungkas" ring={gauges.ulti} className={`right-[22vmin] bottom-[19vmin] ${small} bg-[#9C36B5]/85`} />
        <PadButton pad={pad} k="jump" icon="⬆️" label="Loncat" className={`right-[2vmin] bottom-[25vmin] ${small} bg-[#2F9E44]/75`} />
        <PadButton pad={pad} k="guard" icon="🛡️" label="Tangkis" className={`right-[44vmin] bottom-0 ${small} bg-[#495057]/80`} />
      </div>
    </>
  )
}
