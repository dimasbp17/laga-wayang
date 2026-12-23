import Phaser from 'phaser'
import { defeatPose, victoryPose } from '../art/hero'
import type { HeroId } from '../core/heroes'
import { newMatch, type Fighter } from '../core/logic'
import { bakeDecor, embers, KAYON_ORIGIN, KAYON_RES } from './decor'
import { FighterView } from './FighterView'
import { add, newFx, paintBits, rnd, tick, type Fx } from './fx'
import { onResize, rgb, titleView, type View } from './paint'
import { playFinale, playTitle } from './sounds'

export interface FinaleSession {
  /** true = merayakan `hero`; false = `hero` (pemain) kalah dari `foe` */
  won: boolean
  hero: HeroId
  foe: HeroId
  onTitle: () => void
  onReady: () => void
}

const STEP = 1 / 60
/** Gunungan menutup arena, lalu mundur ke belakang pahlawan (detik) */
const CLOSE = 0.42
/** Pemenang mendarat / yang kalah mulai roboh */
const LAND = 1.0
const TITLE = { win: 1.3, lose: 1.7 }
const READY = 0.6

const part = (t: number, from: number, dur: number) => Phaser.Math.Clamp((t - from) / dur, 0, 1)
const out = (k: number) => 1 - (1 - k) ** 3
const mix = (a: number, b: number, k: number) => a + (b - a) * k

/**
 * Penutup laga. Menang: gunungan emas terbuka, pahlawan melompat turun dan bersorak di tengah sinar & taburan bunga.
 * Kalah: lampu meredup, pahlawan jatuh berlutut, bayangan lawan membesar di kelir.
 * Seperti layar judul, semua letak dihitung dari `t`; judul & tombolnya React (`ui/Fight.tsx`).
 */
export class FinaleScene extends Phaser.Scene {
  private session!: FinaleSession
  private t = 0
  private debt = 0
  private fx!: Fx
  private view!: View
  private hero!: { f: Fighter; v: FighterView }
  private foe!: { f: Fighter; v: FighterView }
  private bg!: Phaser.GameObjects.Graphics
  private kelir!: Phaser.GameObjects.Image
  private batik!: Phaser.GameObjects.TileSprite
  private rays!: Phaser.GameObjects.Graphics
  private kayon!: Phaser.GameObjects.Image
  private light!: Phaser.GameObjects.Image
  private floor!: Phaser.GameObjects.Graphics
  private bits!: Phaser.GameObjects.Graphics
  private flash!: Phaser.GameObjects.Graphics
  private fall: Phaser.GameObjects.Particles.ParticleEmitter | null = null

  constructor() {
    super('finale')
  }

  init(session: FinaleSession) {
    this.session = session
    this.t = this.debt = 0
    this.fx = newFx()
    this.fall = null
  }

