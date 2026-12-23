import Phaser from 'phaser'
import { LINE } from '../art/hero'
import { newMind, think, type Level } from '../core/ai'
import type { HeroId } from '../core/heroes'
import { GROUND, isHidden, newMatch, PLATFORMS, sizeOf, step, type Input, type World } from '../core/logic'
import { Backdrop } from './Backdrop'
import { FighterView } from './FighterView'
import { advance, AURA, newFx, paintBits, react, type Fx } from './fx'
import { fitView, onResize, rgb, setProp, type View } from './paint'
import { playEvents } from './sounds'

const STEP = 1000 / 60

export interface ArenaSession {
  heroes: [HeroId, HeroId]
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
    this.debt = this.time_ = 0
    this.shots = []
    this.grow = [1, 1]
  }

  create() {
    this.back = new Backdrop(this)
    this.under = this.add.graphics()
    this.views = [new FighterView(this, 'petarung-0'), new FighterView(this, 'petarung-1')]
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

  private paint() {
    const { world: w, fx, view, under, over, session, time_: time } = this
    this.back.update(time)
    this.cameras.main.setScroll(view.left - Math.sin(time * 90) * fx.shake * 0.6, view.top - Math.cos(time * 70) * fx.shake * 0.5)

    under.clear()
    over.clear()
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
      v.draw(f, time, size)
      // Yang sedang menyerang tampil paling depan
      v.image.setAlpha(hidden ? (mine ? 0.32 : 0.07) : f.inv > 0 && w.t % 8 < 3 ? 0.45 : 1).setDepth(f.act && !w.f[i ? 0 : 1].act ? 2 : 1)

      // Penanda pemain, supaya jelas walau pahlawannya sama
      if (f.hp <= 0 || !mine) return
      const y = f.y - f.hero.h * 1.5 * size
      over.fillStyle(rgb(LINE)).fillTriangle(f.x - 12, y - 5, f.x + 12, y - 5, f.x, y + 11)
      over.fillStyle(i ? 0x66d9e8 : 0xffd43b).fillTriangle(f.x - 7, y - 2, f.x + 7, y - 2, f.x, y + 7)
    })

    w.shots.forEach((s, i) => {
      const img = (this.shots[i] ??= this.add.image(0, 0, s.kind).setDepth(3))
      const wave = s.kind === 'wave'
      // Wajah Dasamuka dicerminkan supaya tidak terbalik saat melesat ke kiri
      const flip = s.kind === 'muka' && s.vx < 0 ? -1 : 1
      setProp(img, s.kind, wave && s.vx < 0 ? -1 : 1, flip * (wave ? Math.min(1, s.life / 12) * (0.9 + Math.sin(time * 40) * 0.1) : 1))
      img.setPosition(s.x, s.y).setRotation(wave ? 0 : Math.atan2(s.vy, s.vx)).setVisible(true)
    })
    for (let i = w.shots.length; i < this.shots.length; i++) this.shots[i].setVisible(false)
    paintBits(over, fx.bits)
  }
}
