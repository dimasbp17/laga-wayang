import Phaser from 'phaser'
import { defeatPose, LINE, victoryPose } from '../art/hero'
import type { ArenaId } from '../art/latar'
import { newMind, think, type Level } from '../core/ai'
import type { HeroId } from '../core/heroes'
import { GROUND, H, isHidden, newMatch, PLATFORMS, sizeOf, step, W, type Input, type World } from '../core/logic'
import { Backdrop } from './Backdrop'
import { FighterView } from './FighterView'
import { advance, AURA, newFx, paintBits, react, type Fx } from './fx'
import { fitView, onResize, rgb, setProp, type View } from './paint'
import { playEvents } from './sounds'

const STEP = 1000 / 60
/** KO: lama sorotan pada yang tumbang sebelum kamera beralih ke pemenang (detik) */
export const FALL = 1.35
const ease = (k: number) => 1 - (1 - Math.max(0, Math.min(1, k))) ** 3

export interface ArenaSession {
  heroes: [HeroId, HeroId]
  arena: ArenaId
  /** Tingkat lawan komputer; null = dua pemain */
  level: Level | null
  labels: [string, string]
  /** Dibaca sekali per langkah permainan */
  read: (side: 0 | 1) => Input
  /** Setiap frame, untuk penunjuk isi ulang jurus */
  onFrame: (w: World) => void
  onOver: (winner: 0 | 1, wins: [number, number]) => void
}

/** Mode Arena: satu lawan satu. Aturannya di `core/logic.ts`; scene ini hanya menjalankan dan menampilkannya. */
export class ArenaScene extends Phaser.Scene {
  session!: ArenaSession
  world!: World
  fx!: Fx
  view!: View
  private mind = newMind()
  private debt = 0
  /** Besar badan yang tampil, bergerak pelan menuju ukuran sebenarnya */
  private grow: [number, number] = [1, 1]
  private time_ = 0
  /** Detik sejak ronde berakhir; 0 = masih bertarung */
  koT = 0
  /** Kamera saat ini: pusat & pembesaran, bergerak halus menuju sasarannya */
  private cam = { x: W / 2, y: H / 2, z: 1 }
  private back!: Backdrop
  private views!: [FighterView, FighterView]
  private under!: Phaser.GameObjects.Graphics
  private over!: Phaser.GameObjects.Graphics
  private shots: Phaser.GameObjects.Image[] = []

  constructor() {
    super('arena')
  }

  init(session: ArenaSession) {
    this.session = session
    this.world = newMatch(...session.heroes)
    this.fx = newFx()
    this.mind = newMind()
    this.debt = this.time_ = this.koT = 0
    this.cam = { x: W / 2, y: H / 2, z: 1 }
    this.shots = []
    this.grow = [1, 1]
  }

  create() {
    this.back = new Backdrop(this, this.session.arena)
    this.under = this.add.graphics()
    this.views = [new FighterView(this, 'petarung-0', true), new FighterView(this, 'petarung-1', true)]
    this.over = this.add.graphics().setDepth(4)
    this.cameras.main.setOrigin(0)
    onResize(this, () => {
      this.view = fitView(this.scale)
      this.cameras.main.setZoom(this.view.scale)
      this.back.resize(this.view)
      for (const v of this.views) v.resize(this.view.scale)
      this.paint()
    })
    this.scene.launch('hud', this)
    this.cameras.main.flash(380, 255, 243, 214)
  }

