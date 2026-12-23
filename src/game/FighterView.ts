import type Phaser from 'phaser'
import { drawHero, drawRim, poseOf, type Pose } from '../art/hero'
import type { Fighter } from '../core/logic'

/** Bidang gambar di sekitar kaki; cukup untuk gada Bima yang terangkat penuh. */
export const HALF = 170
export const UP = 235
export const DOWN = 65

/** Satu petarung: digambar ulang ke teksturnya sendiri, lalu ditampilkan sebagai Image Phaser. */
export class FighterView {
  readonly image: Phaser.GameObjects.Image
  private tex: Phaser.Textures.CanvasTexture
  private res = 0

  /** `rim` = beri garis tepi terang (di arena, supaya tidak menyaru dengan latar) */
  constructor(scene: Phaser.Scene, private key: string, private rim = false) {
    if (scene.textures.exists(key)) scene.textures.remove(key)
    this.tex = scene.textures.createCanvas(key, 2, 2)!
    this.image = scene.add.image(0, 0, key).setOrigin(0.5, UP / (UP + DOWN))
  }

  /** `res` = piksel per satuan dunia, supaya garisnya tajam di semua layar */
  resize(res: number) {
    if (res === this.res) return
    this.res = res
    this.tex.setSize(Math.ceil(HALF * 2 * res), Math.ceil((UP + DOWN) * res))
    this.image.setTexture(this.key).setDisplaySize(HALF * 2, UP + DOWN)
  }

  /** Lukis pahlawan ke teksturnya, tanpa memindahkan gambarnya */
  paint(f: Fighter, time: number, pose: Pose = poseOf(f, time)) {
    const c = this.tex.getContext()
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.clearRect(0, 0, this.tex.width, this.tex.height)
    c.setTransform(this.res, 0, 0, this.res, HALF * this.res, UP * this.res)
    if (this.rim) drawRim(c, f.hero.id, pose, time, f)
    drawHero(c, f.hero.id, pose, time, f)
    if (f.guard) {
      c.strokeStyle = 'rgba(190, 230, 255, 0.85)'
      c.lineWidth = 6
      c.lineCap = 'butt'
      c.beginPath()
      c.ellipse(16, -f.hero.h / 2, 26, f.hero.h * 0.58, 0, -1.2, 1.2)
      c.stroke()
    }
    this.tex.refresh()
  }

  /** `size` = pembesaran badan (Triwikrama) */
  draw(f: Fighter, time: number, size = 1, pose?: Pose) {
    this.paint(f, time, pose)
    this.image.setDisplaySize(HALF * 2 * size, (UP + DOWN) * size)
    this.image.setPosition(f.x, f.y).setFlipX(f.face < 0)
  }
}
