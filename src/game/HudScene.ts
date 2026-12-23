import Phaser from 'phaser'
import { GOLD, LINE } from '../art/hero'
import { FULL } from '../core/logic'
import type { ArenaScene } from './ArenaScene'
import { onResize, rgb } from './paint'

type Text = Phaser.GameObjects.Text
const FONT = "'Baloo 2', system-ui, sans-serif"
const EMPTY = 0x4a3a46

/** Papan skor, spanduk jurus, dan aba-aba ronde. Scene sendiri supaya tidak ikut terguncang. */
export class HudScene extends Phaser.Scene {
  private arena!: ArenaScene
  private g!: Phaser.GameObjects.Graphics
  private names!: Text[]
  private timer!: Text
  private strip!: Phaser.GameObjects.Graphics
  private who!: Text
  private move!: Text
  private shout!: Text
  /** Lebar layar & tinggi tulisan tengah, dalam satuan papan skor */
  private vw = 0
  private mid = 0

  constructor() {
    super('hud')
  }

  create(arena: ArenaScene) {
    this.arena = arena
    this.g = this.add.graphics()
    this.names = [this.label(21), this.label(21)]
    this.timer = this.label(40)
    this.strip = this.add.graphics()
    this.who = this.label(20, '#FFE9A8')
    this.move = this.label(38)
    this.shout = this.label(72)
    this.cameras.main.setOrigin(0)
    onResize(this, () => {
      const { view } = arena
      // Di layar tegak arena jadi kecil, jadi papan skor memakai ukurannya sendiri
      const hs = view.h > view.w ? view.w / 560 : view.scale
      this.cameras.main.setZoom(hs)
      this.vw = view.w / hs
      this.mid = ((205 - view.top) * view.scale) / hs
      for (const t of [...this.names, this.timer, this.who, this.move, this.shout]) t.setResolution(hs)
      this.paint()
    })
  }

  update() {
    this.paint()
  }

  private label(size: number, color = '#ffffff'): Text {
    return this.add.text(0, 0, '', { fontFamily: FONT, fontSize: size, fontStyle: '800', color, stroke: LINE, strokeThickness: size * 0.24 })
  }

  /** Letakkan tulisan dengan garis dasar huruf di `y`. `ax`: 0 = rata kiri, 0.5 = tengah, 1 = rata kanan. */
  private put(t: Text, s: string, x: number, y: number, ax = 0.5) {
    if (t.text !== s) t.setText(s)
    t.setVisible(true).setOrigin(ax, (t.style.strokeThickness / 2 + t.getTextMetrics().ascent) / t.height).setPosition(x, y)
  }

  private bar(x: number, y: number, w: number, h: number, k: number, color: number, right: boolean, ghost = 0) {
    const { g } = this
    g.fillStyle(rgb(LINE)).fillRect(x - 3, y - 3, w + 6, h + 6)
    g.fillStyle(EMPTY).fillRect(x, y, w, h)
    for (const [v, c] of [[ghost, 0xffe3e3], [k, color]]) {
      const len = w * Math.max(0, Math.min(1, v))
      if (len) g.fillStyle(c).fillRect(right ? x + w - len : x, y, len, h)
    }
    g.fillStyle(0xffffff, 0.28).fillRect(x, y, w, h * 0.32)
  }

  private paint() {
    const { g, vw, mid, strip } = this
    const { world: w, fx, session } = this.arena
    g.clear()
    const len = Math.min(360, vw / 2 - 62)
    w.f.forEach((f, i) => {
      const right = i === 1
      const x = right ? vw - 18 - len : 18
      const k = f.hp / f.hero.hp
      this.bar(x, 18, len, 21, k, k > 0.5 ? 0x51cf66 : k > 0.25 ? 0xffc93c : 0xff5c5c, right, fx.ghost[i])
      const full = f.energy >= FULL
      this.bar(x + (right ? len * 0.35 : 0), 48, len * 0.65, 9, f.energy / FULL, full ? (w.t % 20 < 10 ? 0xfff3b0 : rgb(GOLD)) : 0x4dabf7, right)
      if (f.poise < FULL) this.bar(x + (right ? len * 0.7 : 0), 64, len * 0.3, 4, f.poise / FULL, 0xced4da, right)
      this.put(this.names[i], `${f.hero.name}${session.labels[i]}`, right ? vw - 18 : 18, 88, right ? 1 : 0)
      // Permata hijau = kesempatan bangkit masih ada
      if (f.hero.revive) {
        const cx = right ? x + len * 0.35 - 14 : x + len * 0.65 + 14
        const gem = (r: number, color: number) => g.fillStyle(color).fillTriangle(cx - r, 53, cx + r, 53, cx, 53 - r * 1.3).fillTriangle(cx - r, 53, cx + r, 53, cx, 53 + r * 1.3)
        gem(10, rgb(LINE))
        gem(6.5, f.revived ? EMPTY : 0x37d67a)
      }
      for (let n = 0; n < 2; n++) {
        const cx = right ? x + 12 + n * 24 : x + len - 12 - n * 24
        g.fillStyle(rgb(LINE)).fillCircle(cx, 53, 10.5)
        g.fillStyle(n < w.wins[i] ? rgb(GOLD) : EMPTY).fillCircle(cx, 53, 8)
      }
    })
    this.timer.setColor(w.timer < 600 ? '#FF8787' : '#ffffff')
    this.put(this.timer, String(Math.max(0, Math.ceil(w.timer / 60))), vw / 2, 46)

    strip.clear()
    const b = fx.banner
    this.who.setVisible(!!b)
    this.move.setVisible(!!b)
    if (b) {
      const slide = Math.max(0, b.t - 50) * 40 * (b.left ? -1 : 1)
      const alpha = Math.min(1, b.t / 12)
      strip.fillStyle(0x140818, 0.78).fillRect(0, mid - 48, vw, 78)
      strip.fillStyle(rgb(b.color)).fillRect(0, mid - 52, vw, 5).fillRect(0, mid + 29, vw, 5)
      strip.setAlpha(alpha)
      this.put(this.who.setAlpha(alpha), b.sub, vw / 2 + slide, mid - 22)
      this.put(this.move.setAlpha(alpha), b.text, vw / 2 + slide, mid + 17)
    }

    this.shout.setVisible(false)
    if (w.phase === 'intro') this.say(w.phaseT < 62 ? `Ronde ${w.round}` : 'Siap…', 72)
    else if (w.phase === 'fight' && w.phaseT < 45) this.say('Mulai!', 84)
    else if (w.phase === 'ko') {
      if (w.phaseT < 80) this.say(w.last === null ? 'Seri!' : w.timer <= 0 ? 'Waktu habis!' : 'KO!', w.timer <= 0 ? 64 : 100, '#FF6B6B')
      else if (w.last !== null) this.say(`${w.f[w.last].hero.name}${session.labels[w.last]} menang ronde ini`, 40)
    }
  }

  private say(s: string, size: number, color = '#FFD43B') {
    const t = this.shout
    // Ukuran huruf hanya dihitung ulang saat kalimat atau lebar layar berganti
    const key = `${s}|${size}|${this.vw}`
    if (t.name !== key) {
      const fit = (n: number) => t.setFontSize(n).setStroke(LINE, n * 0.24)
      t.setName(key).setColor(color).setText(s)
      fit(size)
      if (t.width > this.vw * 0.92) fit((size * this.vw * 0.92) / t.width)
    }
    this.put(t, s, this.vw / 2, this.mid + 20)
  }
}
