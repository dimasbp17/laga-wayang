/** Bantuan tombol: baris kecil di bawah arena (keyboard) dan daftar lengkap di layar jeda. */
import type { ReactNode } from 'react'
import { HEROES, type HeroId } from '../core/heroes'

interface Keys {
  walk: string
  jump: string
  guard: string
  light: string
  skill: string
  skill2: string
  ulti: string
}
const SOLO: Keys = { walk: 'A D / ← →', jump: 'W / ↑', guard: 'S / ↓', light: 'J', skill: 'K', skill2: 'I', ulti: 'L' }
const DUO: [Keys, Keys] = [
  { walk: 'A D', jump: 'W', guard: 'S', light: 'F', skill: 'G', skill2: 'T', ulti: 'H' },
  { walk: '← →', jump: '↑', guard: '↓', light: ',', skill: '.', skill2: 'L', ulti: '/' },
]
const TOUCH: Keys = { walk: 'Analog kiri / kanan', jump: 'Analog atas / ⬆️', guard: 'Analog bawah / 🛡️', light: '👊', skill: '⚡', skill2: '🌀', ulti: '🌟' }

const Cap = ({ children }: { children: ReactNode }) => (
  <kbd className="rounded-md border-b-2 border-black/40 bg-white px-1.5 py-0.5 font-[inherit] leading-none font-extrabold whitespace-nowrap text-ink">{children}</kbd>
)

/** Elemen jurus yang ikut menunjukkan isi ulang lewat `--isi`; kunci: `0skill`, `1ulti`, dst. */
export type GaugeMap = Record<string, HTMLElement | null>

export function KeyLegend({ solo, heroes, gauges }: { solo: boolean; heroes: [HeroId, HeroId]; gauges: GaugeMap }) {
  const sides = solo ? [SOLO] : DUO
  return (
    <div className="pointer-events-none absolute inset-x-2 bottom-2 flex items-end justify-center gap-6 text-[clamp(11px,1.15vw,15px)] font-bold">
      {sides.map((k, i) => {
        const { moves } = HEROES[heroes[i]]
        const item = (key: string, label: string, gauge?: 'skill' | 'skill2' | 'ulti') => (
          <span
            key={label}
            ref={gauge && ((el) => void (gauges[`${i}${gauge}`] = el))}
            className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 leading-none"
            style={{
              // Jurus: latar kuning penuh = siap dipakai
              background: gauge
                ? 'linear-gradient(90deg, rgb(201 122 0 / 0.9) calc(var(--isi, 0) * 100%), rgb(0 0 0 / 0.6) 0)'
                : 'rgb(0 0 0 / 0.6)',
            }}
          >
            <Cap>{key}</Cap>
            {label}
          </span>
        )
        return (
          <div key={i} className="flex min-w-0 flex-wrap justify-center gap-1.5">
            {item(k.walk, 'Jalan')}
            {item(k.jump, 'Loncat')}
            {item(k.guard, 'Tangkis')}
            {item(k.light, 'Pukul')}
            {item(k.skill, solo ? `⚡ ${moves.skill.name}` : '⚡ Jurus 1', 'skill')}
            {item(k.skill2, solo ? `🌀 ${moves.skill2.name}` : '🌀 Jurus 2', 'skill2')}
            {item(k.ulti, solo ? `🌟 ${moves.ulti.name}` : '🌟 Pamungkas', 'ulti')}
            {solo && item('Esc', 'Jeda')}
          </div>
        )
      })}
    </div>
  )
}

export function HelpList({ solo, touch, heroes }: { solo: boolean; touch: boolean; heroes: [HeroId, HeroId] }) {
  const cols = !solo ? DUO : [touch ? TOUCH : SOLO]
  const hero = HEROES[heroes[0]]
  const rows: [keyof Keys, string][] = [
    ['walk', 'Jalan'],
    ['jump', 'Loncat'],
    ['guard', 'Tangkis (tahan)'],
    ['light', 'Pukul, tekan 3 kali untuk beruntun'],
    ['skill', solo ? `${hero.moves.skill.name}, lalu tunggu terisi lagi` : 'Jurus 1, lalu tunggu terisi lagi'],
    ['skill2', solo ? `${hero.moves.skill2.name}, lalu tunggu terisi lagi` : 'Jurus 2, lalu tunggu terisi lagi'],
    ['ulti', solo ? `${hero.moves.ulti.name}, saat bar biru penuh${hero.moves.ulti.once ? ' (sekali per ronde)' : ''}` : 'Pamungkas, saat bar biru penuh'],
  ]
  return (
    <div className="flex w-full flex-col items-center gap-1 text-sm leading-tight">
      <table className="text-left">
        {!solo && (
          <thead>
            <tr>
              <th className="pr-3 text-[#FFD43B]">Pemain 1</th>
              <th className="pr-3 text-[#66D9E8]">Pemain 2</th>
              <th />
            </tr>
          </thead>
        )}
        <tbody>
          {rows.map(([k, text]) => (
            <tr key={k}>
              {cols.map((c, i) => (
                <td key={i} className="py-0.5 pr-3">
                  <Cap>{c[k]}</Cap>
                </td>
              ))}
              <td>{text}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="opacity-80">
        Turun dari batu: tangkis + loncat.{solo ? ` ${hero.trait}.` : ' Pemain 2 juga bisa pakai 1 2 5 3 di numpad.'}
      </p>
    </div>
  )
}
