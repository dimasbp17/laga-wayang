/** Gambar kecil yang dipakai berulang: api obor & anak panah. Titik (0,0) = titik tumpu. */
import type { ShotKind } from '../core/heroes'
import { demonHead, shape } from './hero'

type C = CanvasRenderingContext2D
/** x, y, lebar, tinggi */
export type Box = [number, number, number, number]

function halo(c: C, r: number, color: string) {
  const g = c.createRadialGradient(0, 0, 3, 0, 0, r)
  g.addColorStop(0, 'rgba(255, 245, 200, 0.95)')
  g.addColorStop(1, `rgba(${color}, 0)`)
  c.fillStyle = g
  c.fillRect(-r, -r, r * 2, r * 2)
}

export const PROPS: Record<'flame' | ShotKind, { box: Box; draw: (c: C) => void }> = {
  flame: {
    box: [-18, -36, 36, 42],
    draw(c) {
      shape(c, 'M-9 2C-15 -12 -4 -16 -2 -32C8 -20 14 -12 9 2Z', '#FF7A1A', 0)
      shape(c, 'M-5 2C-8 -7 -1 -10 0 -19C6 -11 8 -6 5 2Z', '#FFE27A', 0)
    },
  },
  sarotama: {
    box: [-42, -12, 68, 24],
    draw(c) {
      shape(c, 'M-34 -1.6H8V1.6H-34Z', '#8A5A2E', 3)
      shape(c, 'M4 -6L20 0L4 6Z', '#DCE3EC', 3)
      shape(c, 'M-36 -6L-24 0L-36 6L-30 0Z', '#4DABF7', 2.4)
    },
  },
  pasopati: {
    box: [-68, -48, 118, 96],
    draw(c) {
      const g = c.createRadialGradient(0, 0, 4, 0, 0, 46)
      g.addColorStop(0, 'rgba(255, 250, 210, 0.95)')
      g.addColorStop(1, 'rgba(90, 170, 255, 0)')
      c.fillStyle = g
      c.fillRect(-46, -46, 92, 92)
      shape(c, 'M-62 -3H8V3H-62Z', '#8A5A2E', 3)
      // Pasopati bermata panah bulan sabit
      shape(c, 'M6 0C6 -14 18 -26 34 -26C22 -16 20 -8 20 0C20 8 22 16 34 26C18 26 6 14 6 0Z', '#FFE066', 4)
    },
  },
  wave: {
    box: [-40, -78, 80, 86],
    draw(c) {
      shape(c, 'M-34 2L-26 -24L-14 -14L-4 -50L8 -26L18 -70L32 2Z', '#B98A66', 4)
      shape(c, 'M-22 2L-14 -8L-2 -30L6 -14L18 -46L26 2Z', '#F2B632', 0)
    },
  },
  surya: {
    box: [-48, -22, 76, 44],
    draw(c) {
      halo(c, 22, '255, 160, 50')
      shape(c, 'M-36 -1.8H8V1.8H-36Z', '#B9771A', 3)
      shape(c, 'M-40 -7L-26 0L-40 7L-33 0Z', '#FF8A2B', 2.4)
      // Mata panah berbentuk matahari kecil
      shape(c, 'M22 0L12 3.6L13 11L6.6 6.6L0 9L2.4 2.6L-2 0L2.4 -2.6L0 -9L6.6 -6.6L13 -11L12 -3.6Z', '#FFE066', 2.6)
    },
  },
  kunta: {
    box: [-104, -56, 176, 112],
    draw(c) {
      halo(c, 54, '255, 110, 40')
      shape(c, 'M-96 -3.4H14V3.4H-96Z', '#8E1F1A', 3.4)
      shape(c, 'M-100 -11L-78 0L-100 11L-88 0Z', '#FFB02E', 3)
      shape(c, 'M-6 -8H4V8H-6ZM-26 -5H-20V5H-26Z', '#F2B632', 2.6)
      // Mata tombak Kunta: menyala dengan dua sayap api
      shape(c, 'M4 0C2 -12 -4 -22 -16 -30C6 -28 22 -20 30 -10L64 0L30 10C22 20 6 28 -16 30C-4 22 2 12 4 0Z', '#FF7A1A', 4)
      shape(c, 'M10 0C10 -7 12 -11 18 -12L54 0L18 12C12 11 10 7 10 0Z', '#FFF3B0', 0)
    },
  },
  muka: { box: [-34, -30, 60, 62], draw: demonHead },
}
