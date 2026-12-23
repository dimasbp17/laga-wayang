/** Gambar pahlawan bergaya wayang di kanvas: rangka sendi sederhana + pose per gerakan. */
import type { HeroId } from '../core/heroes'
import { faceSpot, type Fighter } from '../core/logic'

type C = CanvasRenderingContext2D
export const LINE = '#2A1A1E'
export const GOLD = '#F2B632'
const GOLD_DARK = '#B9771A'

/** Garis tepi terang di luar garis hitam, supaya pahlawan tidak menyaru dengan latar arena */
const RIM = '#FFF6DF'
/** Tebal garis tepi yang sedang dilukis; 0 = melukis pahlawannya. Saat > 0 hanya garis luar yang digambar. */
let rim = 0
/** Garis setipis ini hanya dipakai detail di dalam badan, jadi tidak perlu garis tepi */
const INNER = 2.2

const paths = new Map<string, Path2D>()
const path = (d: string) => {
  let p = paths.get(d)
  if (!p) {
    // Kain yang berayun menghasilkan banyak bentuk berbeda; jangan sampai menumpuk
    if (paths.size > 800) paths.clear()
    paths.set(d, (p = new Path2D(d)))
  }
  return p
}
/** Bentuk berisi warna dengan garis tepi */
export function shape(c: C, d: string, fill: string, line = 3) {
  if (rim && line <= INNER) return
  const p = path(d)
  if (line) {
    c.strokeStyle = rim ? RIM : LINE
    c.lineWidth = line + rim * 2
    c.stroke(p)
  }
  if (rim) return
  c.fillStyle = fill
  c.fill(p)
}
function stroke(c: C, d: string, color: string, width: number) {
  if (rim && (color !== LINE || width <= INNER)) return
  c.strokeStyle = rim ? RIM : color
  c.lineWidth = width + rim * 2
  c.stroke(path(d))
}
function dot(c: C, x: number, y: number, r: number, fill: string, line = 0) {
  if (rim && line <= INNER) return
  c.beginPath()
  c.arc(x, y, r, 0, Math.PI * 2)
  if (line) {
    c.strokeStyle = rim ? RIM : LINE
    c.lineWidth = line + rim * 2
    c.stroke()
  }
  if (rim) return
  c.fillStyle = fill
  c.fill()
}

/** Sudut derajat: 0 = lurus ke bawah, positif = ke depan. [pangkal, tekukan tambahan] */
type Limb = [number, number]
export interface Pose {
  armF: Limb
  armB: Limb
  legF: Limb
  legB: Limb
  lean: number
  /** Badan turun (jongkok) */
  low: number
  /** Putaran seluruh badan */
  rot: number
}
const P = (armF: Limb, armB: Limb, legF: Limb, legB: Limb, lean = 0, low = 0, rot = 0): Pose => ({ armF, armB, legF, legB, lean, low, rot })
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const mixLimb = (a: Limb, b: Limb, t: number): Limb => [mix(a[0], b[0], t), mix(a[1], b[1], t)]
const blend = (a: Pose, b: Pose, t: number): Pose => ({
  armF: mixLimb(a.armF, b.armF, t), armB: mixLimb(a.armB, b.armB, t), legF: mixLimb(a.legF, b.legF, t), legB: mixLimb(a.legB, b.legB, t),
  lean: mix(a.lean, b.lean, t), low: mix(a.low, b.low, t), rot: mix(a.rot, b.rot, t),
})

const STAND = P([42, 62], [18, 78], [16, -12], [-18, -8], 4, 2)
type Keys = [number, Pose][]
const WIND = P([-70, 70], [50, 50], [26, -28], [-22, -14], -8, 5)
const PUNCH = P([88, 2], [-40, 60], [38, -22], [-34, -4], 14, 6)
const CROSS = P([-30, 90], [90, 0], [30, -18], [-38, -4], 18, 6)
const UPPER_A = P([10, 40], [40, 60], [40, -52], [-24, -30], 14, 14)
const UPPER_B = P([150, 10], [-50, 40], [20, -4], [-30, -4], -8, -2)
const AIM = P([20, 118], [92, 0], [24, -14], [-28, -6], -4, 4)
const LOOSE = P([-40, 60], [92, 0], [24, -14], [-28, -6], 2, 4)
const OVER_A = P([190, -14], [160, 20], [24, -40], [-30, -36], -18, 0)
const OVER_B = P([62, -6], [48, 0], [52, -62], [-36, -30], 34, 16)
const KICK_A = P([60, 60], [-50, 40], [30, -80], [-20, -40], -4, 6)
const KICK_B = P([-40, 40], [-80, 30], [96, -4], [10, -70], -30, 0)

/** Pose kunci: [frame, pose] */
const MOVES: Record<string, Keys> = {
  // Jurus yang memberi efek pada diri sendiri: menghimpun tenaga, lalu membentangkan tangan
  buff: [[0, STAND], [9, P([20, 100], [10, 100], [40, -56], [-26, -40], 12, 14)], [14, P([118, 16], [-118, -16], [34, -20], [-36, -8], -8, 0)], [20, P([118, 16], [-118, -16], [34, -20], [-36, -8], -8, 0)], [28, STAND]],
  light1: [[0, STAND], [4, WIND], [8, PUNCH], [13, PUNCH], [20, STAND]],
  light2: [[0, PUNCH], [4, WIND], [8, CROSS], [13, CROSS], [20, STAND]],
  light3: [[0, CROSS], [7, UPPER_A], [13, UPPER_B], [20, UPPER_B], [32, STAND]],
  air: [[0, STAND], [4, KICK_A], [8, KICK_B], [16, KICK_B], [24, STAND]],
  'gatotkaca.skill': [[0, P([20, 40], [20, 40], [46, -70], [-10, -60], 10, 18)], [6, P([170, 0], [-10, 10], [4, -6], [-14, -4], 0, 0)], [25, P([170, 0], [-10, 10], [4, -6], [-14, -4], 0, 0)], [30, P([176, 0], [160, 0], [-8, -8], [8, -20], 0, 0, 125)], [59, P([176, 0], [160, 0], [-8, -8], [8, -20], 0, 0, 125)], [60, OVER_B], [70, OVER_B], [86, STAND]],
  'gatotkaca.ulti': [[0, STAND], [10, P([-95, 80], [70, 40], [40, -50], [-24, -30], -10, 12)], [13, P([92, 0], [-60, 50], [50, -30], [-58, -6], 30, 6)], [28, P([92, 0], [-60, 50], [50, -30], [-58, -6], 30, 6)], [50, STAND]],
  'arjuna.skill': [[0, STAND], [6, AIM], [12, AIM], [14, LOOSE], [18, AIM], [20, AIM], [22, LOOSE], [26, AIM], [28, AIM], [30, LOOSE], [37, LOOSE], [46, STAND]],
  'arjuna.ulti': [[0, STAND], [10, AIM], [29, AIM], [31, LOOSE], [46, LOOSE], [62, STAND]],
  'bima.skill': [[0, STAND], [10, P([-30, 110], [60, 50], [44, -56], [-26, -32], -6, 14)], [14, P([86, 4], [-60, 40], [58, -36], [-56, -6], 26, 8)], [24, P([86, 4], [-60, 40], [58, -36], [-56, -6], 26, 8)], [44, STAND]],
  'bima.skill2': [[0, STAND], [8, P([40, 30], [40, 30], [48, -76], [-14, -60], 16, 20)], [16, OVER_A], [31, OVER_A], [36, OVER_B], [52, OVER_B], [74, STAND]],
  // Dua tebasan pedang: dari atas ke bawah, lalu menyabet ke atas
  'rahwana.skill': [[0, STAND], [9, OVER_A], [15, OVER_B], [21, P([24, -10], [-50, 40], [46, -50], [-34, -20], 24, 12)], [30, P([138, 4], [-60, 40], [34, -14], [-44, -6], -4, 0)], [35, P([150, 6], [-60, 40], [30, -12], [-40, -6], -8, 0)], [48, STAND]],
  'rahwana.skill2': [[0, STAND], [12, P([20, 100], [10, 100], [40, -56], [-26, -40], 12, 14)], [24, P([118, 16], [-118, -16], [34, -20], [-36, -8], -8, 0)], [80, P([118, 16], [-118, -16], [34, -20], [-36, -8], -8, 0)], [98, STAND]],
  'karna.skill': [[0, STAND], [8, AIM], [16, AIM], [18, LOOSE], [27, LOOSE], [38, STAND]],
  'karna.ulti': [[0, STAND], [14, AIM], [59, AIM], [62, LOOSE], [80, LOOSE], [98, STAND]],
  'hanoman.skill': [[0, STAND], [4, UPPER_A], [9, P([150, 10], [130, 20], [6, -8], [-16, -10], 4, 0)], [17, KICK_A], [21, KICK_B], [41, KICK_B], [46, UPPER_A], [58, STAND]],
  'hanoman.skill2': [[0, STAND], [8, P([10, 60], [10, 60], [46, -70], [-14, -60], 20, 18)], [12, P([92, 0], [-92, 0], [30, -40], [-30, -20], 0, 4)], [33, P([92, 0], [-92, 0], [30, -40], [-30, -20], 0, 4)], [46, STAND]],
}

