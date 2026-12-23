/** Jembatan antara gambar kanvas 2D (folder `art/`) dan Phaser. */
import Phaser from 'phaser'
import { PROPS, type Box } from '../art/props'
import { GROUND, H, W } from '../core/logic'

const colors = new Map<string, number>()
/** '#RRGGBB' menjadi angka warna Phaser */
export function rgb(hex: string): number {
  let v = colors.get(hex)
  if (v === undefined) colors.set(hex, (v = parseInt(hex.slice(1), 16)))
  return v
}

/** Lukis sekali ke tekstur. `res` = piksel per satuan dunia. Tekstur lama dengan kunci sama diganti. */
export function bake(scene: Phaser.Scene, key: string, [x, y, w, h]: Box, res: number, draw: (c: CanvasRenderingContext2D) => void) {
  if (scene.textures.exists(key)) scene.textures.remove(key)
  const t = scene.textures.createCanvas(key, Math.ceil(w * res), Math.ceil(h * res))!
  const c = t.getContext()
  c.setTransform(res, 0, 0, res, -x * res, -y * res)
  c.lineCap = 'round'
  c.lineJoin = 'round'
  draw(c)
  t.refresh()
}

export type PropKey = keyof typeof PROPS
const PROP_RES = 2
export function bakeProps(scene: Phaser.Scene) {
  for (const [key, p] of Object.entries(PROPS)) if (!scene.textures.exists(key)) bake(scene, key, p.box, PROP_RES, p.draw)
}
/** Pasang gambar kecil dengan titik tumpu yang benar; `sx`/`sy` = skala dalam satuan dunia. */
export function setProp(img: Phaser.GameObjects.Image, key: PropKey, sx = 1, sy = 1) {
  const [x, y, w, h] = PROPS[key].box
  return img.setTexture(key).setOrigin(-x / w, -y / h).setScale(sx / PROP_RES, sy / PROP_RES)
}

export interface View {
  /** Ukuran layar dalam piksel */
  w: number
  h: number
  scale: number
  /** Letak pojok kiri atas layar di dunia */
  left: number
  top: number
}
/** Arena selalu tampak utuh; layar yang lebih lebar/tinggi melihat lebih banyak pemandangan. */
export function fitView({ width: w, height: h }: { width: number; height: number }): View {
  const scale = Math.min(w / W, h / H)
  return { w, h, scale, left: -(w - W * scale) / 2 / scale, top: (-(h - H * scale) * 0.3) / scale }
}

/** Untuk layar judul & pilih pahlawan. Layar tegak: arena diperbesar dan para pahlawan merapat ke tengah. */
export function titleView(size: { width: number; height: number }): View {
  const { width: w, height: h } = size
  if (w >= h) return fitView(size)
  const scale = w / 620
  return { w, h, scale, left: W / 2 - 310, top: GROUND - (h * 0.6) / scale }
}

/** Pasang penyesuai ukuran layar: dipanggil sekarang, dan setiap kali ukuran berubah selama scene hidup. */
export function onResize(scene: Phaser.Scene, fit: () => void) {
  scene.scale.on(Phaser.Scale.Events.RESIZE, fit)
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => scene.scale.off(Phaser.Scale.Events.RESIZE, fit))
  fit()
}
