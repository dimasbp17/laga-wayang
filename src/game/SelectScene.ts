import Phaser from 'phaser'
import { SHOWCASE } from '../art/hero'
import type { HeroId, MoveId } from '../core/heroes'
import { newMatch, type Fighter } from '../core/logic'
import { bakeDecor, embers, KAYON_ORIGIN, KAYON_RES } from './decor'
import { FighterView } from './FighterView'
import { add, newFx, paintBits, rnd, tick, type Fx } from './fx'
import { onResize, rgb, titleView, type View } from './paint'
import { playTitle } from './sounds'

const STEP = 1 / 60
/** Lama adu dua pahlawan sebelum masuk arena (detik) */
const MEET = 0.38
const CLASH = 0.95

interface Side {
  f: Fighter
  v: FighterView
  /** Detik sejak pahlawan ini dipilih */
  t: number
  /** Hitung mundur sebelum memeragakan jurus; 0 = tidak ada */
  wait: number
  /** Warna latar saat ini, bergerak menuju warna pahlawan */
  color: Phaser.Display.Color
  shade: Phaser.GameObjects.Image
  light: Phaser.GameObjects.Image
}

/** Pengecil di panggung untuk yang mahkotanya menjulang, supaya tidak tertutup tombol di HP */
const FIT: Partial<Record<HeroId, number>> = { rahwana: 0.84 }

/** Jurus yang diperagakan di panggung. Tukikan Gatotkaca butuh ruang terbang, jadi ia memeragakan Brajamusti. */
const DEMO: Partial<Record<HeroId, MoveId>> = { gatotkaca: 'ulti' }
const demoOf = (f: Fighter) => ({ id: DEMO[f.hero.id] ?? 'skill', t: 0, done: [] })

const part = (t: number, dur: number) => Phaser.Math.Clamp(t / dur, 0, 1)
const out = (k: number) => 1 - (1 - k) ** 3

/** Panggung pilih pahlawan: layar terbelah dua, pahlawan besar berhadapan. Pilihannya diatur React (`ui/Pick.tsx`). */
export class SelectScene extends Phaser.Scene {
  private heroes!: [HeroId, HeroId]
  private sides!: [Side, Side]
  private view!: View
  private fx!: Fx
  private panels!: Phaser.GameObjects.Graphics
  private batik!: Phaser.GameObjects.TileSprite
  private seam!: Phaser.GameObjects.Graphics
  private bits!: Phaser.GameObjects.Graphics
  private flash!: Phaser.GameObjects.Graphics
  private t = 0
  private debt = 0
  private turn = 0
  /** Yang sedang memilih (0/1); 2 = keduanya siap. Yang belum gilirannya tampil redup. */
  private pick: 0 | 1 | 2 = 0
  private clashT = -1
  private onClash: (() => void) | null = null

  constructor() {
    super('select')
  }

  init(heroes: [HeroId, HeroId]) {
    this.heroes = [...heroes]
    this.fx = newFx()
    this.t = this.debt = 0
    this.clashT = -1
    this.onClash = null
    this.pick = 0
  }

  create() {
    bakeDecor(this)
    this.panels = this.add.graphics()
    this.batik = this.add.tileSprite(0, 0, 64, 64, 'kawung').setAlpha(0.07)
    const extras = [0, 1].map(() => ({
      shade: this.add.image(0, 0, 'gunungan').setOrigin(0.5, KAYON_ORIGIN).setTint(0x000000).setAlpha(0.26),
      light: this.add.image(0, 0, 'sorot').setBlendMode(Phaser.BlendModes.ADD),
    }))
    this.seam = this.add.graphics()
    embers(this)
    this.sides = [0, 1].map((i) => ({
      ...extras[i],
      f: this.fighter(i as 0 | 1, this.heroes[i]),
      v: new FighterView(this, `pilih-${i}`),
      t: 0,
      wait: 0,
      color: Phaser.Display.Color.HexStringToColor('#2A1420'),
    })) as [Side, Side]
    this.bits = this.add.graphics()
    this.flash = this.add.graphics()
    this.cameras.main.setOrigin(0)
    onResize(this, () => {
      this.view = titleView(this.scale)
      this.cameras.main.setZoom(this.view.scale)
      for (const s of this.sides) {
        s.v.resize(this.view.scale * this.spot(0)[2])
        this.dress(s)
      }
      this.place()
    })
  }