function sample(keys: Keys, t: number): Pose {
  for (let i = 1; i < keys.length; i++) {
    const [t0, a] = keys[i - 1]
    const [t1, b] = keys[i]
    if (t <= t1) {
      const k = Math.max(0, Math.min(1, (t - t0) / Math.max(1, t1 - t0)))
      return blend(a, b, k * k * (3 - 2 * k))
    }
  }
  return keys[keys.length - 1][1]
}

/** Pose serangan pada frame `t`. Gerakan yang lebih lambat memakai pose yang sama, direntangkan. */
function poseAct(f: Fighter, t: number): Pose {
  const { id } = f.act!
  const keys = MOVES[`${f.hero.id}.${id}`] ?? (f.hero.moves[id].buff && MOVES.buff) ?? MOVES[id] ?? MOVES.light3
  return sample(keys, (t / f.hero.moves[id].dur) * keys[keys.length - 1][0])
}

/** Pose petarung saat ini. `time` = detik, untuk gerakan napas & lari. */
export function poseOf(f: Fighter, time: number): Pose {
  if (f.down > 0) {
    const up = Math.max(0, 1 - f.down / 10)
    return blend(P([-60, 20], [60, 20], [14, -20], [-6, -10], 0, 0, -88), UPPER_A, up)
  }
  if (f.hp <= 0 && f.ground) return P([-60, 20], [60, 20], [14, -20], [-6, -10], 0, 0, -88)
  if (f.knocked) return P([70, 30], [100, 20], [50, -30], [70, -50], -20, 0, -48)
  if (f.stun > 0) return P([-20, 50], [-40, 40], [26, -10], [-14, -24], -24, 4)
  if (f.act) return poseAct(f, f.act.t)
  if (f.guard) return P([70, 92], [58, 96], [30, -34], [-26, -22], -6, 9)
  if (!f.ground) {
    if (f.gliding) return P([62, 14], [-62, -14], [-8, -20], [-26, -16], 22, 0)
    return f.vy < 0 ? P([120, 30], [-30, 40], [46, -74], [-12, -34], 6, 0) : P([110, 20], [-90, 20], [30, -36], [-26, -30], 4, 0)
  }
  if (Math.abs(f.vx) > 0.7) {
    // Fase lari mengikuti jarak, jadi kaki tidak tergelincir
    const s = Math.sin((f.x * f.face) / 17)
    const k = Math.cos((f.x * f.face) / 17)
    return P([40 - s * 48, 70], [40 + s * 48, 70], [s * 46 + 6, -18 - Math.max(0, k) * 58], [-s * 46 + 6, -18 - Math.max(0, -k) * 58], 14, 3 + Math.abs(s) * 3)
  }
  const b = Math.sin(time * 3.2)
  return { ...STAND, armF: [42 + b * 3, 62], armB: [18 - b * 3, 78], legF: [17 + b, -14 - b * 2], legB: [-17 - b, -10 - b * 2] }
}

interface Look {
  scale: number
  /** Kulit: dasar, bayangan, kilau */
  skin: string
  shade: string
  hi: string
  /** Kekar badan: 1 = biasa */
  bulk: number
  hair: string
  hairHi: string
  cloth: string
  clothShade: string
  /** Celana (kosong = kaki telanjang) */
  pants?: string
  pantsShade?: string
  sash: string
  gem: string
  trail: string
}
const LOOKS: Record<HeroId, Look> = {
  gatotkaca: {
    scale: 0.96, skin: '#D9945A', shade: '#A8623A', hi: '#F4BE86', bulk: 1.14, hair: '#1D1826', hairHi: '#5B4C78',
    cloth: '#B3202C', clothShade: '#7D1322', pants: '#2B2A4A', pantsShade: '#1B1A33', sash: '#D7263D', gem: '#E03131', trail: '#FFD75A',
  },
  arjuna: {
    scale: 0.94, skin: '#F2C79A', shade: '#CB9264', hi: '#FFE6C6', bulk: 0.92, hair: '#1D1826', hairHi: '#4F5E8C',
    cloth: '#2563C9', clothShade: '#173F8A', pants: '#22335E', pantsShade: '#162344', sash: '#3FA7E0', gem: '#4DABF7', trail: '#BFE6FF',
  },
  bima: {
    scale: 1.08, skin: '#96603C', shade: '#653A24', hi: '#C08A5E', bulk: 1.36, hair: '#17131D', hairHi: '#54465F',
    cloth: '#F4F1EA', clothShade: '#C9C2B4', sash: '#C5282F', gem: '#E03131', trail: '#FFB057',
  },
  hanoman: {
    scale: 0.92, skin: '#F7F4EE', shade: '#BFC3D2', hi: '#FFFFFF', bulk: 1.02, hair: '#F7F4EE', hairHi: '#FFFFFF',
    cloth: '#D43B34', clothShade: '#961F25', pants: '#3A2B52', pantsShade: '#271B3B', sash: '#F08C2E', gem: '#2F9E44', trail: '#D8FBFF',
  },
  rahwana: {
    scale: 1.08, skin: '#C2503C', shade: '#852B2C', hi: '#EE8A66', bulk: 1.3, hair: '#1B1220', hairHi: '#5C3A6E',
    cloth: '#6A2C9A', clothShade: '#431866', pants: '#2B1B3D', pantsShade: '#1B1029', sash: '#2F9E6A', gem: '#37D67A', trail: '#D9A6FF',
  },
  karna: {
    scale: 0.96, skin: '#DDA06A', shade: '#AC6C40', hi: '#F8CB98', bulk: 1.02, hair: '#241820', hairHi: '#6B4A4A',
    cloth: '#F4EBDA', clothShade: '#CDBB9C', pants: '#8A2F1C', pantsShade: '#5E1D13', sash: '#E8641F', gem: '#FF6B2C', trail: '#FFD08A',
  },
}
const GOLD_HI = '#FFE99A'
/** Pemanah: busur di tangan jauh, keris di tangan dekat. Anak panahnya mengikuti `shots` di `heroes.ts`. */
const ARCHERS: Partial<Record<HeroId, true>> = { arjuna: true, karna: true }

const rad = (d: number) => (d * Math.PI) / 180
const ARM = [19, 18] as const
const LEG = [26, 25] as const
const TORSO = 38

/** Ruas badan sebagai bentuk berotot; dihitung sekali per pahlawan supaya Path2D bisa dipakai ulang. */
interface Part {
  body: string
  dark: string
  light: string
}
/** `t`, `m`, `e` = setengah lebar di pangkal, perut otot, ujung (depan & belakang boleh beda) */
function part(len: number, t: number, back: number, front: number, e: number): Part {
  const n = (v: number) => v.toFixed(1)
  const left = `C${n(-back)} ${n(len * 0.22)} ${n(-back * 0.92)} ${n(len * 0.6)} ${n(-e)} ${n(len + 1)}`
  return {
    body: `M${n(-t)} -3${left}H${n(e)}C${n(front * 0.95)} ${n(len * 0.66)} ${n(front)} ${n(len * 0.25)} ${n(t)} -3Q0 ${n(-t * 0.9 - 3)} ${n(-t)} -3Z`,
    dark: `M${n(-t)} -3${left}H${n(-e * 0.1)}C${n(-back * 0.2)} ${n(len * 0.6)} ${n(-back * 0.45)} ${n(len * 0.3)} ${n(-t * 0.35)} -4Z`,
    light: `M${n(front * 0.55)} ${n(len * 0.16)}Q${n(front * 0.68)} ${n(len * 0.36)} ${n(front * 0.5)} ${n(len * 0.58)}`,
  }
}
interface Geo {
  upper: Part
  fore: Part
  thigh: Part
  calf: Part
  torso: string
  torsoDark: string
  W: number
  w: number
}
const geos = new Map<HeroId, Geo>()
function geoOf(id: HeroId): Geo {
  let g = geos.get(id)
  if (g) return g
  const b = LOOKS[id].bulk
  const a = 5.6 * b
  const l = 7.4 * (0.45 + b * 0.55)
  const W = 15.5 * b
  const w = 9.4 * (0.35 + b * 0.65)
  const n = (v: number) => v.toFixed(1)
  const back = `M${n(-w)} 3C${n(-w - 1)} -8 ${n(-W - 1)} -15 ${n(-W)} -30C${n(-W + 1)} -37 -7 -40 -1 -41`
  g = {
    upper: part(ARM[0], a * 0.9, a * 1.3, a * 1.42, a * 0.74),
    fore: part(ARM[1], a * 0.74, a * 1.16, a * 1.12, a * 0.58),
    thigh: part(LEG[0], l * 0.98, l * 1.18, l * 1.3, l * 0.7),
    calf: part(LEG[1], l * 0.7, l * 1.3, l * 0.78, l * 0.46),
    torso: `${back}C8 -41 ${n(W - 1)} -39 ${n(W)} -30C${n(W + 1.5)} -20 ${n(w + 1.5)} -10 ${n(w)} 3Z`,
    torsoDark: `${back}C-6 -30 ${n(-W * 0.35)} -14 ${n(-w * 0.3)} 3Z`,
    W, w,
  }
  geos.set(id, g)
  return g
}

