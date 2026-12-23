import { useEffect, useRef, useState } from 'react'
import { ARENAS } from '../art/latar'
import { HEROES, type HeroId } from '../core/heroes'
import { canUlti, FULL } from '../core/logic'
import { pauseArena, showFinale, startArena } from '../game/game'
import { useApp, useLaga } from '../store'
import { newPad, readPad, releasePad, TouchPad, useKeyboard, type Pad } from './controls'
import { HelpList, KeyLegend, type GaugeMap } from './help'
import { Btn, Overlay } from './ui'

/** Isi cincin/latar tombol jurus. Ditulis langsung ke DOM supaya React tidak dirender ulang tiap frame. */
function gauge(el: HTMLElement | null | undefined, v: number) {
  const s = v.toFixed(2)
  if (el && el.dataset.isi !== s) {
    el.dataset.isi = s
    el.style.setProperty('--isi', s)
  }
}

export function Fight() {
  const [match, setMatch] = useState(1)
  return <Match key={match} onAgain={() => setMatch((n) => n + 1)} />
}

function Match({ onAgain }: { onAgain: () => void }) {
  const go = useApp((s) => s.go)
  const { mode, level, heroes, arena, help, sound, set } = useLaga()
  const [place] = useState(() => (arena === 'acak' ? ARENAS[Math.floor(Math.random() * ARENAS.length)].id : arena))
  const solo = mode === 'komputer'
  const pads = useRef<[Pad, Pad]>([newPad(), newPad()])
  const skill = useRef<HTMLButtonElement>(null)
  const skill2 = useRef<HTMLButtonElement>(null)
  const ulti = useRef<HTMLButtonElement>(null)
  const keys = useRef<GaugeMap>({})
  const [paused, setPaused] = useState(false)
  const [result, setResult] = useState<{ winner: 0 | 1; wins: [number, number] } | null>(null)
  const [touch, setTouch] = useState(() => navigator.maxTouchPoints > 0)
  const stopped = paused || result !== null

  useKeyboard(pads, !solo, () => result === null && setPaused((p) => !p), () => setTouch(false))

  useEffect(() => {
    const onHide = () => document.hidden && setPaused(true)
    document.addEventListener('visibilitychange', onHide)
    return () => document.removeEventListener('visibilitychange', onHide)
  }, [])

  useEffect(
    () =>
      startArena({
        heroes,
        arena: place,
        level: solo ? level : null,
        labels: solo ? [' (Kamu)', ' (Komputer)'] : [' (P1)', ' (P2)'],
        read(side) {
          const pad = pads.current[side]
          const input = readPad(pad)
          pad.tapped.clear()
          return input
        },
        onFrame(w) {
          w.f.forEach((f, i) => {
            const [ready, ready2] = (['skill', 'skill2'] as const).map((id) => 1 - f.cooldown[id] / f.hero.cooldown[id])
            const energy = canUlti(f) ? f.energy / FULL : 0
            gauge(keys.current[`${i}skill`], ready)
            gauge(keys.current[`${i}skill2`], ready2)
            gauge(keys.current[`${i}ulti`], energy)
            if (i) return
            gauge(skill.current, ready)
            gauge(skill2.current, ready2)
            gauge(ulti.current, energy)
          })
        },
        onOver: (winner, wins) => setResult({ winner, wins: [...wins] }),
      }),
    [],
  )
  useEffect(() => {
    pauseArena(paused)
    // Tombol yang ditekan selama jeda tidak boleh terbawa ke permainan
    pads.current.forEach(releasePad)
  }, [paused])

  return (
    <div
      className="relative h-full w-full overflow-hidden text-white"
      style={{ touchAction: 'none' }}
      onPointerDownCapture={(e) => e.pointerType === 'touch' && setTouch(true)}
    >
      {solo && touch && !stopped && <TouchPad pad={() => pads.current[0]} gauges={{ skill, skill2, ulti }} />}
      {help && !stopped && !(solo && touch) && <KeyLegend solo={solo} heroes={heroes} gauges={keys.current} />}
      {!stopped && (
        <button
          type="button"
          aria-label="Jeda"
          onClick={() => setPaused(true)}
          className="absolute left-1/2 flex h-11 w-11 -translate-x-1/2 items-center justify-center gap-1.5 rounded-xl bg-black/35 active:scale-95"
          style={{ top: 'max(36px, calc(min(100vw / 960, 100dvh / 540) * 58))' }}
        >
          <span className="h-5 w-1.5 rounded bg-white" />
          <span className="h-5 w-1.5 rounded bg-white" />
        </button>
      )}
      {result ? (
        <Finale {...result} solo={solo} heroes={heroes} onAgain={onAgain} onPick={() => go('pick')} />
      ) : (
        paused && (
          <Overlay title="Jeda">
            <HelpList solo={solo} touch={touch} heroes={heroes} />
            <Btn primary onClick={() => setPaused(false)}>Lanjut</Btn>
            <Btn onClick={onAgain}>Ulang dari awal</Btn>
            <Btn onClick={() => go('pick')}>Ganti pahlawan</Btn>
            <Btn onClick={() => set({ sound: !sound })}>{sound ? 'Matikan suara' : 'Nyalakan suara'}</Btn>
            {!(solo && touch) && <Btn onClick={() => set({ help: !help })}>{help ? 'Sembunyikan bantuan' : 'Tampilkan bantuan'}</Btn>}
          </Overlay>
        )
      )}
    </div>
  )
}

interface FinaleProps {
  winner: 0 | 1
  wins: [number, number]
  solo: boolean
  heroes: [HeroId, HeroId]
  onAgain: () => void
  onPick: () => void
}

/** Penutup laga. Panggungnya digambar Phaser (`FinaleScene`); judul & tombol di sini muncul mengikuti urutannya. */
function Finale({ winner, wins, solo, heroes, onAgain, onPick }: FinaleProps) {
  const [stage, setStage] = useState(0)
  const won = !solo || winner === 0
  const loser = winner ? 0 : 1
  useEffect(
    () =>
      showFinale({
        won,
        hero: heroes[won ? winner : loser],
        foe: heroes[won ? loser : winner],
        onTitle: () => setStage(1),
        onReady: () => setStage(2),
      }),
    [],
  )
  return (
    <div className="hasil" data-kalah={won ? undefined : ''}>
      {stage > 0 && (
        <>
          <h1 aria-live="polite">{solo ? (won ? 'Kamu menang!' : 'Kamu kalah') : `Pemain ${winner + 1} menang!`}</h1>
          <p>
            <b>{HEROES[heroes[winner]].name}</b> unggul {wins[winner]}–{wins[loser]} atas <b>{HEROES[heroes[loser]].name}</b>
          </p>
          {/* Tempatnya sudah disediakan sejak awal supaya judul tidak bergeser saat tombol muncul */}
          <nav data-tunggu={stage > 1 ? undefined : ''}>
            <button type="button" className="papan papan-siap" onClick={onAgain}>
              <span><b>{won ? 'Main lagi' : 'Coba lagi'}</b></span>
            </button>
            <button type="button" className="papan" onClick={onPick}>
              <span><b>Ganti pahlawan</b></span>
            </button>
          </nav>
        </>
      )}
    </div>
  )
}
