import Phaser from 'phaser'
import { SHOWCASE } from '../art/hero'
import type { HeroId } from '../core/heroes'
import { GROUND, newMatch, W, type Fighter } from '../core/logic'
import { Backdrop } from './Backdrop'
import { bakeDecor, embers, KAYON_ORIGIN, KAYON_RES } from './decor'
import { FighterView } from './FighterView'
import { add, newFx, paintBits, rnd, tick, type Fx } from './fx'
import { onResize, titleView, type View } from './paint'
import { playTitle } from './sounds'

export interface TitleSession {
  /** Putar pembuka dari awal; false = langsung ke keadaan akhir */
  intro: boolean
  onLogo: () => void
  onReady: () => void
}

/** Urutan pembuka (detik) */
const LIFT = 1.3
const LOGO = 2.75
const END = 3.5

interface Actor {
  id: HeroId
  /** Letak kaki & ukuran: layar mendatar, layar tegak */
  wide: [number, number, number]
  tall: [number, number, number]
  at: number
  /** Datang dari arah mana */
  from: [number, number]
  pose: (f: Fighter) => void
}
const CAST: Actor[] = [
  { id: 'gatotkaca', wide: [178, 232, 1.3], tall: [345, 200, 1.3], at: 1.75, from: [-500, -260], pose: (f) => Object.assign(f, { ground: false, gliding: true, vy: 1, vx: 5 }) },
  { id: 'hanoman', wide: [806, 222, 1.3], tall: [625, 200, 1.3], at: 1.95, from: [500, -260], pose: (f) => Object.assign(f, { ground: false, vx: -3, act: { id: 'skill2', t: 22, done: [] } }) },
  { id: 'arjuna', wide: [172, 512, 1.9], tall: [310, 480, 1.75], at: 2.15, from: [-520, 0], pose: (f) => (f.act = { id: 'ulti', t: 24, done: [] }) },
  { id: 'bima', wide: [800, 516, 1.8], tall: [656, 482, 1.6], at: 2.4, from: [520, 0], pose: () => {} },
]

const part = (t: number, from: number, dur: number) => Phaser.Math.Clamp((t - from) / dur, 0, 1)
const out = (k: number) => 1 - (1 - k) ** 3

/**
 * Layar judul: gunungan di kelir terangkat, para pahlawan masuk, lalu logo (React) menghantam layar.
 * Semua letak dihitung dari `t`, jadi melewati pembuka cukup dengan memajukan waktu.
 */
export class TitleScene extends Phaser.Scene {
  private session!: TitleSession
  private t = 0
  private fx!: Fx
  private view!: View
  private back!: Backdrop
  private rays!: Phaser.GameObjects.Graphics
  private bits!: Phaser.GameObjects.Graphics
  private flash!: Phaser.GameObjects.Graphics
  private kelir!: Phaser.GameObjects.Image
  private kayon!: Phaser.GameObjects.Image
  private mist!: Phaser.GameObjects.Image[]
  private cast!: { a: Actor; f: Fighter; v: FighterView }[]
  private turn = 0
  private flashT = 9
  private zoomT = 9

  constructor() {
    super('title')
  }

  init(session: TitleSession) {
    this.session = session
    this.t = session.intro ? 0 : END
    this.fx = newFx()
    this.flashT = this.zoomT = 9
  }

  create() {
    bakeDecor(this)
    this.back = new Backdrop(this, false)
    this.rays = this.add.graphics({ x: W / 2, y: 285 }).setBlendMode(Phaser.BlendModes.ADD)
    for (let i = 0; i < 12; i++) {
      // Sinar mulai dari tepi matahari, bukan dari satu titik
      const at = (r: number, a: number) => [Math.cos(a) * r, Math.sin(a) * r] as const
      const [a, b] = [(i * Math.PI) / 6, (i * Math.PI) / 6 + 0.2]
      const [p, q, r] = [at(110, (a + b) / 2), at(950, a), at(950, b)]
      this.rays.fillStyle(0xffc46b, i % 2 ? 0.05 : 0.09).fillTriangle(...p, ...q, ...r)
    }
    this.mist = [0, 1, 2].map(() => this.add.image(0, 0, 'kabut'))
    this.cast = CAST.map((a, i) => {
      const f = newMatch(a.id, a.id).f[a.from[0] < 0 ? 0 : 1]
      a.pose(f)
      return { a, f, v: new FighterView(this, `judul-${i}`) }
    })
    embers(this)
    this.bits = this.add.graphics()
    this.kelir = this.add.image(W / 2, 0, 'kelir')
    this.kayon = this.add.image(W / 2, 0, 'gunungan').setOrigin(0.5, KAYON_ORIGIN)
    this.flash = this.add.graphics()

    this.cameras.main.setOrigin(0)
    onResize(this, () => {
      const view = (this.view = titleView(this.scale))
      this.back.resize(view)
      for (const { a, f, v } of this.cast) {
        v.resize(view.scale * this.spot(a)[2])
        v.image.setScale(1 / view.scale)
        v.paint(f, 0, this.stance(f))
      }
      this.place()
    })
    if (!this.session.intro) {
      this.session.onLogo()
      this.session.onReady()
    }
  }

  /** Lewati pembuka */
  skip() {
    if (this.t < END) this.advanceTo(END, true)
  }