interface Joint {
  x: number
  y: number
  a: number
}
interface Rig {
  hipY: number
  shX: number
  shY: number
  handF: Joint
  handB: Joint
  footF: Joint
  footB: Joint
}
const reach = (x: number, y: number, [a, b]: Limb, [l1, l2]: readonly [number, number]): Joint => ({
  x: x + Math.sin(rad(a)) * l1 + Math.sin(rad(a + b)) * l2,
  y: y + Math.cos(rad(a)) * l1 + Math.cos(rad(a + b)) * l2,
  a: a + b,
})
/** Letak semua sendi. Di tanah, telapak yang paling rendah selalu menempel lantai. */
function rigOf(id: HeroId, pose: Pose, grounded: boolean): Rig {
  const b = LOOKS[id].bulk
  const hip = 4 * b
  const drop = Math.max(reach(0, 0, pose.legF, LEG).y, reach(0, 0, pose.legB, LEG).y)
  const hipY = grounded && !pose.rot ? -drop - 5 : -55 + pose.low
  const lean = rad(pose.lean)
  const shX = Math.sin(lean) * TORSO
  const shY = hipY - Math.cos(lean) * TORSO
  return {
    hipY, shX, shY,
    handF: reach(shX + 8 * b, shY + 7, pose.armF, ARM),
    handB: reach(shX - 8 * b, shY + 7, pose.armB, ARM),
    footF: reach(hip, hipY, pose.legF, LEG),
    footB: reach(-hip, hipY, pose.legB, LEG),
  }
}

/** Dua ruas (lengan/kaki) dengan garis tepi menyatu, bayangan di sisi belakang, kilau di depan. */
function limb(c: C, x: number, y: number, [a, b]: Limb, l1: number, p1: Part, p2: Part, c1: string[], c2: string[], far: boolean) {
  const x1 = x + Math.sin(rad(a)) * l1
  const y1 = y + Math.cos(rad(a)) * l1
  const at = (second: boolean, draw: () => void) => {
    c.save()
    c.translate(second ? x1 : x, second ? y1 : y)
    c.rotate(-rad(second ? a + b : a))
    draw()
    c.restore()
  }
  at(false, () => stroke(c, p1.body, LINE, 4.4))
  at(true, () => stroke(c, p2.body, LINE, 4.4))
  // Anggota badan yang jauh memakai warna bayangan supaya terbaca di belakang
  const paint = (p: Part, col: string[]) => {
    shape(c, p.body, far ? col[1] : col[0], 0)
    if (far) return
    shape(c, p.dark, col[1], 0)
    stroke(c, p.light, col[2], 1.9)
  }
  at(false, () => paint(p1, c1))
  at(true, () => paint(p2, c2))
}

function inJoint(c: C, j: Joint, draw: () => void) {
  c.save()
  c.translate(j.x, j.y)
  c.rotate(-rad(j.a))
  draw()
  c.restore()
}

/** Gelang emas lebar di pergelangan */
function cuff(c: C, w: number, gem: string, far: boolean) {
  shape(c, `M${(-w * 1.12).toFixed(1)} -9.5H${(w * 1.12).toFixed(1)}L${(w * 0.9).toFixed(1)} -1H${(-w * 0.9).toFixed(1)}Z`, far ? GOLD_DARK : GOLD, 2.6)
  if (far) return
  shape(c, `M${(-w * 1.12).toFixed(1)} -9.5H${(-w * 0.35).toFixed(1)}L${(-w * 0.3).toFixed(1)} -1H${(-w * 0.9).toFixed(1)}Z`, GOLD_DARK, 0)
  stroke(c, `M${(w * 0.75).toFixed(1)} -7.6L${(w * 0.62).toFixed(1)} -3`, GOLD_HI, 1.5)
  dot(c, w * 0.16, -5.2, 1.7, gem)
}

function fist(c: C, b: number, look: Look, far: boolean) {
  c.save()
  c.scale(b, b)
  shape(c, 'M-4.6 -1C-6.6 3 -5.6 9 -1 10C4 11 6.6 7.6 6 2.4C5.6 -1.6 -3 -4 -4.6 -1Z', far ? look.shade : look.skin, 4 / b)
  if (!far) {
    shape(c, 'M-4.6 -1C-6.6 3 -5.6 9 -1 10C-2.6 7 -2.6 2 -1.6 -2Z', look.shade, 0)
    stroke(c, 'M0.4 9.6V6.4M3 9.2V6.2', LINE, 1)
    stroke(c, 'M5.4 1.4C6.6 3.6 4.6 5.6 1.4 5', LINE, 1.2)
  }
  c.restore()
}

// ---------------------------------------------------------------------------
// Kepala
// ---------------------------------------------------------------------------
function humanFace(c: C, id: HeroId, look: Look, hurt: boolean) {
  const soft = id === 'arjuna'
  shape(c, 'M-12 -9C-8 -15 8 -15 12 -9L12.6 -4.6L20.4 3.4C20 5.2 16.6 5.4 15.6 5.6L17 8L15.4 10L15.8 12.6C14.4 17 9 18 3.6 16.6L-5 12C-11 8 -13 -2 -12 -9Z', look.skin, 4.4)
  shape(c, 'M-12 -9C-9.6 -13 -6 -14 -4 -14C-7 -4 -4 6 6 10.6C9 12 12 14.6 11 16.6C8 17.8 5.6 17.2 3.6 16.6L-5 12C-11 8 -13 -2 -12 -9Z', look.shade, 0)
  stroke(c, 'M14.4 -3.4L18.6 2', look.hi, 1.7)
  // Telinga
  shape(c, 'M-8 -3C-4 -6 -1.6 -2 -3 2C-4 6 -7.4 7 -8.6 3Z', look.skin, 2)
  stroke(c, 'M15.6 9.4L11.4 9.6', '#7E2A28', 1.9)
  if (hurt) stroke(c, 'M4.6 -4.6L12 -0.6M12 -4.6L5 -0.2', LINE, 2)
  else if (soft) {
    shape(c, 'M3.6 -1.8Q8 -5.6 14 -2.6Q9.4 1 3.6 -1.8Z', '#fff', 0)
    dot(c, 9.8, -2.2, 2.1, '#3B2A6B')
    dot(c, 10.4, -2.9, 0.7, '#fff')
    stroke(c, 'M2.6 -2Q8 -6.4 14.4 -3', LINE, 2)
  } else {
    shape(c, 'M3.6 -4L13.6 -1.8C12.6 1.2 6 1.6 3.6 -4Z', '#fff', 0)
    dot(c, 9.8, -1.2, 1.9, id === 'bima' ? '#8A1C1C' : '#4A2A10')
    dot(c, 10.4, -1.7, 0.6, '#fff')
    stroke(c, 'M2.8 -4.4L14 -2', LINE, 2.3)
  }
  if (soft) stroke(c, 'M2 -7.2Q8 -10.4 14 -6.6', LINE, 1.9)
  else stroke(c, 'M1.4 -9L8 -7.6L14.2 -4.8', LINE, id === 'bima' ? 4 : 3.2)
  if (id === 'gatotkaca') shape(c, 'M17.4 6.8C14 5.4 10.4 6.6 7.4 10.4C4.6 10.8 3.4 8.6 3.6 6.8C5.6 7.6 8.6 3.4 15.8 5.2Z', look.hair, 1)
  if (id === 'bima') {
    shape(c, 'M-7 2C-4 9 2 8 6.6 10.4L15.4 11C16.6 15 15 21 9 22.6C0 24 -8 17 -10 7Z', look.hair, 2)
    shape(c, 'M18 7C14 5 10 6 6.4 10.6C3 11.4 1.6 9 2 6.8C5 7.6 8.6 3 16 5.2Z', look.hair, 1)
    stroke(c, 'M1 14C4 18 8 19 11 18', look.hairHi, 1.4)
  }
}

