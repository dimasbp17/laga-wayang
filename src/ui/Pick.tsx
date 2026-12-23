import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { drawHero, IDLE } from '../art/hero'
import { ARENAS } from '../art/latar'
import { LEVELS } from '../core/ai'
import { HERO_LIST, HEROES, type HeroId } from '../core/heroes'
import { selectScene, showSelect } from '../game/game'
import { playTitle } from '../game/sounds'
import { useApp, useLaga } from '../store'

type Side = 0 | 1
const COLORS = ['#FFD43B', '#66D9E8']

/** Wajah pahlawan untuk deretan pilihan */
function Face({ id, flip }: { id: HeroId; flip: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = ref.current
    const c = el?.getContext('2d')
    if (!el || !c) return
    el.width = el.height = 200
    c.scale(2, 2)
    if (flip) {
      c.translate(100, 0)
      c.scale(-1, 1)
    }
    // Bima lebih besar; dikecilkan supaya semua wajah seukuran
    const fit = Math.min(1, 104 / HEROES[id].h)
    c.translate(50, 190)
    c.scale(1.28 * fit, 1.28 * fit)
    drawHero(c, id, IDLE, 0)
  }, [id, flip])
  return <canvas ref={ref} className="block h-full w-full" aria-hidden />
}

function Meter({ label, value }: { label: string; value: number }) {
  return (
    <div className="meter" role="img" aria-label={`${label} ${value} dari 5`}>
      <span>{label}</span>
      {[1, 2, 3, 4, 5].map((n) => <i key={n} data-on={n <= value || undefined} style={{ transitionDelay: `${n * 35}ms` }} />)}
    </div>
  )
}

