/**
 * Mesin pertarungan murni (tanpa DOM), 60 langkah per detik. Dunia 960 x 540, y ke bawah,
 * posisi petarung = titik di antara kedua kakinya. `step()` mengubah World langsung supaya hemat memori.
 */
import { HEROES, type Hero, type HeroId, type Hit, type Move, type MoveId, type ShotKind, type SkillId } from './heroes.ts'

export const W = 960
export const H = 540
export const GROUND = 450
export const PLATFORMS = [
  { x: 165, w: 190, y: 334 },
  { x: 605, w: 190, y: 334 },
]
const GRAVITY = 0.62
const BUFFER = 8
export const FULL = 100
export const ROUND_SECONDS = 60
export const WINS_NEEDED = 2

export interface Input {
  /** -1 (kiri) sampai 1 (kanan) */
  x: number
  jump: boolean
  guard: boolean
  light: boolean
  skill: boolean
  skill2: boolean
  ulti: boolean
}
export const NO_INPUT: Input = { x: 0, jump: false, guard: false, light: false, skill: false, skill2: false, ulti: false }
type Button = 'jump' | 'light' | SkillId | 'ulti'
const BUTTONS: Button[] = ['jump', 'light', 'skill', 'skill2', 'ulti']
const SKILLS: SkillId[] = ['skill', 'skill2']

export interface Fighter {
  hero: Hero
  x: number
  y: number
  vx: number
  vy: number
  face: 1 | -1
  hp: number
  energy: number
  /** Ketahanan menangkis; habis = tangkisan jebol */
  poise: number
  cooldown: Record<SkillId, number>
  ground: boolean
  jumps: number
  glide: number
  gliding: boolean
  drop: number
  guard: boolean
  stun: number
  /** Terpental, akan jatuh saat menyentuh tanah */
  knocked: boolean
  down: number
  inv: number
  /** Kesempatan bangkit (`hero.revive`) sudah terpakai di laga ini */
  revived: boolean
  act: { id: MoveId; t: number; done: string[]; dive?: [number, number] } | null
  buf: Record<Button, number>
  held: Record<Button, boolean>
}

export interface Shot {
  kind: ShotKind
  owner: 0 | 1
  x: number
  y: number
  vx: number
  vy: number
  life: number
}

export type EventKind = 'hit' | 'block' | 'break' | 'jump' | 'land' | 'swing' | 'shot' | 'dash' | 'slam' | 'ulti' | 'ko' | 'fight' | 'round' | 'revive'
export interface GameEvent {
  k: EventKind
  x: number
  y: number
  power: number
  who: 0 | 1
}

export interface World {
  f: [Fighter, Fighter]
  shots: Shot[]
  ev: GameEvent[]
  t: number
  /** Sisa waktu ronde (frame) */
  timer: number
  phase: 'intro' | 'fight' | 'ko' | 'over'
  phaseT: number
  round: number
  wins: [number, number]
  /** Jeda sesaat setelah pukulan masuk */
  stop: number
  /** Pemenang ronde terakhir; null = seri */
  last: 0 | 1 | null
}

/** `power` = besar efek & bunyi; `clash` = panah biasa, saling menghapus bila bertemu */
const SHOTS: Record<ShotKind, { r: number; speed: number; power: number; clash?: boolean; hit: Pick<Hit, 'dmg' | 'stun' | 'kb' | 'knock' | 'pierce'> }> = {
  sarotama: { r: 12, speed: 12.5, power: 8, clash: true, hit: { dmg: 8, stun: 20, kb: [4, -1] } },
  pasopati: { r: 34, speed: 17, power: 30, hit: { dmg: 32, stun: 34, kb: [12, -7], knock: true } },
  wave: { r: 34, speed: 8.5, power: 18, hit: { dmg: 14, stun: 30, kb: [7, -9], knock: true } },
  surya: { r: 16, speed: 11.5, power: 12, clash: true, hit: { dmg: 10, stun: 24, kb: [6, -3] } },
  kunta: { r: 24, speed: 23, power: 40, hit: { dmg: 44, stun: 40, kb: [15, -9], knock: true } },
  muka: { r: 19, speed: 8.5, power: 6, hit: { dmg: 4, stun: 16, kb: [2.5, -1] } },
}