function monkeyFace(c: C, look: Look, hurt: boolean) {
  // Surai putih di pipi & kepala
  shape(c, 'M9 -15C2 -20 -12 -18 -15 -8L-21 -7L-17 -2L-22 3L-16 5L-18 12L-11 11L-10 18L-3 14L3 18L7 12Z', look.skin, 4.4)
  shape(c, 'M-15 -8L-21 -7L-17 -2L-22 3L-16 5L-18 12L-11 11L-10 18L-3 14C-9 8 -11 -2 -8 -14C-12 -13 -14 -11 -15 -8Z', look.shade, 0)
  // Wajah & moncong
  shape(c, 'M4 -12C10 -14 14 -10 14 -5C19 -4 22.6 0 22 5C21.4 10 17 13.6 11 13C4 13 -1 9 -1 2C-1 -5 0 -10 4 -12Z', '#EFA383', 3)
  shape(c, 'M4 -12C1 -4 3 7 13 13C4 13.4 -1 9 -1 2C-1 -5 0 -10 4 -12Z', '#C9745C', 0)
  stroke(c, 'M21 1.6L18.4 1', LINE, 2)
  if (hurt) stroke(c, 'M5 -5.6L12 -2M12 -6L5.6 -1.6', LINE, 2)
  else {
    stroke(c, 'M20.6 7.4C17 9.6 13 9.4 10.4 7', LINE, 1.8)
    shape(c, 'M16.6 8.6L15.4 11.2L14 8.8Z', '#fff', 0.8)
    shape(c, 'M4 -5.4L13.6 -3.4C12.6 -0.4 6 -0.2 4 -5.4Z', '#fff', 0)
    dot(c, 10, -2.9, 1.8, '#2B6B2F')
    dot(c, 10.6, -3.4, 0.6, '#fff')
    stroke(c, 'M3 -5.8L14 -3.6', LINE, 2.2)
  }
  // Alis putih tebal
  shape(c, 'M1 -9.6L8 -9.4L15 -6L13.6 -4.6L7.6 -6.6L1.6 -6.6Z', '#fff', 1.6)
  // Telinga
  shape(c, 'M-10 -5C-4.6 -7 -3 -1 -5 3C-7 6 -11 4 -12 0C-12.4 -2.6 -12 -4 -10 -5Z', '#EFA383', 2.4)
}

/** Wajah raksasa: mata melotot, hidung besar, taring. Dipakai Rahwana dan sepuluh wajah Dasamuka. */
function demonFace(c: C, look: Look, hurt: boolean) {
  shape(c, 'M-13 -9C-9 -16 8 -16 13 -10L14 -5C20 -7 25.6 -2 24 3.6C23 6.4 20 7 18 7L19.4 10L17.4 12.8C17 19 10 21.6 3.6 19.6L-6 14C-12 9 -14 -2 -13 -9Z', look.skin, 4.4)
  shape(c, 'M-13 -9C-10 -13 -6 -15 -4 -15C-7 -4 -4 7 6 12.6C10 14.4 14 16 14.4 18.4C11 20.6 7 20.6 3.6 19.6L-6 14C-12 9 -14 -2 -13 -9Z', look.shade, 0)
  stroke(c, 'M16.4 -3.6C19.4 -4.4 22 -2.6 22 0', look.hi, 1.8)
  stroke(c, 'M22.4 4.4L19.4 4', LINE, 1.8)
  // Janggut, mulut menyeringai, taring
  shape(c, 'M-9 3C-7 9 -2 11 2 14L8 17.4L15 16.6C16 21 11 26.6 5 27C-3 26.6 -10 18 -11 8Z', look.hair, 2)
  shape(c, 'M4 10.6C9 13 14 12.4 18.6 9.8C18 15 14.6 17.4 10.4 16.8C7 16 5 14 4 10.6Z', '#5A0F1C', 1.6)
  shape(c, 'M13.4 16.4L15.6 8.2L17.6 14Z', '#fff', 1.2)
  shape(c, 'M6.4 14.6L8.4 8.6L10.6 16Z', '#fff', 1.2)
  shape(c, 'M19 7.4C15 5.4 10 6.4 5.4 11C1.6 11 0.6 7.6 1.6 5.4C4 7.4 8 3 17 5Z', look.hair, 1)
  if (hurt) stroke(c, 'M4.6 -5.4L13 -0.6M13 -5.6L5 -0.4', LINE, 2.4)
  else {
    dot(c, 9, -2.8, 4.9, '#FFF6C8', 2)
    dot(c, 10.6, -2.5, 2.3, '#C01818')
    dot(c, 11, -2.7, 0.9, '#1A0808')
  }
  stroke(c, 'M0 -8.4L7.4 -10L16 -5.6', look.hair, 4.4)
  // Telinga runcing beranting
  shape(c, 'M-7 -3C-5 -7 -11 -10 -14 -13C-14 -6 -13 2 -8.6 4C-5 4 -5 0 -7 -3Z', look.skin, 2.2)
  dot(c, -9, 7, 2.6, GOLD, 1.8)
}

/** Satu wajah Dasamuka: kepala raksasa bermahkota kecil dengan rambut berkobar. Titik (0,0) = tengah wajah. */
export function demonHead(c: C) {
  const look = LOOKS.rahwana
  c.save()
  c.scale(0.86, 0.86)
  c.translate(-3, -1)
  shape(c, 'M10 -13C2 -24 -14 -22 -17 -12L-30 -14L-22 -5L-33 1L-21 4L-28 14L-14 12L-10 19L-2 12Z', '#7B2FB5', 3.4)
  shape(c, 'M6 -12C0 -18 -12 -17 -14 -9L-23 -9L-17 -3L-24 2L-15 3L-18 9L-8 8Z', '#B56BE8', 0)
  demonFace(c, look, false)
  crown(c, look.gem, 0)
  c.restore()
}

/** Kipas sepuluh wajah saat Dasamuka; wajah yang sudah melesat hilang dari kipas. Dalam satuan dunia. */
function tenFaces(c: C, f: Fighter) {
  const { t } = f.act!
  const { shots } = f.hero.moves.skill2
  for (let m = 0; m < 10; m++) {
    const grow = Math.min(1, (t - 4 - m * 1.4) / 8)
    if (grow <= 0 || t >= shots![9 - m].at) continue
    const [x, y] = faceSpot(m)
    c.save()
    c.translate(6 + (x - 6) * grow, -118 + (y + 118) * grow)
    c.scale(grow, grow)
    glow(c, 0, 0, 34, '170, 90, 255')
    demonHead(c)
    c.restore()
  }
}

/** Jamang: mahkota emas di dahi dengan ukiran runcing */
function crown(c: C, gem: string, tall: number) {
  const t = tall
  shape(c, `M-13 -8L-15 ${-15 - t * 0.5}L-9 ${-13 - t * 0.3}L-6 ${-19 - t}L-1 ${-14 - t * 0.4}L3 ${-22 - t * 1.3}L7 ${-14 - t * 0.4}L12 ${-17 - t * 0.7}L13.4 -8Q1 -14 -13 -8Z`, GOLD, 3)
  shape(c, `M-13 -8L-15 ${-15 - t * 0.5}L-9 ${-13 - t * 0.3}L-6 ${-19 - t}L-3.6 ${-16.6 - t * 0.7}C-7 -13 -6 -11 -5 -10.6Q-9 -9.8 -13 -8Z`, GOLD_DARK, 0)
  stroke(c, `M3 ${-19 - t * 1.2}L4.6 -13M9.6 ${-14.6 - t * 0.5}L11 -10.4`, GOLD_HI, 1.4)
  stroke(c, 'M-12 -8.6Q1 -14 12.6 -8.4', GOLD_HI, 1.1)
  dot(c, 3, -14.2, 2.5, gem, 1.8)
  dot(c, 3.7, -15, 0.8, '#fff')
}