  /** Kilat & hentakan kamera saat tombol mulai ditekan */
  punch() {
    this.flashT = this.zoomT = 0
    this.fx.shake = 9
  }

  update(_: number, delta: number) {
    const dt = Math.min(80, delta) / 1000
    this.advanceTo(this.t + dt, false)
    this.flashT += dt
    this.zoomT += dt
    tick(this.fx)
    // Satu pahlawan per frame: kain & sayap tetap bergerak, tablet tidak kewalahan
    const { f, v } = this.cast[this.turn++ % this.cast.length]
    v.paint(f, this.t, this.stance(f))
    this.place()
  }

  private stance(f: Fighter) {
    return f.act ? undefined : SHOWCASE[f.hero.id]
  }

  private spot(a: Actor) {
    return this.view.w >= this.view.h ? a.wide : a.tall
  }

  private advanceTo(t: number, quiet: boolean) {
    const past = this.t
    this.t = t
    const cue = (at: number, run: () => void) => past < at && t >= at && run()
    if (!quiet) {
      cue(LIFT, () => playTitle('gunungan'))
      for (const { a } of this.cast)
        cue(a.at + 0.26, () => {
          playTitle('masuk')
          const [x, y, s] = this.spot(a)
          this.fx.shake = Math.max(this.fx.shake, s > 1.5 ? 13 : 5)
          if (s > 1.5) add(this.fx, 16, () => ({ kind: 'dust', x: x + rnd(-70, 70), y: y - 4, vx: rnd(-8, 8), vy: rnd(-4, 0), life: rnd(22, 40), size: rnd(10, 22), color: '#E8C9A4' }))
        })
    }
    cue(LOGO, () => {
      this.flashT = 0
      if (!quiet) {
        playTitle('logo')
        this.fx.shake = 18
        const y = this.view.top + (this.view.h / this.view.scale) * 0.26
        add(this.fx, 44, () => ({ kind: 'spark', x: W / 2 + rnd(-170, 170), y: y + rnd(-40, 40), vx: rnd(-13, 13), vy: rnd(-11, 5), life: rnd(22, 46), size: rnd(2, 6), color: Math.random() < 0.5 ? '#FFD43B' : '#FF922B' }))
      }
      this.session.onLogo()
    })
    cue(END, () => this.session.onReady())
  }

  private place() {
    const { t, view, fx } = this
    const [vw, vh] = [view.w / view.scale, view.h / view.scale]
    const mid = view.top + vh / 2

    // Kamera: mundur perlahan setelah gunungan terangkat, lalu bernapas halus
    const zoom = 1 + 0.16 * (1 - out(part(t, LIFT, 1.7))) + 0.05 * (1 - out(part(this.zoomT, 0, 0.7))) + 0.008 * (1 - Math.cos(Math.max(0, t - END) * 0.4))
    const cam = this.cameras.main.setZoom(view.scale * zoom)
    cam.setScroll(
      W / 2 - (W / 2 - view.left) / zoom - Math.sin(t * 90) * fx.shake * 0.6,
      mid - vh / 2 / zoom - Math.cos(t * 70) * fx.shake * 0.5,
    )

    this.rays.rotation = t * 0.035
    this.mist.forEach((m, i) => m.setPosition(W / 2 + Math.sin(t * 0.11 + i * 2.1) * vw * 0.4, GROUND + 34 + i * 16).setScale(11 + i * 2, 1.7).setAlpha(0.2))

    this.cast.forEach(({ a, v }, i) => {
      const [x, y, s] = this.spot(a)
      const k = 1 - out(part(t, a.at, 0.32))
      const air = s < 1.5
      const bob = air ? Math.sin(t * 1.5 + i * 1.7) * 7 : 0
      v.image.setPosition(x + a.from[0] * k + (air ? Math.cos(t * 0.9 + i) * 4 : 0), y + a.from[1] * k + bob).setVisible(t >= a.at).setFlipX(a.from[0] > 0)
      // Yang berdiri bernapas pelan, bertumpu di kaki
      if (!air) v.image.scaleY = (1 / view.scale) * (1 + Math.sin(t * 1.9 + i) * 0.006)
    })
    this.bits.clear()
    paintBits(this.bits, fx.bits)

    const lift = part(t, LIFT, 0.5) ** 2
    const shown = t < LIFT + 0.6
    this.kelir.setVisible(shown).setPosition(W / 2, mid).setDisplaySize(vw * 1.15, vh * 1.15).setAlpha((1 - part(t, LIFT + 0.05, 0.5)) * (0.94 + Math.sin(t * 23) * 0.03 + Math.sin(t * 9) * 0.03))
    const size = (Math.min(vh * 0.62, vw * 0.8) / 326) * (0.9 + 0.1 * out(part(t, 0, 0.7)))
    this.kayon
      .setVisible(shown)
      .setPosition(W / 2, mid + vh * 0.31 - lift * vh * 1.1)
      .setScale(size / KAYON_RES)
      .setRotation(Math.sin(t * 24) * 0.022 * part(t, 0.4, 0.5) + lift * 0.45)

    const f = 1 - part(this.flashT, 0, 0.4)
    this.flash.clear()
    if (f > 0) this.flash.fillStyle(0xfff3d6, f * 0.85).fillRect(view.left - 40, view.top - 40, vw + 80, vh + 80)
  }
}