  private ready(): boolean {
    return this.scene.isActive() && !!this.sides
  }

  /** Ganti pahlawan; memilih yang sama lagi = memeragakan jurusnya sekali lagi */
  setHero(side: 0 | 1, id: HeroId) {
    this.heroes[side] = id
    if (!this.ready()) return
    const s = this.sides[side]
    if (s.f.hero.id === id) return this.demo(side)
    s.f = this.fighter(side, id)
    s.t = 0
    s.wait = 0.42
    this.dress(s)
  }

  setTurn(turn: 0 | 1 | 2) {
    this.pick = turn
  }

  /** Pilihan dikunci: selalu ada bunyi & percikan, walau pahlawannya sedang beraksi */
  lock(side: 0 | 1) {
    if (this.ready()) this.demo(side, true)
  }

  /** Pahlawan memeragakan jurusnya */
  private demo(side: 0 | 1, locked = false) {
    const s = this.sides[side]
    if ((s.f.act && !locked) || this.clashT >= 0) return
    s.wait = 0
    s.f.act ??= demoOf(s.f)
    playTitle('kunci')
    const [x, y] = this.spot(side)
    this.fx.shake = 6
    add(this.fx, 22, () => ({ kind: 'spark', x: x + rnd(-60, 60), y: y - rnd(40, 260), vx: rnd(-9, 9), vy: rnd(-10, 2), life: rnd(20, 40), size: rnd(2, 6), color: Math.random() < 0.5 ? '#FFD43B' : '#FF922B' }))
  }

  /** Kedua pahlawan saling menerjang, lalu `done` (masuk arena). */
  clash(done: () => void) {
    if (!this.ready()) return done()
    this.onClash = done
    this.clashT = 0
    for (const s of this.sides) s.f.act = demoOf(s.f)
  }

  update(_: number, delta: number) {
    const dt = Math.min(80, delta) / 1000
    this.t += dt
    this.sides.forEach((s, i) => {
      s.t += dt
      if (s.wait > 0 && (s.wait -= dt) <= 0) this.demo(i as 0 | 1)
    })
    if (this.clashT >= 0) {
      const before = this.clashT
      this.clashT += dt
      if (before < MEET && this.clashT >= MEET) {
        playTitle('logo')
        this.fx.shake = 20
        const [x, y] = [480, this.spot(0)[1] - 170]
        add(this.fx, 50, () => ({ kind: 'spark', x, y, vx: rnd(-16, 16), vy: rnd(-14, 8), life: rnd(22, 48), size: rnd(3, 8), color: Math.random() < 0.5 ? '#FFD43B' : '#FF922B' }))
        add(this.fx, 1, () => ({ kind: 'star', x, y, life: 20, size: 120, color: '#FFF3B0' }))
      }
      if (this.clashT >= CLASH && this.onClash) {
        const done = this.onClash
        this.onClash = null
        done()
        return
      }
    }
    for (this.debt += dt; this.debt >= STEP; this.debt -= STEP) {
      tick(this.fx)
      for (const { f } of this.sides) if (f.act && ++f.act.t >= f.hero.moves[f.act.id].dur) f.act = null
    }
    // Yang sedang beraksi dilukis tiap frame; selain itu bergantian supaya ringan
    const now = this.turn++ % 2
    this.sides.forEach((s, i) => (s.f.act || i === now) && this.dress(s))
    this.place()
  }

  private fighter(side: 0 | 1, id: HeroId): Fighter {
    return newMatch(id, id).f[side]
  }

  private dress({ f, v }: Side) {
    v.paint(f, this.t, f.act ? undefined : SHOWCASE[f.hero.id])
  }