function spawn(id: HeroId, side: 0 | 1): Fighter {
  const hero = HEROES[id]
  return {
    hero, x: side ? W - 270 : 270, y: GROUND, vx: 0, vy: 0, face: side ? -1 : 1, hp: hero.hp, energy: 0, poise: FULL, cooldown: { skill: 0, skill2: 0 },
    ground: true, jumps: 0, glide: 0, gliding: false, drop: 0, guard: false, stun: 0, knocked: false, down: 0, inv: 0, revived: false, act: null,
    buf: { jump: 0, light: 0, skill: 0, skill2: 0, ulti: 0 }, held: { jump: false, light: false, skill: false, skill2: false, ulti: false },
  }
}

export function newMatch(a: HeroId, b: HeroId): World {
  return {
    f: [spawn(a, 0), spawn(b, 1)], shots: [], ev: [], t: 0, timer: ROUND_SECONDS * 60, phase: 'intro', phaseT: 0,
    round: 1, wins: [0, 0], stop: 0, last: null,
  }
}

function nextRound(w: World) {
  // Energi jurus & kesempatan bangkit dibawa ke ronde berikutnya
  w.f = w.f.map((f, i) => ({ ...spawn(f.hero.id, i as 0 | 1), energy: f.energy, revived: f.revived })) as World['f']
  w.shots = []
  w.round++
  w.timer = ROUND_SECONDS * 60
  w.phase = 'intro'
  w.phaseT = 0
}

export const moveOf = (f: Fighter): Move | null => (f.act ? f.hero.moves[f.act.id] : null)
const within = (t: number, r?: [number, number]) => !!r && t >= r[0] && t <= r[1]
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))

function emit(w: World, k: EventKind, who: 0 | 1, x: number, y: number, power = 1) {
  w.ev.push({ k, who, x, y, power })
}

/** Letak wajah ke-n (0–9) di kipas Dasamuka, relatif terhadap kaki & arah hadap. Dipakai juga oleh gambarnya. */
export function faceSpot(n: number): [number, number] {
  const a = ((-200 + n * 24.4) * Math.PI) / 180
  return [6 + Math.cos(a) * 66, -122 + Math.sin(a) * 58]
}

/** Lantai di bawah titik (x, y) */
function floorAt(x: number, y: number): number {
  const p = PLATFORMS.find((q) => x >= q.x && x <= q.x + q.w && y <= q.y + 2)
  return p ? p.y : GROUND
}

type Impact = Pick<Hit, 'dmg' | 'stun' | 'kb' | 'knock' | 'pierce'>