  create() {
    const { won, hero, foe } = this.session
    bakeDecor(this)
    this.bg = this.add.graphics()
    this.kelir = this.add.image(0, 0, 'kelir')
    this.batik = this.add.tileSprite(0, 0, 64, 64, 'kawung').setAlpha(won ? 0.08 : 0.04)
    this.rays = this.add.graphics().setBlendMode(Phaser.BlendModes.ADD)
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8
      const w = i % 2 ? 0.1 : 0.15
      this.rays.fillStyle(i % 2 ? rgb(this.fighter(hero).hero.color) : 0xffc46b, i % 2 ? 0.34 : 0.17)
      this.rays.fillTriangle(0, 0, Math.cos(a - w) * 1500, Math.sin(a - w) * 1500, Math.cos(a + w) * 1500, Math.sin(a + w) * 1500)
    }
    // Bayangan wayang lawan di kelir
    this.foe = { f: this.fighter(foe), v: new FighterView(this, 'penutup-lawan') }
    this.foe.v.image.setTint(0x000000).setVisible(!won).setFlipX(true)
    this.light = this.add.image(0, 0, 'sorot').setBlendMode(Phaser.BlendModes.ADD)
    this.kayon = this.add.image(0, 0, 'gunungan').setOrigin(0.5, KAYON_ORIGIN)
    this.floor = this.add.graphics()
    this.hero = { f: this.fighter(hero), v: new FighterView(this, 'penutup') }
    if (!won) this.hero.f.hp = 0
    if (won) embers(this)
    this.bits = this.add.graphics()
    this.flash = this.add.graphics()
    this.cameras.main.setOrigin(0)
    onResize(this, () => {
      this.view = titleView(this.scale)
      this.hero.v.resize(this.view.scale * this.spot().size)
      this.foe.v.resize(this.view.scale * 1.6)
      this.shower()
      this.paint()
    })
    playFinale(won, won ? TITLE.win : TITLE.lose)
  }

  update(_: number, delta: number) {
    const dt = Math.min(80, delta) / 1000
    const past = this.t
    this.t += dt
    const cue = (at: number, run: () => void) => past < at && this.t >= at && run()
    const { won, onTitle, onReady } = this.session
    // Arena sudah tertutup seluruhnya, jadi tidak perlu digambar lagi
    cue(CLOSE, () => this.scene.setVisible(false, 'arena'))
    if (won) cue(LAND, () => this.land())
    else cue(LAND + 0.5, () => this.thud())
    const title = won ? TITLE.win : TITLE.lose
    cue(title, onTitle)
    cue(title + READY, onReady)
    for (this.debt += dt; this.debt >= STEP; this.debt -= STEP) tick(this.fx)
    this.paint()
  }

  private fighter(id: HeroId): Fighter {
    return newMatch(id, id).f[0]
  }

  /** Letak kaki & ukuran pahlawan: kiri di layar mendatar, separuh atas di layar tegak */
  private spot() {
    const { view } = this
    const [vw, vh] = [view.w / view.scale, view.h / view.scale]
    const tall = view.h > view.w
    const size = tall ? Math.min(vh * 0.0021, 2.6) : 2.15
    return { x: view.left + vw * (tall ? 0.5 : 0.27), y: view.top + vh * (tall ? 0.5 : 0.88), size, vw, vh }
  }

  /** Taburan bunga (menang) atau abu (kalah), selebar layar */
  private shower() {
    const { view } = this
    const { vw } = this.spot()
    const { won } = this.session
    this.fall?.destroy()
    this.fall = this.add.particles(0, 0, won ? 'kelopak' : 'bara', {
      x: { min: view.left - 60, max: view.left + vw + 60 }, y: view.top - 30,
      lifespan: 7000, speedY: won ? { min: 70, max: 170 } : { min: 24, max: 60 }, speedX: { min: -34, max: 34 },
      scale: won ? { min: 0.25, max: 0.6 } : { min: 0.05, max: 0.14 }, rotate: { start: 0, end: 540 },
      tint: won ? [0xffd43b, 0xff5c5c, 0xffffff, 0xff922b, 0xffa8c5] : [0x9a8fb0, 0x6d6480], alpha: won ? 1 : 0.7,
      frequency: won ? 42 : 90, advance: won ? 0 : 5000, emitting: !won || this.t > LAND,
    })
  }

  private land() {
    const { x, y } = this.spot()
    playTitle('masuk')
    this.fx.shake = 20
    this.fall?.start()
    add(this.fx, 3, () => ({ kind: 'ring', x, y: y - 6, life: rnd(22, 44), size: rnd(180, 330), color: '#FFE08A' }))
    add(this.fx, 26, () => ({ kind: 'dust', x: x + rnd(-90, 90), y: y - 4, vx: rnd(-11, 11), vy: rnd(-5, 0), life: rnd(24, 46), size: rnd(10, 24), color: '#E8C9A4' }))
    add(this.fx, 50, () => ({ kind: 'spark', x, y: y - rnd(0, 120), vx: rnd(-15, 15), vy: rnd(-17, -2), life: rnd(30, 62), size: rnd(3, 7), color: Math.random() < 0.5 ? '#FFD43B' : '#FF922B' }))
  }

  /** Lutut menghantam lantai */
  private thud() {
    const { x, y } = this.spot()
    playTitle('masuk')
    this.fx.shake = 9
    add(this.fx, 16, () => ({ kind: 'dust', x: x + rnd(-70, 70), y: y - 4, vx: rnd(-6, 6), vy: rnd(-2.5, 0), life: rnd(26, 48), size: rnd(8, 18), color: '#6D6480' }))
  }

  private paint() {
    const { t, view, fx, session: { won } } = this
    const { x, y, size, vw, vh } = this.spot()
    const [l, top, w, h] = [view.left - 40, view.top - 40, vw + 80, vh + 80]
    const cx = view.left + vw / 2
    const open = t >= CLOSE
    this.cameras.main
      .setZoom(view.scale)
      .setScroll(view.left - Math.sin(t * 90) * fx.shake * 0.6, view.top - Math.cos(t * 70) * fx.shake * 0.5)

    // Sebelum gunungan menutup, arena masih terlihat dan makin gelap
    this.bg.clear()
    if (!open) this.bg.fillStyle(0x140818, 0.9 * part(t, 0, CLOSE))
    else if (won) this.bg.fillGradientStyle(0x7d1322, 0x5b1320, 0x2a0c1a, 0x1a0a14, 1)
    else this.bg.fillGradientStyle(0x1d1836, 0x120e24, 0x0b0814, 0x07050d, 1)
    this.bg.fillRect(l, top, w, h)
    const chest = y - 70 * size
    // Kain kelir harus melewati semua tepi layar supaya batasnya tidak terlihat
    const glow = Math.max(vw * 1.75, vh * 1.9)
    // Lampu blencong: tenang saat menang, nyaris padam saat kalah
    const flicker = won ? 0.4 + Math.sin(t * 3) * 0.03 : (0.42 + Math.sin(t * 17) * 0.03 + Math.sin(t * 6.3) * 0.05) * part(t, CLOSE, 0.9)
    this.kelir.setVisible(open).setPosition(x + (won ? 0 : 60), chest).setDisplaySize(glow, glow).setAlpha(flicker).setTint(won ? 0xffffff : 0xb04a5a).setBlendMode(Phaser.BlendModes.ADD)
    this.batik.setVisible(open).setPosition(cx, view.top + vh / 2).setSize(w, h).setTilePosition(t * 9, t * 6)
    const shine = won ? out(part(t, LAND, 0.5)) : 0
    this.rays.setVisible(shine > 0).setPosition(x, chest).setRotation(t * 0.16).setScale(shine).setAlpha(0.85 + Math.sin(t * 2.2) * 0.15)
    this.light.setVisible(open).setPosition(x, chest).setScale(size * 4.2).setTint(won ? rgb(this.hero.f.hero.color) : 0x8f86c4).setAlpha(won ? 0.5 * shine : 0.16)

    // Gunungan: naik menutup layar, lalu mengecil dan berdiri di belakang pahlawan
    const back = out(part(t, CLOSE, 0.55))
    const giant = Math.max(vw / 90, vh / 130)
    const rest = size * 0.72
    const rise = 1 - out(part(t, 0, CLOSE))
    const mid = view.top + vh / 2
    this.kayon
      .setPosition(mix(cx, x + (won ? 0 : -size * 62), back), mix(mid + 125 * giant + rise * (vh / 2 + 200 * giant), y + 12, back))
      .setScale(mix(giant, rest, back) / KAYON_RES)
      .setRotation(won ? Math.sin(t * 1.4) * 0.014 * back : -0.2 * back)
      .setTint(won ? 0xffffff : 0x5a4a78)
      .setAlpha(won ? 1 : mix(1, 0.55, back))

    this.floor.clear()
    if (back > 0.6) this.floor.fillStyle(0x0a0410, 0.55 * part(t, LAND - 0.24, 0.2)).fillEllipse(x, y + 3, 78 * size, 15 * size)

    const { f, v } = this.hero
    const drop = won ? 1 - part(t, LAND - 0.24, 0.24) : 0
    f.ground = drop === 0
    f.vy = drop ? 8 : 0
    v.paint(f, t, won ? (drop ? undefined : victoryPose(f.hero.id, t - LAND)) : defeatPose(t - LAND + 0.3))
    // Sorak: menghentak kecil mengikuti irama
    const hop = won && t > LAND + 0.6 ? Math.abs(Math.sin((t - LAND - 0.6) * 4)) * 5 : 0
    v.image.setVisible(won ? t >= LAND - 0.24 : open).setPosition(x, y - drop * vh - hop).setScale(1 / view.scale)

    if (!won) {
      const s = this.foe
      const loom = out(part(t, LAND, 2.2))
      s.v.paint(s.f, t, victoryPose(s.f.hero.id, t - LAND - 0.5))
      s.v.image.setPosition(x + 62 * size, y + 10).setScale((mix(0.85, 1.22, loom) * size) / (view.scale * 1.6)).setAlpha(0.72 * loom)
    }

    this.bits.clear()
    paintBits(this.bits, fx.bits)
    this.flash.clear()
    const f1 = open ? 1 - part(t, CLOSE, 0.3) : 0
    const f2 = won && t >= LAND ? 0.7 * (1 - part(t, LAND, 0.28)) : 0
    const white = Math.max(won ? f1 : f1 * 0.35, f2)
    if (white > 0) this.flash.fillStyle(won ? 0xfff3d6 : 0x8f86c4, white).fillRect(l, top, w, h)
  }
}
