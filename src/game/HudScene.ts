import Phaser from 'phaser'
import { GOLD, LINE } from '../art/hero'
import { canUlti, FULL } from '../core/logic'
import { FALL, type ArenaScene } from './ArenaScene'
import { AURA } from './fx'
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
  /** Tinggi pita pemenang ronde, di dekat kakinya */
  private low = 0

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
      this.low = ((478 - view.top) * view.scale) / hs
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
    const { g, vw, strip } = this
    const { world: w, fx, session, koT } = this.arena
    g.clear()
    const len = Math.min(360, vw / 2 - 62)
    w.f.forEach((f, i) => {
      const right = i === 1
      const x = right ? vw - 18 - len : 18
      const k = f.hp / f.hero.hp
      this.bar(x, 18, len, 21, k, k > 0.5 ? 0x51cf66 : k > 0.25 ? 0xffc93c : 0xff5c5c, right, fx.ghost[i])
      const full = f.energy >= FULL
      this.bar(x + (right ? len * 0.35 : 0), 48, len * 0.65, 9, f.energy / FULL, !canUlti(f) ? 0x868e96 : full ? (w.t % 20 < 10 ? 0xfff3b0 : rgb(GOLD)) : 0x4dabf7, right)
      if (f.poise < FULL) this.bar(x + (right ? len * 0.7 : 0), 64, len * 0.3, 4, f.poise / FULL, 0xced4da, right)
      this.put(this.names[i], `${f.hero.name}${session.labels[i]}`, right ? vw - 18 : 18, 88, right ? 1 : 0)
      // Sisa waktu efek berjangka, di bawah nama
      if (f.buff) this.bar(x + (right ? len * 0.6 : 0), 100, len * 0.4, 6, f.buff.t / f.buff.def.dur, rgb(AURA[f.buff.def.id]), right)
      for (let n = 0; n < 2; n++) {
        const cx = right ? x + 12 + n * 24 : x + len - 12 - n * 24
        g.fillStyle(rgb(LINE)).fillCircle(cx, 53, 10.5)
        g.fillStyle(n < w.wins[i] ? rgb(GOLD) : EMPTY).fillCircle(cx, 53, 8)
        // Butir kemenangan yang baru didapat berdenyut
        const age = koT - FALL
        if (age > 0 && w.last === i && n === w.wins[i] - 1) g.lineStyle(3, 0xffe99a, Math.max(0, 1 - (age % 0.7) / 0.7)).strokeCircle(cx, 53, 10 + (age % 0.7) * 34)
      }
    })
    this.timer.setColor(w.timer < 600 ? '#FF8787' : '#ffffff')
    this.put(this.timer, String(Math.max(0, Math.ceil(w.timer / 60))), vw / 2, 46)

    strip.clear()
    const won = koT > FALL && w.last !== null ? w.f[w.last] : null
    const mid = won ? this.low : this.mid
    const b = won
      ? { text: `${won.hero.name}${session.labels[w.last!]}`, sub: won.hp >= won.hero.hp ? 'Menang sempurna!' : 'Menang ronde ini', color: won.hero.color, left: w.last === 0, t: 50 + Math.max(0, 10 - (koT - FALL) * 40) }
      : fx.banner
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
      if (won) return
      const ko = w.timer > 0 && w.last !== null
      this.say(w.last === null ? 'Seri!' : ko ? 'KO!' : 'Waktu habis!', ko ? 150 : 64, '#FF6B6B')
      // Menghantam layar dari depan, lalu bergetar sebentar
      const hit = Math.min(1, koT / 0.16)
      const jolt = Math.max(0, 1 - koT / 0.6) * Math.sin(koT * 70) * 0.035
      this.shout.setScale(1 + (1 - hit) ** 2 * 2.6).setAlpha(hit * Math.min(1, (FALL - koT) / 0.15)).setRotation(ko ? -0.07 + jolt : 0)
    }
  }

  private say(s: string, size: number, color = '#FFD43B') {
    const t = this.shout.setScale(1).setAlpha(1).setRotation(0)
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