/** Terapkan serangan. `dir` = arah dorongan. Mengembalikan false jika tidak mengenai. */
function strike(w: World, by: 0 | 1, hit: Impact, dir: 1 | -1, x: number, y: number): boolean {
  const atk = w.f[by]
  const def = w.f[by ? 0 : 1]
  const who = by ? 0 : 1
  if (def.inv > 0 || def.down > 0 || within(def.act?.t ?? -1, moveOf(def)?.inv)) return false
  const shield = def.hero.shield ?? 1
  if (def.guard && def.ground && def.face === -dir && !hit.pierce) {
    def.hp -= Math.max(1, Math.round(hit.dmg * 0.15 * shield))
    def.poise -= hit.dmg * 2.2
    def.vx = dir * (2 + hit.dmg * 0.15)
    atk.energy = Math.min(FULL, atk.energy + hit.dmg * 0.5)
    w.stop = 3
    if (def.poise <= 0) {
      def.poise = FULL
      def.guard = false
      def.stun = 55
      emit(w, 'break', who, x, y, 10)
    } else emit(w, 'block', who, x, y, hit.dmg)
    return true
  }
  const armored = within(def.act?.t ?? -1, moveOf(def)?.armor)
  def.hp -= Math.round(hit.dmg * shield * (armored ? 0.7 : 1))
  atk.energy = Math.min(FULL, atk.energy + hit.dmg * 1.1)
  def.energy = Math.min(FULL, def.energy + hit.dmg * 0.75)
  if (!armored || def.hp <= 0) {
    def.act = null
    def.guard = false
    def.gliding = false
    def.stun = hit.stun
    def.knocked = !!hit.knock || def.hp <= 0
    def.vx = dir * hit.kb[0]
    def.vy = hit.kb[1]
    if (hit.kb[1] < 0) def.ground = false
  }
  w.stop = Math.min(10, 3 + Math.round(hit.dmg / 4))
  emit(w, 'hit', who, x, y, hit.dmg)
  return true
}

function shoot(w: World, i: 0 | 1, kind: ShotKind, n: number) {
  const f = w.f[i]
  const foe = w.f[i ? 0 : 1]
  if (kind === 'wave') {
    for (const d of [1, -1]) w.shots.push({ kind, owner: i, x: f.x + d * 40, y: floorAt(f.x, f.y), vx: d * 8.5, vy: 0, life: 42 })
    emit(w, 'slam', i, f.x, f.y, 18)
    return
  }
  const { speed, power } = SHOTS[kind]
  if (kind === 'muka') {
    // Lepas dari kipas wajah di sekeliling kepala, mulai dari yang terdepan
    const [dx, dy] = faceSpot(9 - n)
    w.shots.push({ kind, owner: i, x: f.x + f.face * dx, y: f.y + dy, vx: f.face * speed, vy: 0, life: 95 })
    emit(w, 'shot', i, f.x + f.face * dx, f.y + dy, power)
    return
  }
  const [x, y] = [f.x + f.face * 34, f.y - 66]
  // Membidik lawan, tetapi hanya sejauh kira-kira 30 derajat
  const angle = clamp(Math.atan2(foe.y - 55 - y, Math.max(40, (foe.x - x) * f.face)), -0.55, 0.55)
  w.shots.push({ kind, owner: i, x, y, vx: Math.cos(angle) * speed * f.face, vy: Math.sin(angle) * speed, life: 90 })
  emit(w, 'shot', i, x, y, power)
}

function begin(w: World, i: 0 | 1, id: MoveId) {
  const f = w.f[i]
  f.act = { id, t: 0, done: [] }
  f.guard = false
  f.gliding = false
  if (id === 'skill' || id === 'skill2') {
    f.cooldown[id] = f.hero.cooldown[id]
    f.buf[id] = 0
    emit(w, 'dash', i, f.x, f.y - 50, 10)
  } else if (id === 'ulti') {
    f.energy = 0
    f.buf.ulti = 0
    w.stop = 26
    emit(w, 'ulti', i, f.x, f.y - 60, 30)
  } else {
    f.buf.light = 0
    if (f.ground) f.vx *= 0.4
    emit(w, 'swing', i, f.x, f.y - 60, 4)
  }
}

/** Mulai jurus kuat jika diminta & siap. */
function trySpecial(w: World, i: 0 | 1): boolean {
  const f = w.f[i]
  if (f.buf.ulti && f.energy >= FULL && (f.ground || !f.hero.moves.ulti.groundOnly)) {
    begin(w, i, 'ulti')
    return true
  }
  for (const id of SKILLS)
    if (f.buf[id] && f.cooldown[id] <= 0 && (f.ground || !f.hero.moves[id].groundOnly)) {
      begin(w, i, id)
      return true
    }
  return false
}

const NEXT_LIGHT: Partial<Record<MoveId, MoveId>> = { light1: 'light2', light2: 'light3' }