/** Makuta bersusun: raja raksasa bertingkat tiga berjambul ungu, Karna lebih ramping berbatu surya. */
function topong(c: C, king: boolean, look: Look) {
  if (king) shape(c, 'M-8 -10C-20 -14 -27 -6 -25 4L-32 8L-24 12L-27 21L-17 18L-12 25L-7 14L-7 2Z', look.hair, 4)
  else shape(c, 'M-7 -11C-20 -13 -25 -3 -22 7C-21 16 -13 20 -8 14C-12 11 -10 6 -6 5Z', look.hair, 4)
  stroke(c, king ? 'M-21 -4C-22 4 -20 12 -15 17' : 'M-19 -4C-20 4 -18 11 -13 14', look.hairHi, 2)
  const main = king ? '#6A2C9A' : '#C2401C'
  if (king) {
    shape(c, 'M-15 -12C-20 -27 -11 -35 -6 -38C-8 -46 -2 -50 0 -60C4 -50 9 -46 7 -38C12 -35 18 -26 13 -11Z', main, 4)
    shape(c, 'M-15 -12C-20 -27 -11 -35 -6 -38C-8 -46 -2 -50 0 -60C-1 -48 -5 -40 -4 -34C-8 -28 -9 -20 -7 -12Z', '#431866', 0)
    stroke(c, 'M-15.4 -25Q0 -32 14 -24M-7 -38Q1 -41 8 -38', GOLD, 4)
    dot(c, 0.4, -61, 3.6, look.gem, 2.2)
  } else {
    shape(c, 'M-13 -12C-17 -25 -9 -34 -2 -44C6 -36 15 -26 12 -11Z', main, 4)
    shape(c, 'M-13 -12C-17 -25 -9 -34 -2 -44C-4 -34 -8 -24 -6 -12Z', '#861F12', 0)
    stroke(c, 'M-13 -25Q0 -31 11.6 -24', GOLD, 3.6)
    dot(c, -2, -45, 3.4, GOLD, 2.2)
  }
  // Garuda mungkur di belakang makuta
  shape(c, 'M-10 -9C-15 -14 -23 -13 -26 -7L-33 -4.6L-26 -1.6C-24 3 -16 4.6 -10.6 2Z', GOLD, 2.6)
  shape(c, 'M-10.4 -1C-16 0 -22 -1 -26 -3L-26 -1.6C-24 3 -16 4.6 -10.6 2Z', GOLD_DARK, 0)
  dot(c, -21.4, -5.2, 1.7, look.gem, 1.2)
  crown(c, look.gem, king ? 5 : 1)
  // Kundala: anting besar pemberian Dewa Surya
  if (!king) {
    dot(c, -5.6, 9, 4.2, GOLD, 2.2)
    dot(c, -5.6, 9, 1.7, look.gem)
  }
}

/** Praba matahari di belakang kepala Karna */
function sunHalo(c: C, time: number) {
  c.save()
  c.translate(-4, -13)
  glow(c, 0, 0, 50, '255, 170, 60')
  c.rotate(time * 0.25)
  let d = ''
  for (let i = 0; i < 24; i++) {
    const a = (i * Math.PI) / 12
    const r = i % 2 ? 27 : 38
    d += `${i ? 'L' : 'M'}${(Math.cos(a) * r).toFixed(1)} ${(Math.sin(a) * r).toFixed(1)}`
  }
  shape(c, d + 'Z', GOLD, 3.6)
  dot(c, 0, 0, 25, '#F27A24', 2.4)
  dot(c, 0, 0, 20, '#FFC94D')
  c.restore()
}

function headdress(c: C, id: HeroId, look: Look) {
  if (id === 'hanoman') {
    crown(c, look.gem, 7)
    return
  }
  if (id === 'rahwana' || id === 'karna') {
    topong(c, id === 'rahwana', look)
    return
  }
  // Gelung supit urang: rambut melengkung tinggi dari belakang kepala
  shape(c, 'M12 -10C6 -17 -5 -17 -10 -9L-12 6C-24 10 -36 0 -35.6 -16C-35 -35 -14 -45 1 -37.6C8.6 -33.6 8.6 -24.6 1.6 -22C-1.6 -28 -13 -30 -19 -22C-22.6 -16 -19 -12 -15 -14C-8 -21 6 -20 12 -10Z', look.hair, 4)
  stroke(c, 'M-31.6 -13C-31.6 -30 -14 -40 0 -34.6', look.hairHi, 2.4)
  stroke(c, 'M-28 -4C-23 3 -17 4 -12.6 2', look.hairHi, 1.5)
  stroke(c, 'M-26 -15C-25 -27 -12 -33.6 0 -29.6', '#352C44', 1.5)
  // Ikat emas di pangkal & ujung gelung
  shape(c, 'M-4.6 -39.4L-1 -27.6L3.4 -28.8L1.4 -40Z', GOLD, 2.2)
  // Garuda mungkur: kepala garuda emas menghadap ke belakang
  shape(c, 'M-10 -9C-15 -14 -23 -13 -26 -7L-33 -4.6L-26 -1.6C-24 3 -16 4.6 -10.6 2Z', GOLD, 2.6)
  shape(c, 'M-10.4 -1C-16 0 -22 -1 -26 -3L-26 -1.6C-24 3 -16 4.6 -10.6 2Z', GOLD_DARK, 0)
  stroke(c, 'M-12 -8.4C-16 -11 -21 -10.4 -23.6 -7', GOLD_HI, 1.4)
  dot(c, -21.4, -5.2, 1.7, look.gem, 1.2)
  crown(c, look.gem, id === 'arjuna' ? 0 : 2)
  // Sumping di telinga
  shape(c, 'M-5.4 -5C-12 -8 -15 -2 -12.6 3C-10.6 7.6 -7 8 -5.6 12C-3 7.6 -4.6 4 -7 2C-9 0 -7.6 -3 -5.4 -5Z', GOLD, 2)
}

// ---------------------------------------------------------------------------
// Senjata, kain, hiasan
// ---------------------------------------------------------------------------
/** Senjata di tangan. Sumbu y lokal searah lengan bawah. */
function weapon(c: C, id: HeroId, j: Joint, f: Fighter | null, hand: 'F' | 'B') {
  const act = f?.act?.id
  const loose = ARCHERS[id]
  const surya = id === 'karna'
  const shooting = !!loose && (act === 'skill' || act === 'ulti')
  inJoint(c, j, () => {
    if (loose && hand === 'B') {
      // Tali ditarik sampai anak panah berikutnya lepas
      const drawn = shooting && f!.hero.moves[act].shots!.some((s, n, all) => f!.act!.t < s.at && (!n || f!.act!.t > all[n - 1].at + 3))
      const nock = drawn ? -31 : -6
      stroke(c, `M-37 -7L0 ${nock}L37 -7`, '#FFF3D6', 1.4)
      // Busur lengkung ganda berujung emas
      const bow = 'M-37 -7C-33 -13 -27 -7 -23 1C-16 12 -7 8 0 5C7 8 16 12 23 1C27 -7 33 -13 37 -7'
      stroke(c, bow, LINE, 7.4)
      stroke(c, bow, surya ? '#E0921E' : '#A3551F', 4)
      stroke(c, 'M-22 2C-16 10 -8 6 0 3.6C8 6 16 10 22 2', surya ? GOLD_HI : '#E39A4A', 1.4)
      stroke(c, 'M-37 -7C-33 -13 -28 -9 -26 -5M37 -7C33 -13 28 -9 26 -5', GOLD, 4)
      shape(c, 'M-5 1H5V9H-5Z', GOLD, 2.2)
      if (drawn) {
        const hot = act === 'ulti' || surya
        stroke(c, `M0 ${nock}V26`, LINE, 4.2)
        stroke(c, `M0 ${nock}V26`, hot ? '#FFE066' : '#F1E3C6', 2)
        shape(c, 'M-5.4 22L0 38L5.4 22L0 25Z', hot ? '#FF922B' : '#DCE6F2', 2.2)
        if (hot) glow(c, 0, 30, act === 'ulti' ? (surya ? 44 : 24) : 18, surya ? '255, 140, 50' : '255, 214, 102')
      }
    } else if (id === 'rahwana' && hand === 'F') {
      if (act === 'skill2') return
      // Pedang Candrasa: bilah lebar melengkung seperti bulan sabit
      if (act === 'skill') glow(c, 4, 40, 40, '190, 120, 255')
      shape(c, 'M-4.4 8C-7 24 -5 42 6 56C11 62 17 65 23 65C17 58 14.6 51 14 43C13 30 10 18 5 8Z', '#E9E4F6', 3.2)
      shape(c, 'M-4.4 8C-7 24 -5 42 6 56C11 62 17 65 23 65C12 58 4 44 1 8Z', '#9C8DBF', 0)
      stroke(c, 'M6 16C9 26 10.6 36 11.6 46', '#fff', 1.5)
      shape(c, 'M-11 3C-6 7 6 7 12 2L9 10H-8Z', GOLD, 2.6)
      dot(c, 0.6, 6.6, 1.9, '#37D67A', 1.2)
    } else if (loose && !shooting && hand === 'F') {
      // Keris luk: bilah berlekuk dua warna
      shape(c, 'M-3.6 7C-8 14 1.6 18 -3 25C-7.4 32 0.6 35 0 47C6 38 3 34 5.4 26.6C8 19 1 15 4.4 7Z', '#E6EDF6', 2.8)
      shape(c, 'M-3.6 7C-8 14 1.6 18 -3 25C-7.4 32 0.6 35 0 47C1.6 37 -3 32 0.4 25.6C3.6 19 -3.6 14 0.4 7Z', '#93A3BA', 0)
      shape(c, 'M-10 3.4C-6 6.6 5 6.6 11 1.6L8.6 8.4H-7Z', GOLD, 2.4)
    } else if (id === 'bima' && hand === 'F') {
      if (act === 'skill') {
        // Kuku Pancanaka
        glow(c, 2, 24, 28, '255, 240, 190')
        shape(c, 'M-7 3C-8 18 -2 32 7 40C7 26 8 12 6.4 3Z', '#FFF6DE', 2.8)
        shape(c, 'M-7 3C-8 18 -2 32 7 40C2 28 -1 16 -1 3Z', '#D9B77C', 0)
        shape(c, 'M-8 1H8V6.6H-8Z', GOLD, 2.2)
      } else {
        // Gada Rujakpala: kepala beruas dengan paku emas
        shape(c, 'M-3.6 0H3.6V34H-3.6Z', '#7A4B26', 3)
        stroke(c, 'M1.4 4V30', '#B9793F', 1.5)
        shape(c, 'M-9 30C-20 36 -20 62 -7 70H7C20 62 20 36 9 30Z', '#5F677B', 3.6)
        shape(c, 'M-9 30C-20 36 -20 62 -7 70H-1C-9 60 -9 38 -3 30Z', '#3E4456', 0)
        stroke(c, 'M10 37C14 44 14 54 10 62', '#A3ADC2', 2.4)
        stroke(c, 'M-15.4 42.6Q0 48 15.4 42.6M-15.4 57Q0 62.4 15.4 57', GOLD, 3.4)
        shape(c, 'M-8 27H8L10 32H-10Z', GOLD, 2.4)
        shape(c, 'M-6 69H6L0 79Z', GOLD, 2.4)
        dot(c, 1, 52, 2.6, '#E03131', 1.6)
      }
    } else if (id === 'gatotkaca' && hand === 'F' && act === 'ulti') glow(c, 0, 5, 46, '255, 200, 70')
  })
}