  update(_: number, delta: number) {
    const { world: w, fx, session } = this
    if (w.phase === 'over') return
    const dt = Math.min(80, delta)
    // KO diputar lambat sesaat
    this.debt += w.phase === 'ko' && w.phaseT < 30 ? dt * 0.4 : dt
    this.time_ += dt / 1000
    this.koT = w.phase === 'ko' ? this.koT + dt / 1000 : 0
    this.aim(dt / 1000)
    while (this.debt >= STEP) {
      this.debt -= STEP
      const a = session.read(0)
      step(w, [a, session.level ? think(w, 1, session.level, this.mind) : session.read(1)])
      react(fx, w, w.ev)
      playEvents(w.ev)
      advance(fx, w)
    }
    session.onFrame(w)
    this.paint()
    // `step` bisa mengubah fase di dalam loop di atas
    if ((w.phase as World['phase']) === 'over') session.onOver(w.wins[0] > w.wins[1] ? 0 : 1, w.wins)
  }

  /** Yang tumbang di ronde ini; null = seri atau waktu habis */
  private fallen() {
    const { last, f } = this.world
    const loser = last === null ? null : f[last ? 0 : 1]
    return loser && loser.hp <= 0 ? loser : null
  }

  /** Gaya di akhir ronde, setelah kamera beralih ke pemenang: ia bersorak, lawan yang masih berdiri berlutut */
  private pose(i: number) {
    const { koT, world: w } = this
    const f = w.f[i]
    if (koT <= FALL || w.last === null || !f.ground) return
    if (w.last === i) return victoryPose(f.hero.id, koT - FALL)
    return f.hp > 0 ? defeatPose(koT - FALL) : undefined
  }

  /** Arahkan kamera: mendekat ke yang tumbang, lalu ke pemenang, selain itu seluruh arena */
  private aim(dt: number) {
    const { world: w, koT, cam } = this
    let [x, y, z] = [W / 2, H / 2, 1]
    if (koT > 0) {
      const f = w.last !== null && koT >= FALL ? w.f[w.last] : this.fallen()
      ;[x, y, z] = f ? [f.x, f.y - 80, koT < FALL ? 1.5 : 1.75] : [(w.f[0].x + w.f[1].x) / 2, GROUND - 90, 1.15]
    }
    const k = 1 - Math.exp(-dt * (koT > 0 && koT < FALL ? 11 : 6))
    cam.x += (x - cam.x) * k
    cam.y += (y - cam.y) * k
    cam.z += (z - cam.z) * k
  }

