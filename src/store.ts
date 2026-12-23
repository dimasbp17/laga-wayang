import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { ArenaId } from './art/latar'
import type { Level } from './core/ai'
import type { HeroId } from './core/heroes'

export type Screen = 'title' | 'pick' | 'fight'
interface AppState {
  screen: Screen
  go: (screen: Screen) => void
  /** Layar pembuka sudah dilewati (audio boleh berbunyi, pembuka tidak diputar lagi) */
  opened: boolean
  open: () => void
}
/** Navigasi (tidak disimpan). */
export const useApp = create<AppState>()((set) => ({ screen: 'title', go: (screen) => set({ screen }), opened: false, open: () => set({ opened: true }) }))

export type Mode = 'komputer' | 'berdua'
interface Choices {
  mode: Mode
  level: Level
  heroes: [HeroId, HeroId]
  /** 'acak' = arena berganti sendiri tiap laga */
  arena: ArenaId | 'acak'
  /** Tampilkan bantuan tombol keyboard di bawah arena */
  help: boolean
  sound: boolean
}
/** Pilihan terakhir saja; pertandingan tidak disimpan. */
export const useLaga = create<Choices & { set: (s: Partial<Choices>) => void }>()(
  persist((set) => ({ mode: 'komputer', level: 'mudah', heroes: ['gatotkaca', 'hanoman'], arena: 'acak', help: true, sound: true, set }), { name: 'laga-wayang' }),
)