function glow(c: C, x: number, y: number, r: number, rgb: string) {
  if (rim) return
  const g = c.createRadialGradient(x, y, 1, x, y, r)
  g.addColorStop(0, `rgba(${rgb}, 0.95)`)
  g.addColorStop(1, `rgba(${rgb}, 0)`)
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}

/** Selendang yang tertinggal di belakang saat bergerak */
function ribbon(c: C, x: number, y: number, dx: number, dy: number, len: number, color: string, wave: number) {
  const ex = x + dx
  const ey = y + dy
  const curve = () => {
    c.beginPath()
    c.moveTo(x, y)
    c.bezierCurveTo(x + dx * 0.2 - 3, y + len * 0.35, x + dx * 0.6 + wave, y + dy * 0.65, ex, ey)
    c.stroke()
  }
  c.lineCap = 'butt'
  for (const [col, w] of [[LINE, 10.5], [color, 6.8]] as const) {
    if (rim && col !== LINE) break
    c.strokeStyle = rim ? RIM : col
    c.lineWidth = w + rim * 2
    curve()
  }
  c.lineCap = 'round'
  dot(c, ex, ey, 3.6, GOLD, 2.6)
}

function tail(c: C, hipY: number, time: number, burning: boolean, look: Look) {
  const s = Math.sin(time * 4) * 5
  const y = hipY + 42
  const d = (k: number) => {
    c.beginPath()
    c.moveTo(-5, y - 42)
    c.bezierCurveTo(-34, y - 28, -46 + k, y - 62, -36 + k, y - 82)
    c.bezierCurveTo(-30 + k, y - 98, -52 + k, y - 106, -54 + k, y - 90)
    c.stroke()
  }
  for (const [col, w] of [[LINE, 11.5], [look.shade, 7.4], [look.skin, 4]] as const) {
    if (rim && col !== LINE) break
    c.strokeStyle = rim ? RIM : col
    c.lineWidth = w + rim * 2
    d(s)
  }
  if (burning) {
    c.save()
    c.translate(-54 + s, y - 90)
    glow(c, 0, -6, 42, '255, 150, 40')
    shape(c, 'M-12 8C-20 -8 -8 -14 -8 -28C2 -20 6 -14 8 -24C18 -10 16 6 8 12C2 16 -8 14 -12 8Z', '#FF7A1A', 2.6)
    shape(c, 'M-6 8C-9 -2 -2 -6 -1 -14C6 -6 8 2 4 8C1 11 -4 11 -6 8Z', '#FFE066', 0)
    c.restore()
  }
}

/** Praba: kipas bulu emas di punggung Gatotkaca. `open` = selebar apa terbuka. */
function wings(c: C, open: number) {
  const feather = 'M0 3C-8.6 -8 -9 -32 0 -50C7.6 -34 8 -10 0 3Z'
  for (let i = 0; i < 5; i++) {
    c.save()
    c.rotate(rad(-118 * open + i * 24 * open + 6))
    const k = 0.8 + Math.sin((i / 4) * Math.PI) * 0.3
    c.scale(k, k)
    shape(c, feather, GOLD, 3.4)
    shape(c, 'M0 3C-8.6 -8 -9 -32 0 -50C-2 -34 -2 -10 0 3Z', GOLD_DARK, 0)
    shape(c, 'M0 -14C-4 -20 -4 -30 0 -38C4 -30 4 -20 0 -14Z', '#C2242F', 1.6)
    stroke(c, 'M3.8 -14C5 -24 4.4 -34 1.8 -42', GOLD_HI, 1.3)
    c.restore()
  }
}

function torso(c: C, id: HeroId, look: Look, g: Geo) {
  const { W, w } = g
  if (id === 'gatotkaca') {
    // Kotang Antrakusuma: zirah gelap bertepi emas dengan bintang
    shape(c, g.torso, '#33315A', 4.4)
    shape(c, g.torsoDark, '#1F1D3C', 0)
    stroke(c, `M${(W - 4).toFixed(1)} -31C${(W - 3).toFixed(1)} -22 ${(w - 1).toFixed(1)} -12 ${(w - 2).toFixed(1)} -3`, '#6B68A8', 1.9)
    stroke(c, `M${(-W * 0.72).toFixed(1)} -12Q4 -5 ${(w + 1.6).toFixed(1)} -13`, GOLD_DARK, 2)
    const star = 'M4 -31L6.9 -24.2L14 -23.6L8.6 -18.9L10.3 -11.8L4 -15.6L-2.3 -11.8L-0.6 -18.9L-6 -23.6L1.1 -24.2Z'
    shape(c, star, GOLD, 2.2)
    shape(c, 'M4 -31L4 -21L-6 -23.6L1.1 -24.2ZM4 -21L-0.6 -18.9L-2.3 -11.8L4 -15.6Z', GOLD_DARK, 0)
    stroke(c, 'M4.8 -28L6.6 -23.6L11 -23', GOLD_HI, 1.2)
  } else if (id === 'karna') {
    // Kawaca: zirah emas bersisik dengan lambang surya, dibawa sejak lahir
    shape(c, g.torso, '#E9A62C', 4.4)
    shape(c, g.torsoDark, '#A9661A', 0)
    for (const [y, k] of [[-13, 0.9], [-7.4, 0.95], [-2, 1]]) stroke(c, `M${(-w * k).toFixed(1)} ${y}q${(w * 0.33).toFixed(1)} 4 ${(w * 0.66).toFixed(1)} 0t${(w * 0.66).toFixed(1)} 0t${(w * 0.6).toFixed(1)} 0`, '#8A4E14', 1.5)
    stroke(c, `M${(W - 3.6).toFixed(1)} -31C${(W - 2.6).toFixed(1)} -24 ${w.toFixed(1)} -16 ${(w - 1).toFixed(1)} -12`, '#FFE7A0', 2)
    let sun = ''
    for (let i = 0; i < 16; i++) {
      const [a, r] = [(i * Math.PI) / 8, i % 2 ? 5 : 8.6]
      sun += `${i ? 'L' : 'M'}${(4 + Math.cos(a) * r).toFixed(1)} ${(-22 + Math.sin(a) * r).toFixed(1)}`
    }
    shape(c, sun + 'Z', '#FFE066', 2)
    dot(c, 4, -22, 3.4, look.gem, 1.4)
  } else {
    shape(c, g.torso, look.skin, 4.4)
    shape(c, g.torsoDark, look.shade, 0)
    // Dada & perut berotot
    stroke(c, `M${(-W * 0.45).toFixed(1)} -21Q0 -17.6 4 -21Q9 -17.6 ${(W * 0.86).toFixed(1)} -23`, look.shade, 2)
    stroke(c, 'M4 -33V-21M4 -17V-3', look.shade, 1.7)
    stroke(c, `M-2 -13.4H${(w * 0.8).toFixed(1)}M-1.6 -8H${(w * 0.76).toFixed(1)}`, look.shade, 1.5)
    stroke(c, `M8 -31Q${(W * 0.72).toFixed(1)} -31 ${(W * 0.78).toFixed(1)} -26`, look.hi, 2)
    if (id === 'hanoman') shape(c, 'M-3 -28L0 -24L3 -27L5 -22.6L8 -26.6L11 -24L11 -31H-3Z', '#fff', 0)
    if (id === 'arjuna') {
      // Tali wadah panah menyilang di dada
      stroke(c, `M${(-W * 0.8).toFixed(1)} -34L${(w * 0.9).toFixed(1)} -4`, LINE, 5.4)
      stroke(c, `M${(-W * 0.8).toFixed(1)} -34L${(w * 0.9).toFixed(1)} -4`, '#8A4B24', 3)
    }
  }
  // Kalung susun
  shape(c, `M${(-W * 0.62).toFixed(1)} -38Q3 -22 ${(W * 0.8).toFixed(1)} -37L${(W * 0.62).toFixed(1)} -40.4Q3 -30 ${(-W * 0.36).toFixed(1)} -41Z`, GOLD, 2.4)
  stroke(c, `M${(-W * 0.46).toFixed(1)} -38.4Q3 -26.6 ${(W * 0.7).toFixed(1)} -38`, GOLD_HI, 1.1)
  if (id !== 'gatotkaca' && id !== 'karna') {
    shape(c, 'M0 -30.6H8L4 -23Z', GOLD, 1.8)
    dot(c, 4, -28.6, 1.7, look.gem)
  }
}

