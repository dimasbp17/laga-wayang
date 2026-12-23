import type { MoveId } from './heroes.ts'
import { canUlti, FULL, GROUND, isHidden, moveOf, SHOTS, NO_INPUT, type Input, type World } from './logic.ts'

export type Level = 'mudah' | 'sedang' | 'sulit'
export const LEVELS: { id: Level; name: string }[] = [
  { id: 'mudah', name: 'Mudah' },
  { id: 'sedang', name: 'Sedang' },
  { id: 'sulit', name: 'Sulit' },
]

/** react = jeda antar keputusan, spot = jeda melirik lawan yang menghilang (frame); sisanya peluang 0–1 */
const SKILL: Record<Level, { react: number; spot: number; guard: number; attack: number; special: number }> = {
  mudah: { react: 34, spot: 45, guard: 0.12, attack: 0.4, special: 0.18 },
  sedang: { react: 19, spot: 30, guard: 0.4, attack: 0.7, special: 0.45 },
  sulit: { react: 9, spot: 15, guard: 0.68, attack: 0.9, special: 0.75 },
}

export interface Mind {
  until: number
  plan: Input
  /** Tempat lawan terakhir terlihat */
  seen: { x: number; y: number } | null
  /** Kapan melirik lagi lawan yang menghilang */
  spot: number
  /** Ancaman besar terakhir yang sudah disadari (jurus atau panah lawan) */
  alarm: object | null
}
export const newMind = (): Mind => ({ until: 0, plan: NO_INPUT, seen: null, spot: 0, alarm: null })