export function Pick() {
  const go = useApp((s) => s.go)
  const { mode, level, heroes, arena, set } = useLaga()
  const solo = mode === 'komputer'
  const [clash, setClash] = useState(false)
  /** Yang sedang dipilih: 0 = pahlawan kiri, 1 = pahlawan kanan, 2 = arena (keduanya sudah siap) */
  const [turn, setTurn] = useState<Side | 2>(0)
  const root = useRef<HTMLDivElement>(null)

  useEffect(() => showSelect(heroes), [])
  useEffect(() => selectScene()?.setTurn(turn), [turn])

  const choose = (side: Side, id: HeroId) => {
    if (clash) return
    // Mengetuk wajah di sisi lain langsung memindahkan giliran ke sana
    setTurn(side)
    if (heroes[side] !== id) {
      set({ heroes: side ? [heroes[0], id] : [id, heroes[1]] })
      playTitle('pilih')
    }
    selectScene()?.setHero(side, id)
  }
  const random = (side: Side) => {
    const rest = HERO_LIST.filter((h) => h.id !== heroes[side])
    choose(side, rest[Math.floor(Math.random() * rest.length)].id)
  }
  const start = () => {
    if (clash) return
    setClash(true)
    const scene = selectScene()
    if (!scene || matchMedia('(prefers-reduced-motion: reduce)').matches) go('fight')
    else scene.clash(() => go('fight'))
  }
  /** Kunci pilihan & pindah giliran; kalau keduanya sudah siap, mulai laga */
  const confirm = () => {
    if (clash) return
    if (turn === 2) return start()
    selectScene()?.lock(turn)
    setTurn(turn ? 2 : 1)
  }
  /** Mundur satu langkah; dari giliran pertama kembali ke layar judul */
  const back = () => {
    if (clash) return
    if (turn) setTurn(turn === 2 ? 1 : 0)
    else go('title')
  }

  const slide = (step: number) => {
    if (clash) return
    const ids = ['acak' as const, ...ARENAS.map((a) => a.id)]
    set({ arena: ids[(ids.indexOf(arena) + step + ids.length) % ids.length] })
    playTitle('pilih')
  }
  const move = (side: Side, code: string) => {
    const tiles = [...root.current!.querySelectorAll<HTMLElement>(`[data-sisi="${side}"] .wajah:not(.acak)`)]
    const cols = tiles.filter((t) => t.offsetTop === tiles[0].offsetTop).length
    const n = HERO_LIST.length
    const at = HERO_LIST.findIndex((h) => h.id === heroes[side])
    const step = { KeyA: -1, ArrowLeft: -1, KeyD: 1, ArrowRight: 1, KeyW: -cols, ArrowUp: -cols, KeyS: cols, ArrowDown: cols }[code]!
    const to = Math.abs(step) === 1 ? (at + step + n) % n : at + step
    if (to >= 0 && to < n) choose(side, HERO_LIST[to].id)
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return
    const { code } = e
    if (/^(Key[WASD]|Arrow\w+)$/.test(code)) {
      if (turn < 2) move(turn as Side, code)
      else if (/^(Key[AD]|ArrowLeft|ArrowRight)$/.test(code)) slide(/A$|Left$/.test(code) ? -1 : 1)
    } else if (e.repeat) return
    else if (code === 'Escape' || code === 'Backspace') back()
    // Tombol yang dipilih lewat Tab tetap bekerja seperti biasa
    else if (['Enter', 'NumpadEnter', 'Space'].includes(code) && !(document.activeElement instanceof HTMLButtonElement)) confirm()
    else return
    e.preventDefault()
  }
  const latest = useRef(onKey)
  latest.current = onKey
  useEffect(() => {
    const run = (e: KeyboardEvent) => latest.current(e)
    window.addEventListener('keydown', run)
    return () => window.removeEventListener('keydown', run)
  }, [])

  const names = solo ? ['Pahlawanmu', 'Lawan'] : ['Pemain 1', 'Pemain 2']
  const touch = matchMedia('(pointer: coarse)').matches
  const title = turn === 2 ? 'Pilih arena' : solo ? (turn ? 'Pilih lawan' : 'Pilih pahlawanmu') : `Giliran pemain ${turn + 1}`
  const place = ARENAS.find((a) => a.id === arena)
  return (
    <div
      ref={root}
      className="pilih"
      data-giliran={turn}
      data-adu={clash || undefined}
      // Setelah diklik, fokus dilepas supaya Enter mengunci pilihan, bukan menekan tombol tadi lagi
      onClick={(e) => e.detail > 0 && (document.activeElement as HTMLElement | null)?.blur()}
    >
      <header>
        <button type="button" className="ikon" aria-label="Kembali" onClick={back}>
          <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M14.5 5l-7 7 7 7" /></svg>
        </button>
        <h1 aria-live="polite">{title}</h1>
        <div className="saklar" role="group" aria-label="Cara bermain">
          {(['komputer', 'berdua'] as const).map((m) => (
            <button key={m} type="button" aria-pressed={mode === m} onClick={() => !clash && set({ mode: m })}>
              {m === 'komputer' ? 'Lawan komputer' : '2 pemain'}
            </button>
          ))}
        </div>
      </header>

      <div className="vs" aria-hidden>VS</div>

      {([0, 1] as const).map((side) => {
        const hero = HEROES[heroes[side]]
        return (
          <section key={side} className="plat" data-sisi={side} data-giliran={side === turn ? 'kini' : side < turn ? 'siap' : 'nanti'} style={{ '--p': COLORS[side] } as CSSProperties} aria-label={names[side]}>
            <div className="siapa">
              {names[side]}
              {side < turn ? <b className="siap">✓ Siap</b> : side === turn && !touch && <kbd>← → lalu Enter</kbd>}
            </div>
            <div className="deret" style={{ '--n': HERO_LIST.length + 1 } as CSSProperties}>
              {HERO_LIST.map((h) => (
                <button key={h.id} type="button" className="wajah" aria-label={h.name} aria-pressed={h.id === hero.id} style={{ '--w': h.color } as CSSProperties} onClick={() => choose(side, h.id)}>
                  <span><Face id={h.id} flip={side === 1} /></span>
                </button>
              ))}
              <button type="button" className="wajah acak" aria-label="Pilih acak" onClick={() => random(side)}>
                <span><i>?</i></span>
              </button>
            </div>
            <div className="isi">
              <div>
                <h2 key={hero.id}>{hero.name}</h2>
                <p className="julukan">{hero.title}</p>
              </div>
              <div>
                <Meter label="Kuat" value={hero.stats.kuat} />
                <Meter label="Cepat" value={hero.stats.cepat} />
                <Meter label="Tahan" value={hero.stats.tahan} />
              </div>
            </div>
            <p className="jurus"><span>⚡ {hero.moves.skill.name}</span> <span>🌀 {hero.moves.skill2.name}</span> <span>🌟 {hero.moves.ulti.name}</span></p>
            <p className="khas">{hero.trait}</p>
          </section>
        )
      })}

      <div className="tengah">
        {turn === 2 && (
          <div className="arena" role="group" aria-label="Arena">
            <button type="button" aria-label="Arena sebelumnya" onClick={() => slide(-1)}>‹</button>
            <div key={arena} className="gambar" style={place && { backgroundImage: `url("${place.url}")` }}>
              {!place && <i aria-hidden>?</i>}
              <b aria-live="polite">{place?.name ?? 'Arena acak'}</b>
            </div>
            <button type="button" aria-label="Arena berikutnya" onClick={() => slide(1)}>›</button>
          </div>
        )}
        {solo && (
          <>
            <span className="petunjuk">Kekuatan lawan</span>
            <div className="saklar" role="group" aria-label="Kekuatan lawan">
              {LEVELS.map((l) => (
                <button key={l.id} type="button" aria-pressed={l.id === level} onClick={() => set({ level: l.id })}>{l.name}</button>
              ))}
            </div>
          </>
        )}
        {!solo && touch && <p className="petunjuk">Mode 2 pemain butuh keyboard</p>}
        <button type="button" className="papan papan-siap" onClick={confirm}>
          <span><b>{turn === 2 ? 'Mulai laga!' : `Pilih ${HEROES[heroes[turn]].name}`}</b></span>
        </button>
      </div>
    </div>
  )
}
