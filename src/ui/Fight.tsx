import { useEffect, useRef, useState } from 'react'
import { HEROES } from '../core/heroes'
import { canUlti, FULL } from '../core/logic'
import { pauseArena, startArena } from '../game/game'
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
  const { mode, level, heroes, help, sound, set } = useLaga()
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
        <Overlay
          title={solo ? (result.winner === 0 ? 'Kamu menang!' : 'Kamu kalah') : `Pemain ${result.winner + 1} menang!`}
          note={`${HEROES[heroes[result.winner]].name} unggul ${result.wins[result.winner]}–${result.wins[result.winner ? 0 : 1]}`}
        >
          <Btn primary onClick={onAgain}>Main lagi</Btn>
          <Btn onClick={() => go('pick')}>Ganti pahlawan</Btn>
        </Overlay>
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