  /** Suasana akhir ronde: arena menggelap, garis kejut dari yang tumbang, lalu sinar di belakang pemenang */
  private drama(time: number) {
    const { world: w, view, under, over, koT } = this
    if (!koT) return
    const [vw, vh] = [view.w / view.scale, view.h / view.scale]
    under.fillStyle(0x140818, 0.62 * ease(koT / 0.25)).fillRect(view.left - 40, view.top - 40, vw + 80, vh + 80)
    if (w.last === null) return
    const wedge = (g: Phaser.GameObjects.Graphics, x: number, y: number, a: number, half: number, r0: number, r1: number) =>
      g.fillTriangle(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a - half) * r1, y + Math.sin(a - half) * r1, x + Math.cos(a + half) * r1, y + Math.sin(a + half) * r1)
    const f = this.fallen()
    if (f && koT < 0.6) {
      over.fillStyle(0xfff3d6, 0.75 * (1 - koT / 0.6))
      for (let n = 0; n < 26; n++) wedge(over, f.x, f.y - 60, n * 0.2417 + Math.sin(n * 7.3) * 0.09, 0.014 + (n % 3) * 0.008, 120 + (n % 4) * 34 + koT * 260, 1500)
    }
    const win = w.f[w.last]
    const k = ease((koT - FALL) / 0.45)
    if (k <= 0) return
    for (let n = 0; n < 14; n++) {
      under.fillStyle(n % 2 ? rgb(win.hero.color) : 0xffd97a, (n % 2 ? 0.34 : 0.2) * k)
      wedge(under, win.x, win.y - 70, (n * Math.PI) / 7 + time * 0.35, 0.13, 0, 900 * k)
    }
  }

  private paint() {
    const { world: w, fx, view, under, over, session, cam, time_: time } = this
    this.back.update(time)
    // Kamera yang mendekat tidak boleh memperlihatkan tepi luar gambar latar
    const [vw, vh] = [view.w / view.scale / cam.z, view.h / view.scale / cam.z]
    const keep = (v: number, from: number, all: number, part: number) => Math.max(from, Math.min(from + all - part, v))
    this.cameras.main.setZoom(view.scale * cam.z).setScroll(
      keep(cam.x - vw / 2, view.left, vw * cam.z, vw) - Math.sin(time * 90) * fx.shake * 0.6,
      keep(cam.y - vh / 2, view.top, vh * cam.z, vh) - Math.cos(time * 70) * fx.shake * 0.5,
    )

    under.clear()
    over.clear()
    this.drama(time)
    w.f.forEach((f, i) => {
      const low = PLATFORMS.find((p) => f.x > p.x && f.x < p.x + p.w && f.y <= p.y + 1)?.y ?? GROUND
      const k = Math.max(0.35, 1 - (low - f.y) / 300)
      const size = (this.grow[i] += (sizeOf(f) - this.grow[i]) * 0.16)
      // Yang menghilang tinggal bayangan samar bagi pemainnya sendiri, dan nyaris tak tampak bagi lawannya
      const hidden = isHidden(f)
      const mine = !hidden || (session.level !== null && i === 0)
      if (mine) under.fillStyle(0x1e0c1e, hidden ? 0.15 : 0.35).fillEllipse(f.x, low + 1, 60 * k * size, 12 * k * size)
      if (f.buff && !hidden) {
        // Aura di belakang badan; berkedip saat hampir habis
        const glow = f.buff.t < 60 && w.t % 12 < 5 ? 0.06 : 0.17 + Math.sin(time * 7) * 0.04
        const mid = f.y - f.hero.h * 0.52 * size
        for (const r of [1.25, 1]) under.fillStyle(rgb(AURA[f.buff.def.id]), glow).fillEllipse(f.x, mid, 104 * r * size, 150 * r * size)
      }

      const v = this.views[i]
      v.draw(f, time, size, this.pose(i))
      // Yang sedang menyerang tampil paling depan
      v.image.setAlpha(hidden ? (mine ? 0.32 : 0.07) : f.inv > 0 && w.t % 8 < 3 ? 0.45 : 1).setDepth(f.act && !w.f[i ? 0 : 1].act ? 2 : 1)

      // Penanda pemain, supaya jelas walau pahlawannya sama
      if (f.hp <= 0 || !mine || this.koT) return
      const y = f.y - f.hero.h * 1.5 * size
      over.fillStyle(rgb(LINE)).fillTriangle(f.x - 12, y - 5, f.x + 12, y - 5, f.x, y + 11)
      over.fillStyle(i ? 0x66d9e8 : 0xffd43b).fillTriangle(f.x - 7, y - 2, f.x + 7, y - 2, f.x, y + 7)
    })

    // Panah yang masih melayang berhenti di akhir ronde; singkirkan saat pemenang bergaya
    const shots = this.koT > FALL ? [] : w.shots
    shots.forEach((s, i) => {
      const img = (this.shots[i] ??= this.add.image(0, 0, s.kind).setDepth(3))
      const wave = s.kind === 'wave'
      // Wajah Dasamuka dicerminkan supaya tidak terbalik saat melesat ke kiri
      const flip = s.kind === 'muka' && s.vx < 0 ? -1 : 1
      setProp(img, s.kind, wave && s.vx < 0 ? -1 : 1, flip * (wave ? Math.min(1, s.life / 12) * (0.9 + Math.sin(time * 40) * 0.1) : 1))
      img.setPosition(s.x, s.y).setRotation(wave ? 0 : Math.atan2(s.vy, s.vx)).setVisible(true)
    })
    for (let i = shots.length; i < this.shots.length; i++) this.shots[i].setVisible(false)
    paintBits(over, fx.bits)
  }
}
