/** Efek: percikan, debu, api, guncangan layar, spanduk jurus. Datanya murni; `paintBits` melukisnya lewat Graphics Phaser. */
import type Phaser from 'phaser'
import { GOLD } from '../art/hero'
import type { Buff, ShotKind } from '../core/heroes'
import { sizeOf, type GameEvent, type World } from '../core/logic'
import { rgb } from './paint'

interface Bit {
  kind: 'spark' | 'dust' | 'ring' | 'fire' | 'star' | 'streak'
  x: number
  y: number
  vx: number
  vy: number
  life: number
  max: number
  size: number
  color: string
}

export interface Fx {
  bits: Bit[]
  shake: number
  /** Spanduk jurus pamungkas */
  banner: { text: string; sub: string; color: string; left: boolean; t: number } | null
  /** Darah tertinggal (animasi berkurang) */
  ghost: [number, number]
}
export const newFx = (): Fx => ({ bits: [], shake: 0, banner: null, ghost: [1, 1] })

export const rnd = (a: number, b: number) => a + Math.random() * (b - a)
export function add(fx: Fx, n: number, make: () => Partial<Bit> & Pick<Bit, 'kind' | 'x' | 'y' | 'life' | 'size' | 'color'>) {
  for (let i = 0; i < n && fx.bits.length < 150; i++) {
    const b = make()
    fx.bits.push({ vx: 0, vy: 0, max: b.life, ...b })
  }
}

export function react(fx: Fx, w: World, ev: GameEvent[]) {
  for (const e of ev) {
    const { x, y, power: p } = e
    const hero = w.f[e.who].hero
    if (e.k === 'hit') {
      fx.shake = Math.max(fx.shake, Math.min(14, p * 0.55))
      add(fx, 1, () => ({ kind: 'star', x, y, life: 12, size: 20 + p * 1.6, color: '#FFF3B0' }))
      add(fx, 5 + Math.round(p / 2), () => ({ kind: 'spark', x, y, vx: rnd(-7, 7), vy: rnd(-8, 3), life: rnd(14, 26), size: rnd(2, 5), color: Math.random() < 0.5 ? '#FFD43B' : '#FF922B' }))
    } else if (e.k === 'block') add(fx, 5, () => ({ kind: 'spark', x, y, vx: rnd(-5, 5), vy: rnd(-5, 2), life: 14, size: 3, color: '#A5D8FF' }))
    else if (e.k === 'break') {
      fx.shake = 10
      add(fx, 1, () => ({ kind: 'ring', x, y, life: 20, size: 70, color: '#74C0FC' }))
      add(fx, 14, () => ({ kind: 'spark', x, y, vx: rnd(-8, 8), vy: rnd(-8, 4), life: 24, size: 5, color: '#74C0FC' }))
    } else if (e.k === 'land' || e.k === 'jump') add(fx, p > 5 ? 9 : 4, () => ({ kind: 'dust', x: x + rnd(-14, 14), y: y - 3, vx: rnd(-2.4, 2.4), vy: rnd(-1.2, 0), life: 20, size: rnd(5, 10), color: '#E8C9A4' }))
    else if (e.k === 'slam') {
      fx.shake = 16
      add(fx, 2, () => ({ kind: 'ring', x, y: y - 6, life: rnd(18, 30), size: 150, color: GOLD }))
      add(fx, 20, () => ({ kind: 'dust', x: x + rnd(-60, 60), y: y - 4, vx: rnd(-7, 7), vy: rnd(-5, 0), life: rnd(20, 36), size: rnd(7, 15), color: '#D9B48C' }))
    } else if (e.k === 'shot') add(fx, 1, () => ({ kind: 'ring', x, y, life: 14, size: 18 + p, color: '#FFE9A8' }))
    else if (e.k === 'ulti') {
      fx.banner = { text: hero.moves.ulti.name, sub: hero.name, color: hero.color, left: e.who === 0, t: 60 }
      add(fx, 1, () => ({ kind: 'ring', x, y, life: 26, size: 120, color: '#FFF3B0' }))
    } else if (e.k === 'buff') {
      const color = AURA[w.f[e.who].buff?.def.id ?? 'otot']
      fx.shake = Math.max(fx.shake, p * 0.4)
      add(fx, 2, () => ({ kind: 'ring', x, y: y + rnd(-14, 14), life: rnd(16, 28), size: 60 + p * 2, color }))
      add(fx, 8 + p / 2, () => ({ kind: 'spark', x, y, vx: rnd(-8, 8), vy: rnd(-9, 3), life: rnd(16, 32), size: rnd(2, 5), color }))
    } else if (e.k === 'ko') {
      // Waktu habis: tidak ada yang tumbang, jadi tanpa ledakan
      if (w.f[e.who].hp > 0) continue
      fx.shake = 24
      add(fx, 1, () => ({ kind: 'star', x, y, life: 22, size: 110, color: '#FFF3B0' }))
      add(fx, 3, () => ({ kind: 'ring', x, y, life: rnd(20, 40), size: rnd(110, 260), color: Math.random() < 0.5 ? '#FFF3B0' : '#FF922B' }))
      add(fx, 46, () => ({ kind: 'spark', x, y, vx: rnd(-15, 15), vy: rnd(-15, 5), life: rnd(26, 56), size: rnd(2, 7), color: Math.random() < 0.5 ? '#FFD43B' : '#FF6B1A' }))
    } else if (e.k === 'revive') {
      fx.shake = 14
      fx.banner = { text: hero.moves.ulti.name, sub: `${hero.name} bangkit lagi!`, color: '#37D67A', left: e.who === 0, t: 75 }
      add(fx, 3, () => ({ kind: 'ring', x, y: y + rnd(-10, 40), life: rnd(22, 40), size: rnd(90, 170), color: '#8CF5B5' }))
      add(fx, 26, () => ({ kind: 'fire', x: x + rnd(-46, 46), y: y + rnd(-20, 60), vy: rnd(-5, -1.5), life: rnd(26, 50), size: rnd(8, 16), color: Math.random() < 0.6 ? '#37D67A' : '#B56BE8' }))
    }
  }
}

