/** Hiasan bersama layar judul & pilih pahlawan: gunungan, kelir, cahaya lembut, bara api, batik kawung. */
import Phaser from 'phaser'
import { drawGunungan } from '../art/gunungan'
import { GROUND, W } from '../core/logic'
import { bake } from './paint'

export const KAYON_RES = 2.5
/** Letak alas gunungan pada teksturnya */
export const KAYON_ORIGIN = 314 / 326

export function bakeDecor(scene: Phaser.Scene) {
  if (scene.textures.exists('gunungan')) return
  bake(scene, 'gunungan', [-116, -314, 232, 326], KAYON_RES, drawGunungan)
  for (const [key, rgb] of [['bara', '255, 190, 90'], ['kabut', '255, 206, 170'], ['sorot', '255, 255, 255']])
    bake(scene, key, [-32, -32, 64, 64], key === 'bara' ? 1 : 2, (c) => {
      const g = c.createRadialGradient(0, 0, 0, 0, 0, 32)
      g.addColorStop(0, `rgba(${rgb}, 1)`)
      g.addColorStop(1, `rgba(${rgb}, 0)`)
      c.fillStyle = g
      c.fillRect(-32, -32, 64, 64)
    })
  bake(scene, 'kelir', [0, 0, 256, 256], 1, (c) => {
    // Kain kelir yang disinari lampu blencong
    const g = c.createRadialGradient(128, 118, 4, 128, 128, 176)
    for (const [k, col] of [[0, '#FFF3C4'], [0.22, '#FFD98A'], [0.5, '#D9772B'], [0.78, '#5A2012'], [1, '#1A0A0C']] as const) g.addColorStop(k, col)
    c.fillStyle = g
    c.fillRect(0, 0, 256, 256)
  })
  // Kelopak bunga untuk ditabur pada pemenang; warnanya dari `tint`
  bake(scene, 'kelopak', [-10, -10, 20, 20], 2, (c) => {
    c.fillStyle = '#fff'
    c.beginPath()
    c.moveTo(0, -9)
    c.bezierCurveTo(8, -5, 7, 6, 0, 9)
    c.bezierCurveTo(-7, 6, -8, -5, 0, -9)
    c.fill()
  })
  // Batik kawung: empat kelopak yang bertemu di tengah, bisa disambung ke segala arah
  bake(scene, 'kawung', [0, 0, 64, 64], 1, (c) => {
    c.strokeStyle = c.fillStyle = '#fff'
    c.lineWidth = 2
    for (const [cx, cy] of [[32, 32], [0, 0], [64, 0], [0, 64], [64, 64]])
      for (let i = 0; i < 4; i++) {
        c.save()
        c.translate(cx, cy)
        c.rotate(Math.PI / 4 + (i * Math.PI) / 2)
        c.beginPath()
        c.ellipse(12, 0, 9.5, 6, 0, 0, Math.PI * 2)
        c.stroke()
        c.beginPath()
        c.arc(12, 0, 1.6, 0, Math.PI * 2)
        c.fill()
        c.restore()
      }
  })
}

export function embers(scene: Phaser.Scene) {
  return scene.add.particles(0, 0, 'bara', {
    x: { min: -160, max: W + 160 }, y: { min: GROUND - 40, max: GROUND + 110 },
    lifespan: { min: 3500, max: 7000 }, speedY: { min: -85, max: -30 }, speedX: { min: -18, max: 26 },
    scale: { start: 0.2, end: 0.03 }, alpha: { start: 1, end: 0 }, frequency: 130, advance: 5000, blendMode: Phaser.BlendModes.ADD,
  })
}