  /** Letak kaki & ukuran pahlawan */
  private spot(side: number): [number, number, number] {
    const { view } = this
    const [vw, vh] = [view.w / view.scale, view.h / view.scale]
    const tall = view.h > view.w
    const edge = tall ? 0.25 : 0.19
    return [view.left + vw * (side ? 1 - edge : edge), view.top + vh * (tall ? 0.4 : 0.79), tall ? 1.85 : 2.3]
  }

  private place() {
    const { view, fx, t } = this
    const [vw, vh] = [view.w / view.scale, view.h / view.scale]
    const [l, top, r, b] = [view.left - 30, view.top - 30, view.left + vw + 30, view.top + vh + 30]
    const cx = view.left + vw / 2
    this.cameras.main.setScroll(view.left - Math.sin(t * 90) * fx.shake * 0.6, view.top - Math.cos(t * 70) * fx.shake * 0.5)

    const lean = Math.min(vh, vw) * 0.09
    this.panels.clear()
    this.sides.forEach((s, i) => {
      const goal = Phaser.Display.Color.IntegerToColor(rgb(s.f.hero.color))
      for (const c of ['red', 'green', 'blue'] as const) s.color[c] += (goal[c] - s.color[c]) * 0.12
      const mix = (k: number) => Phaser.Display.Color.GetColor(s.color.red * k + 20, s.color.green * k + 8, s.color.blue * k + 18)
      const [hi, lo] = [mix(0.62), mix(0.12)]
      const edge = i ? r : l
      this.panels.fillGradientStyle(hi, hi, lo, lo, 1)
      this.panels.fillTriangle(edge, top, cx + lean, top, edge, b).fillTriangle(cx + lean, top, cx - lean, b, edge, b)
    })
    this.batik.setPosition(cx, view.top + vh / 2).setSize(vw + 80, vh + 80).setTilePosition(t * 9, t * 6)
    // Garis pemisah emas
    this.seam.clear()
    for (const [w, c] of [[13, 0x160a12], [6, 0xf2b632], [2, 0xffe99a]]) this.seam.lineStyle(w, c).lineBetween(cx + lean, top, cx - lean, b)

    const rush = this.clashT < 0 ? 0 : part(this.clashT, MEET) ** 3
    this.sides.forEach((s, i) => {
      const [x, y, size] = this.spot(i)
      const dir = i ? -1 : 1
      const act = s.f.act
      const lunge = act && this.clashT < 0 ? Math.sin((Math.PI * act.t) / s.f.hero.moves[act.id].dur) * 46 : 0
      const come = (1 - out(part(s.t, 0.26))) * -340
      s.v.image
        .setPosition(x + dir * (come + lunge) + (cx - dir * 70 - x) * rush, y)
        .setFlipX(i === 1)
        .setAlpha(part(s.t, 0.12))
      const fit = (FIT[s.f.hero.id] ?? 1) / view.scale
      s.v.image.setScale(fit, fit * (1 + Math.sin(t * 1.9 + i * 2) * 0.005))
      const dim = i > this.pick
      s.v.image.setTint(dim ? 0x6f6480 : 0xffffff)
      s.shade.setPosition(x, y + 26).setScale((size * 0.72) / KAYON_RES)
      s.light.setPosition(x, y - 66 * size).setScale(size * 3.4, size * 3.4).setTint(rgb(s.f.hero.color)).setAlpha((act ? 0.6 : dim ? 0.12 : 0.36) + Math.sin(t * 2.4 + i) * 0.04)
    })
    this.bits.clear()
    paintBits(this.bits, fx.bits)

    // Kilat: sekali saat beradu, lalu memutih menuju arena
    const white = this.clashT < MEET ? 0 : Math.max(0.8 * (1 - part(this.clashT - MEET, 0.2)), part(this.clashT - 0.7, CLASH - 0.72))
    this.flash.clear()
    if (white > 0) this.flash.fillStyle(0xfff3d6, white).fillRect(l, top, r - l, b - top)
  }
}