function control(w: World, i: 0 | 1, inp: Input) {
  const f = w.f[i]
  const foe = w.f[i ? 0 : 1]
  if (f.down > 0) {
    if (--f.down === 0) f.inv = Math.max(f.inv, 38)
    return
  }
  if (f.stun > 0) {
    f.stun--
    return
  }
  if (f.knocked) return
  const toFoe: 1 | -1 = foe.x >= f.x ? 1 : -1

  if (f.act) {
    const act = f.act
    const mv = f.hero.moves[act.id]
    act.t++
    for (const m of mv.motion ?? []) {
      if (act.t < m.from || act.t > m.to) continue
      if (m.vx !== undefined) f.vx = m.vx * f.face
      if (m.vy !== undefined) {
        f.vy = m.vy
        if (m.vy < 0) f.ground = false
      }
    }
    if (mv.steer && act.t > 12 && act.t < mv.dur - 12) f.vx += (inp.x * mv.steer - f.vx) * 0.2
    if (mv.dive === act.t) {
      const [dx, dy] = [foe.x - f.x, GROUND - f.y]
      const d = Math.hypot(dx, dy) || 1
      act.dive = [(dx / d) * 21, Math.max(9, (dy / d) * 21)]
      f.face = toFoe
    }
    if (act.dive) {
      if (f.ground || act.t >= 59) {
        act.dive = undefined
        act.t = 60
        f.vx = 0
        emit(w, 'slam', i, f.x, f.y, 26)
      } else [f.vx, f.vy] = act.dive
    }
    mv.shots?.forEach((s, n) => s.at === act.t && shoot(w, i, s.kind, n))
    const next = NEXT_LIGHT[act.id]
    const open = act.id.startsWith('light') || act.id === 'air' ? act.t > mv.hits[0].to : false
    if (open && trySpecial(w, i)) return
    if (open && next && f.buf.light) {
      f.face = toFoe
      begin(w, i, next)
      return
    }
    if (act.t >= mv.dur) f.act = null
    return
  }

  f.face = toFoe
  if (trySpecial(w, i)) return
  if (f.buf.light) {
    begin(w, i, f.ground ? 'light1' : 'air')
    return
  }
  // Bawah + loncat = turun dari batu
  if (inp.guard && f.buf.jump && f.ground && f.y < GROUND) {
    f.buf.jump = 0
    f.drop = 14
    f.ground = false
    f.guard = false
    return
  }
  f.guard = inp.guard && f.ground
  if (f.guard) {
    f.vx *= 0.7
    return
  }
  const back = Math.sign(inp.x) === -f.face
  const want = inp.x * f.hero.speed * (back ? 0.85 : 1)
  f.vx += (want - f.vx) * (f.ground ? 0.35 : 0.14)
  if (f.buf.jump && (f.ground || f.jumps > 0)) {
    if (!f.ground) f.jumps--
    f.buf.jump = 0
    f.vy = -f.hero.jump
    f.ground = false
    emit(w, 'jump', i, f.x, f.y, 1)
  }
  f.gliding = !!f.hero.glide && !f.ground && inp.jump && f.vy > 0 && f.glide > 0
  if (f.gliding) f.glide--
}