/** Lawan komputer: mengambil keputusan baru setiap beberapa frame, seperti manusia yang butuh waktu bereaksi. */
export function think(w: World, i: 0 | 1, level: Level, mind: Mind): Input {
  if (w.phase !== 'fight') {
    mind.until = 0
    return NO_INPUT
  }
  // Tombol serang ditekan berulang, bukan ditahan
  const pulse = w.t % 6 < 3
  const act = (p: Input): Input => ({ ...p, light: p.light && pulse, skill: p.skill && pulse, skill2: p.skill2 && pulse, ulti: p.ulti && pulse })
  const me = w.f[i]
  const foe = w.f[i ? 0 : 1]
  const s = SKILL[level]
  // Tukikan, pamungkas yang memukul, dan panah penembus mudah terlihat, jadi rencana lama segera ditinggalkan
  const blow = foe.act && !isHidden(foe) && (foe.act.dive || (foe.act.id === 'ulti' && foe.hero.moves.ulti.hits.length > 0)) ? foe.act : null
  const piercer = w.shots.find((q) => q.owner !== i && SHOTS[q.kind].hit.pierce === 1 && Math.sign(q.vx) === Math.sign(me.x - q.x) && Math.abs(q.x - me.x) < 420)
  const threat = piercer ?? blow
  if (threat && threat !== mind.alarm) {
    mind.alarm = threat
    mind.until = Math.min(mind.until, w.t + Math.round(s.react * 0.35))
  }
  if (w.t < mind.until) return act(mind.plan)

  const { ai } = me.hero
  const roll = (p: number) => Math.random() < p
  // Lawan yang menghilang masih tampak samar, jadi letaknya diketahui lagi setiap beberapa saat, seperti mata manusia
  const lost = isHidden(foe)
  if (!lost || !mind.seen || w.t >= mind.spot) {
    mind.seen = { x: foe.x, y: foe.y }
    mind.spot = w.t + s.spot
  }
  const { seen } = mind
  const dx = seen.x - me.x
  const far = Math.abs(dx)
  const dy = seen.y - me.y
  const dir = dx >= 0 ? 1 : -1
  const level_ = Math.abs(dy) < 70
  const plan: Input = { ...NO_INPUT }
  let hold = s.react * (0.6 + Math.random() * 0.8)

  const foeMove = moveOf(foe)
  const swinging = !lost && !!foeMove && foe.act!.t < foeMove.dur * 0.6 && far < 170
  const arrow = w.shots.some((q) => q.owner !== i && Math.sign(q.vx) === Math.sign(me.x - q.x) && Math.abs(q.x - me.x) < 190)
  const reach = (r: [number, number]) => far >= r[0] && far <= r[1]
  /** Jurus yang tetap berguna walau lawan tidak setinggi kita: membidik, menukik, atau memberi efek diri */
  const free = (id: MoveId) => {
    const m = me.hero.moves[id]
    return !!m.buff || !!m.dive || !!m.shots?.some((q) => q.kind !== 'wave')
  }
  /** Ayunan lawan sudah lewat dan ia belum siap lagi: waktunya membalas */
  const open = !!foeMove && !lost && foe.act!.t > foeMove.dur * 0.6 && far < 150
  const helpless = foe.down > 0 || foe.inv > 0

  /**
   * Saat yang tepat. Selagi lawan jatuh, efek penguat bisa dinyalakan dengan aman, dan bidikan lama (Kunta)
   * sempat dilepas asal jaraknya cukup. Zirah disimpan sampai lawan bisa menyerang lagi.
   */
  const timely = (id: MoveId) => {
    const { buff, once } = me.hero.moves[id]
    return !helpless || (buff ? !buff.taken : !!once && foe.down > 12 && far > 170)
  }
  const ultiReach = reach(ai.ulti) || (helpless && timely('ulti'))

  // Jurus yang tahan pukulan sejak awal dipakai membalas ayunan jarak dekat
  if (swinging && level_ && me.ground && me.cooldown.skill2 <= 0 && me.hero.moves.skill2.armor?.[0] === 0 && far < 120 && roll(s.special)) {
    plan.skill2 = true
  } else if (piercer && me.ground && roll(s.guard)) {
    // Tidak bisa ditangkis: loncati
    plan.jump = true
    plan.x = dir
    hold = 12
  } else if (blow && far < 260 && roll(s.guard)) {
    plan.guard = true
    hold = 24
  } else if ((swinging || (arrow && !piercer)) && roll(s.guard)) {
    if (arrow && roll(0.45)) {
      plan.jump = true
      plan.x = dir
    } else plan.guard = true
    hold = 14 + Math.random() * 12
  } else if (me.energy >= FULL && canUlti(me) && timely('ulti') && ultiReach && (level_ || free('ulti')) && me.hp <= me.hero.hp * (ai.ultiBelow ?? 1) && roll(ai.ultiBelow ? Math.max(0.6, s.special) : s.special)) {
    plan.ulti = true
  } else if (me.cooldown.skill <= 0 && !helpless && reach(ai.skill) && (level_ || free('skill')) && roll(ai.keep ? Math.max(0.4, s.special) : s.special)) {
    plan.skill = true
  } else if (me.cooldown.skill2 <= 0 && timely('skill2') && reach(ai.skill2) && (level_ || free('skill2')) && roll(s.special)) {
    plan.skill2 = true
  } else if (far < ai.light && level_ && !helpless) {
    if (roll(open ? s.attack + 0.3 : s.attack)) {
      plan.light = true
      hold = Math.max(hold, 26)
    } else if (roll(0.5)) plan.guard = true
    else plan.x = -dir
  } else if (ai.keep && far < ai.keep * 0.7 && roll(0.55)) {
    // Pemanah menjaga jarak; kalau terpojok, loncat melewati lawan
    const cornered = me.x < 90 || me.x > 870
    plan.x = cornered ? dir : -dir
    plan.jump = cornered || roll(0.2)
  } else {
    plan.x = ai.keep && far < ai.keep && !roll(0.3) ? 0 : dir * (roll(0.92) ? 1 : 0)
    if (dy < -70 && far < 220) plan.jump = roll(0.7)
    else if (dy > 70 && me.ground && me.y < GROUND && far < 120) {
      plan.guard = true
      plan.jump = true
      hold = 6
    } else plan.jump = roll(0.07)
  }
  mind.plan = plan
  mind.until = w.t + Math.max(4, Math.round(hold))
  return act(plan)
}
