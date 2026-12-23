import Phaser from 'phaser'
import { drawBackdrop } from '../art/candi'
import { ARENAS, drawArena, type ArenaId } from '../art/latar'
import { GROUND, W } from '../core/logic'
import { bakeDecor } from './decor'
import { bake, bakeProps, setProp, type View } from './paint'

/** Lebihan di tepi layar supaya guncangan tidak memperlihatkan pinggir gambar */
const SPARE = 16

/** Latar (dilukis ulang hanya saat ukuran layar berubah). Dengan `arena`: SVG arena + api & suasananya; tanpa: pemandangan layar judul yang tepinya gelap. */
export class Backdrop {
  private image: Phaser.GameObjects.Image
  private flames: Phaser.GameObjects.Image[]

  constructor(private scene: Phaser.Scene, private arena: ArenaId | null = null) {
    bakeProps(scene)
    bakeDecor(scene)
    this.image = scene.add.image(0, 0, '__DEFAULT').setOrigin(0)
    const art = ARENAS.find((a) => a.id === arena)
    this.flames = (art?.flames ?? []).map(([x, y]) => {
      // Percik api naik dari tiap anglo
      scene.add.particles(x, y - 14, 'bara', { x: { min: -9, max: 9 }, lifespan: { min: 700, max: 1500 }, speedY: { min: -70, max: -30 }, speedX: { min: -14, max: 14 }, scale: { start: 0.09, end: 0.02 }, frequency: 240, blendMode: Phaser.BlendModes.ADD })
      return setProp(scene.add.image(x, y, 'flame'), 'flame')
    })
    if (art?.air === 'daun')
      scene.add.particles(0, 0, 'kelopak', { x: { min: -60, max: W + 160 }, y: -20, lifespan: 9000, speedY: { min: 34, max: 70 }, speedX: { min: -46, max: -8 }, scale: { min: 0.22, max: 0.42 }, rotate: { start: 0, end: 420 }, tint: [0x5f8a3c, 0x7da548, 0xa5b84e], frequency: 700, advance: 9000 })
    if (art?.air === 'kunang')
      scene.add.particles(0, 0, 'bara', { x: { min: 0, max: W }, y: { min: 250, max: GROUND + 40 }, lifespan: { min: 3000, max: 6000 }, speedX: { min: -12, max: 12 }, speedY: { min: -12, max: 6 }, scale: { min: 0.1, max: 0.2 }, alpha: { values: [0, 1, 0.3, 1, 0] }, tint: 0xb8ff5a, frequency: 260, advance: 5000, blendMode: Phaser.BlendModes.ADD })
  }

  resize(v: View) {
    const [x, y, w, h] = [v.left - SPARE, v.top - SPARE, v.w / v.scale + SPARE * 2, v.h / v.scale + SPARE * 2]
    bake(this.scene, 'latar', [x, y, w, h], v.scale, (c) => {
      if (this.arena) return drawArena(c, this.arena)
      drawBackdrop(c)
      const g = c.createRadialGradient(480, 270, Math.min(w, h) * 0.35, 480, 270, Math.hypot(w, h) * 0.56)
      g.addColorStop(0, 'rgba(24, 8, 28, 0)')
      g.addColorStop(1, 'rgba(24, 8, 28, 0.88)')
      c.fillStyle = g
      c.fillRect(x, y, w, h)
    })
    this.image.setTexture('latar').setPosition(x, y).setScale(1 / v.scale)
  }

  update(time: number) {
    for (const f of this.flames) {
      setProp(f, 'flame', 1.5, 1.35 * (1 + Math.sin(time * 13 + f.x) * 0.08))
      f.rotation = Math.sin(time * 9 + f.x) * 0.06
    }
  }
}