function move(w: World, i: 0 | 1) {
  const f = w.f[i]
  const mv = moveOf(f)
  const t = f.act?.t ?? 0
  const floating = !!f.act?.dive || !!mv?.motion?.some((m) => m.float && t >= m.from && t <= m.to)
  if (!f.ground && !floating) f.vy = Math.min(15, f.vy + GRAVITY)
  if (f.gliding) f.vy = Math.min(f.vy, 1.3)
  const was = f.y
  f.x = clamp(f.x + f.vx, 30, W - 30)
  f.y += f.vy
  if (f.y < 90) f.y = 90
  if (f.drop > 0) f.drop--
  if (f.ground) f.vx *= f.act || f.stun ? 0.86 : 1

  // Mendarat di tanah atau batu
  let land: number | null = f.y >= GROUND ? GROUND : null
  if (land === null && f.vy >= 0 && !f.drop && !f.act?.dive) {
    const p = PLATFORMS.find((q) => f.x > q.x - 8 && f.x < q.x + q.w + 8 && was <= q.y + 0.5 && f.y >= q.y)
    if (p) land = p.y
  }
  if (land !== null && f.vy >= 0) {
    if (!f.ground) {
      emit(w, 'land', i, f.x, land, f.knocked ? 10 : 2)
      if (f.knocked) {
        f.knocked = false
        f.stun = 0
        f.down = 30
        f.vx *= 0.4
      }
    }
    f.y = land
    f.vy = 0
    f.ground = true
    f.jumps = f.hero.airJumps
    f.glide = 80
    f.gliding = false
  } else if (f.ground && f.y < GROUND && !PLATFORMS.some((q) => f.y === q.y && f.x > q.x - 8 && f.x < q.x + q.w + 8)) {
    f.ground = false
  }
}

const overlap = (ax: number, ay: number, aw: number, ah: number, f: Fighter) =>
  ax < f.x + f.hero.w / 2 && ax + aw > f.x - f.hero.w / 2 && ay < f.y && ay + ah > f.y - f.hero.h

function attacks(w: World, i: 0 | 1) {
  const f = w.f[i]
  const foe = w.f[i ? 0 : 1]
  const mv = moveOf(f)
  if (!f.act || !mv) return
  const { t, done } = f.act
  mv.hits.forEach((h, n) => {
    if (t < h.from || t > h.to) return
    const key = `${n}:${h.every ? Math.floor((t - h.from) / h.every) : 0}`
    if (done.includes(key)) return
    const x = f.face === 1 ? f.x + h.x : f.x - h.x - h.w
    if (!overlap(x, f.y + h.y, h.w, h.h, foe)) return
    // Serangan melingkar mendorong menjauh; serangan lurus mendorong ke arah hadap
    const dir = h.x < -50 ? (foe.x >= f.x ? 1 : -1) : f.face
    if (strike(w, i, h, dir, (foe.x * 2 + f.x) / 3, foe.y - foe.hero.h * 0.6)) done.push(key)
  })
}

function moveShots(w: World) {
  w.shots = w.shots.filter((s) => {
    if (s.kind === 'muka') {
      // Wajah Dasamuka membelok pelan ke arah lawan, tetapi tidak berbalik
      const foe = w.f[s.owner ? 0 : 1]
      s.vy = clamp(s.vy * 0.93 + clamp((foe.y - foe.hero.h * 0.55 - s.y) * 0.02, -0.7, 0.7), -7, 7)
    }
    s.x += s.vx
    s.y = s.kind === 'wave' ? floorAt(s.x, s.y) : s.y + s.vy
    if (--s.life <= 0 || s.x < -60 || s.x > W + 60 || (s.kind !== 'wave' && s.y > GROUND)) return false
    const { r, hit } = SHOTS[s.kind]
    const cy = s.kind === 'wave' ? s.y - r : s.y
    if (!overlap(s.x - r, cy - r, r * 2, r * 2, w.f[s.owner ? 0 : 1])) return true
    return !strike(w, s.owner, hit, s.vx >= 0 ? 1 : -1, s.x, cy)
  })
  // Dua anak panah biasa yang bertemu saling menghapus
  const light = (s: Shot) => SHOTS[s.kind].clash && s.life > 0
  for (const a of w.shots)
    for (const b of w.shots)
      if (a.owner < b.owner && light(a) && light(b) && Math.hypot(a.x - b.x, a.y - b.y) < 22) {
        a.life = b.life = 0
        emit(w, 'block', a.owner, a.x, a.y, 4)
      }
}