/** Warna aura tiap efek berjangka */
export const AURA: Record<Buff['id'], string> = {
  otot: '#FFC93C', hilang: '#A5D8FF', raksasa: '#F8F9FA', bandung: '#FF5A3C', pancasona: '#37D67A', zirah: '#FF9A3C',
}

/** Ekor api senjata lempar: jumlah per langkah, sebaran, ukuran, dua warna */
const TRAILS: Partial<Record<ShotKind, [number, number, number, string, string]>> = {
  pasopati: [2, 12, 14, '#74C0FC', '#FFE066'],
  surya: [1, 5, 9, '#FF8A2B', '#FFE066'],
  kunta: [4, 15, 19, '#FF5A1F', '#FFD43B'],
  muka: [1, 8, 10, '#8A3FC0', '#D9A6FF'],
}

/** Jejak jurus yang sedang berlangsung + gerak partikel. Dipanggil sekali per langkah permainan. */
export function advance(fx: Fx, w: World) {
  for (const f of w.f) {
    const size = sizeOf(f)
    // Aura naik dari kaki selama efek berlaku; yang menghilang tidak meninggalkan jejak
    if (f.buff && f.buff.def.id !== 'hilang' && w.t % 4 === 0) {
      const color = AURA[f.buff.def.id]
      add(fx, 1, () => ({ kind: 'fire', x: f.x + rnd(-34, 34) * size, y: f.y - rnd(0, 60) * size, vy: rnd(-2.6, -1.2), life: rnd(18, 32), size: rnd(4, 9) * size, color }))
    }
    if (f.burn > 0 && w.t % 2 === 0) add(fx, 1, () => ({ kind: 'fire', x: f.x + rnd(-22, 22), y: f.y - rnd(10, 90), vy: rnd(-3, -1), life: rnd(12, 22), size: rnd(6, 12), color: Math.random() < 0.4 ? '#FFD43B' : '#FF6B1A' }))
    if (!f.act) continue
    const { id, t } = f.act
    const h = f.hero.id
    const at = (dx: number, dy: number) => ({ x: f.x + dx * f.face, y: f.y + dy })
    if (h === 'gatotkaca' && ((id === 'ulti' && t > 11 && t < 24) || f.act.dive)) add(fx, 2, () => ({ kind: 'fire', ...at(rnd(-20, 40), rnd(-78, -40)), vx: -f.vx * 0.15, vy: rnd(-1, 1), life: 16, size: rnd(8, 15), color: '#FFC93C' }))
    if (h === 'hanoman' && f.act.dive) add(fx, 1, () => ({ kind: 'streak', ...at(rnd(-30, 20), rnd(-80, -20)), vx: f.vx * 0.4, life: 12, size: rnd(30, 60), color: '#E3FAFF' }))
    if (h === 'hanoman' && id === 'skill2' && t > 10 && t < 34) {
      const a = t * 0.42
      add(fx, 3, () => ({ kind: 'fire', x: f.x + Math.cos(a + rnd(-0.5, 0.5)) * 76 * size, y: f.y + (Math.sin(a + rnd(-0.5, 0.5)) * 42 - 55) * size, vy: -1.4, life: 20, size: rnd(10, 19), color: Math.random() < 0.4 ? '#FFD43B' : '#FF6B1A' }))
    }
    // Kunta menghimpun api sebelum dilepas
    if (h === 'karna' && id === 'ulti' && t > 6 && t < 60) {
      const a = rnd(0, Math.PI * 2)
      add(fx, 2, () => ({ kind: 'fire', ...at(34 + Math.cos(a) * 60, -66 + Math.sin(a) * 60), vx: -Math.cos(a) * 3.4, vy: -Math.sin(a) * 3.4, life: 17, size: rnd(6, 12), color: Math.random() < 0.5 ? '#FF7A1A' : '#FFD43B' }))
    }
    if (h === 'bima' && id === 'skill' && t > 12 && t < 23) add(fx, 1, () => ({ kind: 'streak', ...at(rnd(20, 60), rnd(-96, -56)), vx: f.vx * 0.3, life: 10, size: rnd(26, 46), color: '#FFF3D6' }))
  }
  for (const s of w.shots) {
    const trail = TRAILS[s.kind]
    if (!trail) continue
    const [n, spread, size, a, b] = trail
    add(fx, n, () => ({ kind: 'fire', x: s.x - Math.sign(s.vx) * rnd(0, 40), y: s.y + rnd(-spread, spread), vx: s.vx * 0.2, life: 16, size: rnd(size / 2, size), color: Math.random() < 0.5 ? a : b }))
  }
  tick(fx)
  if (fx.banner && --fx.banner.t <= 0) fx.banner = null
  w.f.forEach((f, i) => {
    const now = Math.max(0, f.hp) / f.hero.hp
    fx.ghost[i] = now > fx.ghost[i] ? now : Math.max(now, fx.ghost[i] - 0.006)
  })
}