/** Kain & ikat pinggang, mengikuti ayunan paha */
function skirt(c: C, id: HeroId, look: Look, w0: number, pose: Pose) {
  const w = w0 + 1
  const sway = (Math.sin(rad(pose.legF[0])) + Math.sin(rad(pose.legB[0]))) * 5
  const spread = Math.min(9, Math.abs(pose.legF[0] - pose.legB[0]) * 0.1)
  const n = (v: number) => v.toFixed(0)
  const l = -w - 2 - spread + sway
  const r = w + 2 + spread + sway
  shape(c, `M${n(-w)} -3H${n(w)}L${n(r)} 19Q${n(sway)} 25 ${n(l)} 19Z`, look.cloth, 4)
  if (id === 'bima') {
    // Kain poleng: kotak hitam-putih
    c.fillStyle = '#26232B'
    for (let row = 0; row < 3; row++) {
      const from = mix(-w, l, (row + 0.4) / 3.4)
      const cell = (mix(w, r, (row + 0.4) / 3.4) - from) / 5
      for (let col = 0; col < 5 && !rim; col++) if ((row + col) % 2) c.fillRect(from + col * cell, row * 6.4 - 0.6, cell, 6.4)
    }
  } else {
    stroke(c, `M${n(l + 4)} 15Q${n(sway)} 20.6 ${n(r - 4)} 15`, GOLD, 2.4)
    // Motif batik kecil
    for (const k of [0.24, 0.72]) dot(c, mix(l, r, k), 8.6, 1.8, GOLD)
  }
  const alpha = c.globalAlpha
  c.globalAlpha = alpha * 0.55
  shape(c, `M${n(-w)} -3H${n(-w * 0.4)}L${n(mix(l, r, 0.24))} 21.6L${n(l)} 19Z`, look.clothShade, 0)
  c.globalAlpha = alpha
  // Ujung kain di depan
  const tip = sway * 1.5
  shape(c, `M-1 0H8L${n(10 + tip)} 27L${n(5 + tip)} 31L${n(tip)} 27Z`, look.sash, 3)
  stroke(c, `M${n(1.6 + tip)} 23.6H${n(8.6 + tip)}`, GOLD, 2.2)
  // Sabuk
  shape(c, `M${n(-w - 1)} -6.4H${n(w + 1)}V1.4H${n(-w - 1)}Z`, GOLD, 2.8)
  shape(c, `M${n(-w - 1)} -2H${n(w + 1)}V1.4H${n(-w - 1)}Z`, GOLD_DARK, 0)
  shape(c, 'M4 -8.6L10 -2.4L4 4L-2 -2.4Z', GOLD, 2.4)
  dot(c, 4, -2.4, 2.4, look.gem, 1.4)
}

/** Sapuan cahaya di belakang pukulan/tendangan, dihitung dari pose beberapa saat sebelumnya. */
function trail(c: C, id: HeroId, f: Fighter) {
  if (rim) return
  const act = f.act!
  const key = `${id}.${act.id}`
  const hit = f.hero.moves[act.id].hits.find((h) => act.t >= h.from - 3 && act.t <= h.to + 4)
  if (!hit || (!act.id.startsWith('light') && act.id !== 'air' && key !== 'bima.skill2' && key !== 'rahwana.skill')) return
  const foot = act.id === 'air'
  const back = act.id === 'light2'
  const long = id === 'bima' && !back ? 66 : id === 'rahwana' && !back ? 62 : ARCHERS[id] && !back ? 42 : 10
  const tips: [number, number, number, number][] = []
  for (let k = 0; k <= 7; k++) {
    const r = rigOf(id, poseAct(f, Math.max(0, act.t - k * 0.9)), f.ground)
    const j = foot ? r.footF : back ? r.handB : r.handF
    const [s, q] = [Math.sin(rad(j.a)), Math.cos(rad(j.a))]
    const [near, far] = foot ? [-14, 12] : [long * 0.3 - 6, long]
    tips.push([j.x + s * near, j.y + q * near, j.x + s * far, j.y + q * far])
  }
  const base = c.globalAlpha
  c.fillStyle = LOOKS[id].trail
  for (let k = 1; k < tips.length; k++) {
    const [a, b] = [tips[k - 1], tips[k]]
    c.globalAlpha = base * 0.8 * (1 - k / tips.length)
    c.beginPath()
    c.moveTo(a[0], a[1])
    c.lineTo(a[2], a[3])
    c.lineTo(b[2], b[3])
    c.lineTo(b[0], b[1])
    c.closePath()
    c.fill()
  }
  c.globalAlpha = base
}

/** Garis tepi terang mengelilingi pahlawan; panggil tepat sebelum `drawHero` dengan pose yang sama. */
export function drawRim(c: C, id: HeroId, pose: Pose, time: number, f: Fighter, width = 2.2) {
  rim = width
  drawHero(c, id, pose, time, f)
  rim = 0
}