/** Pancasona dan sejenisnya: tumbang sekali, lalu bangkit dengan sebagian darah. */
function revive(w: World, i: 0 | 1) {
  const f = w.f[i]
  if (f.hp > 0 || !f.hero.revive || f.revived) return
  Object.assign(f, { revived: true, hp: Math.round(f.hero.hp * f.hero.revive.hp), act: null, guard: false, gliding: false, stun: 0, knocked: true, ground: false, vy: -7, inv: 120 })
  w.shots = w.shots.filter((s) => s.owner === i)
  w.stop = 30
  emit(w, 'revive', i, f.x, f.y - 60, 30)
}

export function step(w: World, inputs: [Input, Input]): void {
  w.ev = []
  // Tombol dicatat walau sedang jeda pukulan, supaya tidak ada tekanan yang hilang
  w.f.forEach((f, i) => {
    for (const b of BUTTONS) {
      const on = w.phase === 'fight' && inputs[i][b]
      if (on && !f.held[b]) f.buf[b] = BUFFER
      else if (f.buf[b] > 0 && !w.stop) f.buf[b]--
      f.held[b] = on
    }
  })
  if (w.stop > 0) {
    w.stop--
    return
  }
  w.t++
  w.phaseT++
  if (w.phase === 'intro') {
    if (w.phaseT === 1) emit(w, 'round', 0, W / 2, 200)
    if (w.phaseT >= 100) {
      w.phase = 'fight'
      w.phaseT = 0
      emit(w, 'fight', 0, W / 2, 200)
    }
    return
  }
  if (w.phase === 'over') return

  const fighting = w.phase === 'fight'
  for (const i of [0, 1] as const) {
    const f = w.f[i]
    if (f.inv > 0) f.inv--
    for (const id of SKILLS) if (f.cooldown[id] > 0) f.cooldown[id]--
    if (f.hp > 0) control(w, i, fighting ? inputs[i] : NO_INPUT)
    if (fighting) f.energy = Math.min(FULL, f.energy + 0.035)
    if (!f.guard) f.poise = Math.min(FULL, f.poise + 0.35)
  }
  move(w, 0)
  move(w, 1)
  if (fighting) {
    // Siapa yang diperiksa lebih dulu bergantian supaya adil
    const first = (w.t % 2) as 0 | 1
    attacks(w, first)
    attacks(w, first ? 0 : 1)
    moveShots(w)
  }

  // Tidak saling tembus di lantai yang sama
  const [a, b] = w.f
  const gap = (a.hero.w + b.hero.w) / 2 - 8
  if (a.ground && b.ground && a.y === b.y && !a.down && !b.down && a.hp > 0 && b.hp > 0 && Math.abs(a.x - b.x) < gap) {
    const push = (gap - Math.abs(a.x - b.x)) / 2
    const d = a.x <= b.x ? -1 : 1
    a.x = clamp(a.x + d * push, 30, W - 30)
    b.x = clamp(b.x - d * push, 30, W - 30)
  }

  if (fighting) {
    w.timer--
    revive(w, 0)
    revive(w, 1)
    const ko = a.hp <= 0 || b.hp <= 0
    if (ko || w.timer <= 0) {
      a.hp = Math.max(0, a.hp)
      b.hp = Math.max(0, b.hp)
      const ra = a.hp / a.hero.hp
      const rb = b.hp / b.hero.hp
      w.last = ra === rb ? null : ra > rb ? 0 : 1
      if (w.last !== null) w.wins[w.last]++
      w.phase = 'ko'
      w.phaseT = 0
      const loser = w.last === 0 ? b : a
      emit(w, 'ko', w.last === 0 ? 1 : 0, loser.x, loser.y - 50, 30)
    }
  } else if (w.phaseT >= 170) {
    if (Math.max(...w.wins) >= WINS_NEEDED) {
      w.phase = 'over'
      w.phaseT = 0
    } else nextRound(w)
  }
}