/** Gerak partikel & redanya guncangan, satu langkah */
export function tick(fx: Fx) {
  fx.bits = fx.bits.filter((b) => {
    b.x += b.vx
    b.y += b.vy
    if (b.kind === 'spark') b.vy += 0.4
    return --b.life > 0
  })
  fx.shake *= 0.86
}

export function paintBits(g: Phaser.GameObjects.Graphics, bits: Bit[]) {
  for (const b of bits) {
    const k = b.life / b.max
    const alpha = Math.min(1, k * 1.6)
    const color = rgb(b.color)
    if (b.kind === 'ring') {
      const d = b.size * (1.1 - k) * 2
      g.lineStyle(9 * k + 1, color, alpha).strokeEllipse(b.x, b.y, d, d * 0.55)
    } else if (b.kind === 'star') {
      g.fillStyle(color, alpha).beginPath()
      for (let i = 0; i < 16; i++) {
        const r = (i % 2 ? 0.42 : 1) * b.size * (0.6 + (1 - k) * 0.7)
        const a = (i * Math.PI) / 8 + b.x
        const [x, y] = [b.x + Math.cos(a) * r, b.y + Math.sin(a) * r]
        if (i) g.lineTo(x, y)
        else g.moveTo(x, y)
      }
      g.closePath().fillPath()
    } else if (b.kind === 'streak') g.lineStyle(4 * k, color, alpha).lineBetween(b.x - b.size / 2, b.y, b.x + b.size / 2, b.y)
    else {
      const r = b.kind === 'spark' ? b.size : b.kind === 'fire' ? b.size * k : b.size * (1.4 - k * 0.6)
      g.fillStyle(color, b.kind === 'dust' ? alpha * 0.6 : alpha).fillCircle(b.x, b.y, Math.max(0.5, r))
    }
  }
}