/** Gambar pahlawan dengan kaki di (0,0), menghadap kanan. */
export function drawHero(c: C, id: HeroId, pose: Pose, time: number, f: Fighter | null = null) {
  const look = LOOKS[id]
  const g = geoOf(id)
  const b = look.bulk
  const hurt = !!f && (f.stun > 0 || f.knocked || f.down > 0 || f.hp <= 0)
  const rig = rigOf(id, pose, f ? f.ground : true)
  const { hipY, shX, shY } = rig
  const lean = rad(pose.lean)
  const skin = [look.skin, look.shade, look.hi]
  const pants = look.pants ? [look.pants, look.pantsShade!, '#6F6A9C'] : skin
  const wrist = g.w * 0.1 + 5.6 * b * 0.62
  const ankle = 7.4 * (0.45 + b * 0.55) * 0.58
  // Kecepatan searah hadap, untuk kain yang tertinggal
  const vx = f ? Math.max(-9, Math.min(9, f.vx * f.face)) : 0
  const vy = f && !f.ground ? Math.max(-9, Math.min(9, f.vy)) : 0

  c.save()
  c.lineCap = 'round'
  c.lineJoin = 'round'
  if (id === 'rahwana' && f?.act?.id === 'skill2') tenFaces(c, f)
  c.scale(look.scale, look.scale)
  if (pose.rot) {
    // Berputar di sekitar pinggang; badan rebah diturunkan ke lantai
    const lying = pose.rot < -70
    c.translate(0, lying ? -19 : -54)
    c.rotate(rad(pose.rot))
    c.translate(0, 54)
  }

  if (id === 'hanoman') tail(c, hipY, time, f?.act?.id === 'skill2', look)
  const flap = Math.sin(time * 5) * 2.4
  if (id !== 'gatotkaca') ribbon(c, -g.w * 0.7, hipY - 1, -13 - vx * 3.4 + flap, 34 - Math.abs(vx) * 1.8 - vy * 2.4, 30, look.sash, flap)
  if (id === 'gatotkaca') {
    ribbon(c, -g.w * 0.7, hipY - 1, -12 - vx * 3.4 + flap, 34 - Math.abs(vx) * 1.8 - vy * 2.4, 30, look.sash, flap)
    c.save()
    c.translate(shX - 5, shY + 13)
    c.rotate(lean * 0.6)
    const fly = f?.gliding || f?.act?.dive
    wings(c, fly ? 1.12 + Math.sin(time * 22) * 0.12 : 0.86)
    c.restore()
  }
  if (ARCHERS[id]) {
    // Wadah anak panah di punggung
    c.save()
    c.translate(shX - 12, shY + 14)
    c.rotate(lean - 0.5)
    for (const x of [-4, 0, 4]) {
      stroke(c, `M${x} -14V-26`, LINE, 3.4)
      stroke(c, `M${x} -14V-26`, '#F1E3C6', 1.6)
      shape(c, `M${x - 3} -31L${x} -24L${x + 3} -31L${x} -28Z`, id === 'karna' ? (x ? '#FF8A2B' : '#FFE066') : x ? '#4DABF7' : '#FF6B6B', 1.8)
    }
    shape(c, 'M-8 -15H8L6 20Q0 24 -6 20Z', '#8A4B24', 3.4)
    shape(c, 'M-8 -15H-2L-2 22Q-5 22 -6 20Z', '#5E2F16', 0)
    shape(c, 'M-9 -17H9V-11H-9Z', GOLD, 2.4)
    c.restore()
  }

  // Lengan jauh
  const drawArm = (far: boolean) => {
    const s = far ? -1 : 1
    const l = far ? pose.armB : pose.armF
    const j = far ? rig.handB : rig.handF
    limb(c, shX + s * 8 * b, shY + 7, l, ARM[0], g.upper, g.fore, skin, skin, far)
    if (far) weapon(c, id, j, f, 'B')
    else if (id !== 'gatotkaca') weapon(c, id, j, f, 'F')
    inJoint(c, j, () => {
      fist(c, b, look, far)
      cuff(c, wrist, look.gem, far)
    })
    if (!far && id === 'gatotkaca') weapon(c, id, j, f, 'F')
    // Kelat bahu / pelindung bahu
    c.save()
    c.translate(shX + s * 8 * b, shY + 7)
    c.rotate(-rad(l[0]))
    const u = 5.6 * b
    if (id === 'gatotkaca') {
      c.scale(b * 0.94, b * 0.94)
      shape(c, 'M-10 4C-12 -6 -5 -12 2 -11C9 -11 12 -4 10.6 4.6L5.6 2L0.6 7L-4.6 2.4Z', far ? GOLD_DARK : GOLD, 3)
      if (!far) {
        shape(c, 'M-10 4C-12 -6 -5 -12 2 -11C-3 -8 -5 -3 -4.6 2.4Z', GOLD_DARK, 0)
        stroke(c, 'M3.6 -8.6C7 -7.6 8.6 -4 8.4 -0.4', GOLD_HI, 1.7)
        dot(c, 1, -2.6, 2.3, look.gem, 1.6)
      }
    } else {
      shape(c, `M${(-u * 1.22).toFixed(1)} 8L${(-u * 0.2).toFixed(1)} 7L${(u * 0.6).toFixed(1)} 0L${(u * 1.36).toFixed(1)} 8L${(u * 1.24).toFixed(1)} 12H${(-u * 1.14).toFixed(1)}Z`, far ? GOLD_DARK : GOLD, 2.4)
      if (!far) dot(c, u * 0.5, 7.6, 1.6, look.gem)
    }
    c.restore()
  }
  drawArm(true)

  for (const far of [true, false]) {
    const s = far ? -1 : 1
    const foot = far ? rig.footB : rig.footF
    limb(c, s * 4 * b, hipY, far ? pose.legB : pose.legF, LEG[0], g.thigh, g.calf, pants, skin, far)
    c.save()
    c.translate(foot.x, foot.y)
    c.rotate(-rad(foot.a) * 0.75)
    shape(c, 'M-6.4 -3C-8 2 -7.4 5 -5 5H13.6C16 5 15.4 1.4 11.6 0L5 -4Z', far ? look.shade : look.skin, 3.8)
    if (!far) {
      shape(c, 'M-6.4 -3C-8 2 -7.4 5 -5 5H13.6C14.8 5 15.2 4 14.8 3C8 3.6 0 2 -2 -4Z', look.shade, 0)
      stroke(c, 'M9.6 1.4L11 3M12.4 2L13.4 3.4', LINE, 1)
    }
    c.restore()
    inJoint(c, foot, () => cuff(c, ankle * 1.06, look.gem, far))
  }

  // Leher, badan, kain
  c.save()
  c.translate(0, hipY)
  c.rotate(lean)
  shape(c, `M${(-5 * b).toFixed(1)} -35L-4 -50H7L${(8 * b).toFixed(1)} -35Z`, look.shade, 4)
  torso(c, id, look, g)
  c.restore()
  c.save()
  c.translate(0, hipY)
  skirt(c, id, look, g.w, pose)
  c.restore()

  // Kepala
  c.save()
  c.translate(shX + Math.sin(lean) * 15 + 2, shY - 16)
  c.rotate(lean * 0.45)
  c.scale(0.92, 0.92)
  if (id === 'karna') sunHalo(c, time)
  if (id === 'hanoman') monkeyFace(c, look, hurt)
  else if (id === 'rahwana') demonFace(c, look, hurt)
  else humanFace(c, id, look, hurt)
  headdress(c, id, look)
  c.restore()

  drawArm(false)
  if (f?.act) trail(c, id, f)
  c.restore()
}

export const IDLE = STAND

/** Sikap gagah untuk layar judul & pilih pahlawan. Kosong = berdiri biasa. Bima memanggul gada di depan bahu. */
export const SHOWCASE: Partial<Record<HeroId, Pose>> = {
  bima: P([35, 108], [24, 84], [34, -22], [-30, -10], 6, 6),
}

const GATHER = P([20, 100], [10, 100], [40, -56], [-26, -40], 12, 14)
/** Sikap menang khas tiap pahlawan */
const CHEER: Record<HeroId, Pose> = {
  // Tinju ke langit, satu tangan di pinggang
  gatotkaca: P([170, 8], [-46, 92], [24, -10], [-26, -6], -8, 0),
  // Busur diangkat tinggi
  arjuna: P([-34, 84], [160, 6], [22, -10], [-24, -6], -6, 0),
  // Gada terangkat penuh
  bima: P([158, 14], [-46, 92], [34, -18], [-34, -6], -10, 2),
  // Bersorak dengan satu kaki terangkat
  hanoman: P([148, 26], [-150, -24], [62, -96], [-4, -4], -6, 0),
  // Membentangkan tangan sambil tertawa
  rahwana: P([124, 24], [-112, -30], [32, -14], [-34, -6], -14, 0),
  // Keris menunjuk ke matahari
  karna: P([146, 10], [70, 26], [26, -12], [-28, -6], -4, 0),
}
const KNEEL = P([34, 10], [4, 26], [78, -82], [4, -90], 30, 0)

/** Pose menang, `t` detik sejak mulai: menghimpun tenaga, lalu sikap khas sambil bernapas. */
export function victoryPose(id: HeroId, t: number): Pose {
  const p = sample([[0, STAND], [8, GATHER], [16, CHEER[id]]], t * 60)
  const b = Math.sin(t * 4) * Math.min(1, Math.max(0, t - 0.3) * 3)
  return { ...p, armF: [p.armF[0] + b * 5, p.armF[1]], armB: [p.armB[0] - b * 3, p.armB[1]], lean: p.lean + b * 1.6 }
}
/** Pose kalah: terhuyung, lalu jatuh berlutut dengan napas berat. */
export function defeatPose(t: number): Pose {
  const p = sample([[0, STAND], [14, P([-20, 50], [-40, 40], [26, -10], [-14, -24], -20, 4)], [36, P([50, 20], [20, 30], [50, -70], [-6, -40], 20, 8)], [48, KNEEL]], t * 60)
  const b = Math.sin(t * 3) * Math.min(1, Math.max(0, t - 0.8))
  return { ...p, armF: [p.armF[0] + b * 2, p.armF[1]], lean: p.lean + b * 2.4 }
}
