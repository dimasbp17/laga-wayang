import type Phaser from 'phaser'
import { drawBackdrop, TORCHES } from '../art/candi'
import { GROUND } from '../core/logic'
import { bake, bakeProps, setProp, type View } from './paint'

/** Lebihan di tepi layar supaya guncangan tidak memperlihatkan pinggir gambar */
const SPARE = 16

/** Latar candi (dilukis ulang hanya saat ukuran layar berubah) + api obor. `arena` = false: pemandangan saja, tepinya digelapkan. */
export class Backdrop {
  private image: Phaser.GameObjects.Image
  private flames: Phaser.GameObjects.Image[]

  constructor(private scene: Phaser.Scene, private arena = true) {
    bakeProps(scene)
    this.image = scene.add.image(0, 0, '__DEFAULT').setOrigin(0)
    this.flames = arena ? TORCHES.map((x) => setProp(scene.add.image(x, GROUND - 108, 'flame'), 'flame')) : []
  }

  resize(v: View) {
    const [x, y, w, h] = [v.left - SPARE, v.top - SPARE, v.w / v.scale + SPARE * 2, v.h / v.scale + SPARE * 2]
    bake(this.scene, 'candi', [x, y, w, h], v.scale, (c) => {
      drawBackdrop(c, this.arena)
      if (this.arena) return
      const g = c.createRadialGradient(480, 270, Math.min(w, h) * 0.35, 480, 270, Math.hypot(w, h) * 0.56)
      g.addColorStop(0, 'rgba(24, 8, 28, 0)')
      g.addColorStop(1, 'rgba(24, 8, 28, 0.88)')
      c.fillStyle = g
      c.fillRect(x, y, w, h)
    })
    this.image.setTexture('candi').setPosition(x, y).setScale(1 / v.scale)
  }

  update(time: number) {
    for (const f of this.flames) {
      setProp(f, 'flame', 1.1, 1.1 * (1 + Math.sin(time * 13 + f.x) * 0.08))
      f.rotation = Math.sin(time * 9 + f.x) * 0.06
    }
  }
}
