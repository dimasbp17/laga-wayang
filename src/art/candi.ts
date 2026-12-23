/** Peta "Candi di Kaki Merapi". Digambar sekali ke kanvas dalam satuan dunia, lalu dipakai Phaser sebagai tekstur. */
import { GROUND, PLATFORMS, W } from '../core/logic'
import { GOLD, shape } from './hero'

type C = CanvasRenderingContext2D

export function poly(c: C, pts: [number, number][], fill: string | CanvasGradient) {
  c.beginPath()
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)))
  c.closePath()
  c.fillStyle = fill
  c.fill()
}

/** Candi bertingkat ala Prambanan, setengah lebar `s` satuan */
function temple(c: C, x: number, base: number, s: number, color: string, light: string) {
  const tiers: [number, number][] = [[1, 0.12], [0.86, 0.12], [0.6, 0.62], [0.7, 0.1], [0.52, 0.34], [0.6, 0.08], [0.4, 0.32], [0.46, 0.07], [0.28, 0.3], [0.33, 0.06], [0.16, 0.26]]
  let y = base
  for (const [w, h] of tiers) {
    c.fillStyle = color
    c.fillRect(x - w * s, y - h * s, w * s * 2, h * s + 1)
    // Sisi yang terkena cahaya matahari
    c.fillStyle = light
    c.fillRect(x - w * s, y - h * s, w * s * 0.24, h * s + 1)
    // Ratna kecil di ujung tiap tingkat atap
    if (h < 0.11) for (const side of [-1, 1]) poly(c, [[x + side * w * s - 0.06 * s, y - h * s], [x + side * w * s, y - (h + 0.17) * s], [x + side * w * s + 0.06 * s, y - h * s]], color)
    y -= h * s
  }
  poly(c, [[x - 0.12 * s, y + 1], [x, y - 0.42 * s], [x + 0.12 * s, y + 1]], color)
  // Pintu
  c.fillStyle = '#2B1630'
  c.beginPath()
  c.moveTo(x - 0.15 * s, base - 0.24 * s)
  c.lineTo(x - 0.15 * s, base - 0.56 * s)
  c.quadraticCurveTo(x, base - 0.78 * s, x + 0.15 * s, base - 0.56 * s)
  c.lineTo(x + 0.15 * s, base - 0.24 * s)
  c.closePath()
  c.fill()
}

function palm(c: C, x: number, base: number, h: number, lean: number, color: string) {
  c.strokeStyle = color
  c.lineCap = 'round'
  c.lineWidth = h * 0.045
  c.beginPath()
  c.moveTo(x, base)
  c.quadraticCurveTo(x + lean * 0.2, base - h * 0.6, x + lean, base - h)
  c.stroke()
  c.fillStyle = color
  for (const a of [-168, -140, -100, -62, -30, 0, 22, 160]) {
    const r = (a * Math.PI) / 180
    const [dx, dy] = [Math.cos(r) * h * 0.4, Math.sin(r) * h * 0.24 + h * 0.08]
    c.beginPath()
    c.moveTo(x + lean, base - h)
    c.quadraticCurveTo(x + lean + dx * 0.6, base - h + dy - h * 0.13, x + lean + dx, base - h + dy)
    c.quadraticCurveTo(x + lean + dx * 0.5, base - h + dy * 0.4, x + lean, base - h)
    c.fill()
  }
}

/** Letak tiang obor; apinya digambar terpisah supaya bisa bergerak */
export const TORCHES = [90, 870]

/** `props` = batu melayang & tiang obor (hanya untuk arena) */
export function drawBackdrop(c: C, props = true) {
  const [L, R] = [-700, W + 700]
  const sky = c.createLinearGradient(0, -120, 0, GROUND)
  sky.addColorStop(0, '#3A2A6B')
  sky.addColorStop(0.45, '#B4497A')
  sky.addColorStop(0.75, '#F58B54')
  sky.addColorStop(1, '#FFD58A')
  c.fillStyle = sky
  c.fillRect(L, -900, R - L, 1500)
  // Bintang di langit atas
  c.fillStyle = '#FFF3D6'
  for (let i = 0; i < 46; i++) {
    c.globalAlpha = 0.25 + ((i * 7) % 5) * 0.12
    c.beginPath()
    c.arc(L + ((i * 397) % (R - L)), -160 + ((i * 131) % 250), 1 + (i % 3) * 0.5, 0, Math.PI * 2)
    c.fill()
  }
  c.globalAlpha = 1
  // Matahari
  const glow = c.createRadialGradient(480, 285, 30, 480, 285, 250)
  glow.addColorStop(0, 'rgba(255, 240, 180, 0.9)')
  glow.addColorStop(1, 'rgba(255, 190, 110, 0)')
  c.fillStyle = glow
  c.fillRect(220, 30, 520, 520)
  c.fillStyle = '#FFF0B8'
  c.beginPath()
  c.arc(480, 285, 74, 0, Math.PI * 2)
  c.fill()
  // Merapi dengan asap
  c.fillStyle = '#C9698A'
  for (const [x, y, r] of [[742, 92, 20], [764, 70, 26], [798, 52, 30], [838, 44, 24]]) {
    c.globalAlpha = 0.55
    c.beginPath()
    c.arc(x, y, r, 0, Math.PI * 2)
    c.fill()
  }
  c.globalAlpha = 1
  c.beginPath()
  c.moveTo(330, 430)
  c.quadraticCurveTo(620, 330, 712, 112)
  c.lineTo(728, 120)
  c.lineTo(744, 108)
  c.lineTo(758, 116)
  c.quadraticCurveTo(870, 330, 1240, 430)
  c.closePath()
  c.fillStyle = '#7A3C74'
  c.fill()
  c.beginPath()
  c.moveTo(-460, 430)
  c.quadraticCurveTo(-120, 330, 20, 214)
  c.quadraticCurveTo(170, 330, 460, 430)
  c.closePath()
  c.fillStyle = '#8D4A7C'
  c.fill()
  // Bukit
  c.beginPath()
  c.moveTo(L, 392)
  c.bezierCurveTo(-200, 330, 120, 420, 420, 384)
  c.bezierCurveTo(700, 350, 980, 420, R, 366)
  c.lineTo(R, 600)
  c.lineTo(L, 600)
  c.closePath()
  c.fillStyle = '#5C2F62'
  c.fill()
  // Kompleks candi
  temple(c, -190, 432, 62, '#4A2652', '#7A4568')
  temple(c, 60, 432, 70, '#4A2652', '#7A4568')
  temple(c, 900, 432, 70, '#4A2652', '#7A4568')
  temple(c, 1150, 432, 62, '#4A2652', '#7A4568')
  temple(c, 300, 436, 92, '#3F2049', '#75405F')
  temple(c, 660, 436, 92, '#3F2049', '#75405F')
  temple(c, 480, 440, 128, '#351A40', '#6E3A58')
  for (const [x, h, lean] of [[-330, 230, 30], [-60, 180, -22], [172, 150, 16], [792, 156, -18], [1026, 186, 24], [1290, 236, -34]]) palm(c, x, 446, h, lean, '#2B1435')
  // Pagar batu rendah
  c.fillStyle = '#2F1838'
  c.fillRect(L, 424, R - L, 40)
  for (let x = L; x < R; x += 56) {
    c.fillRect(x, 412, 34, 14)
    poly(c, [[x + 6, 412], [x + 17, 398], [x + 28, 412]], '#2F1838')
  }

  // Pelataran
  const floor = c.createLinearGradient(0, GROUND, 0, GROUND + 90)
  floor.addColorStop(0, '#B98A66')
  floor.addColorStop(0.25, '#8C6250')
  floor.addColorStop(1, '#4A2F3A')
  c.fillStyle = floor
  c.fillRect(L, GROUND - 6, R - L, 3000)
  c.fillStyle = '#E3B98A'
  c.fillRect(L, GROUND - 6, R - L, 6)
  c.strokeStyle = 'rgba(50, 25, 40, 0.45)'
  c.lineWidth = 2.5
  c.beginPath()
  c.moveTo(L, GROUND + 26)
  c.lineTo(R, GROUND + 26)
  c.moveTo(L, GROUND + 74)
  c.lineTo(R, GROUND + 74)
  for (let x = L, i = 0; x < R; x += 80, i++) {
    c.moveTo(x, GROUND)
    c.lineTo(x - 6, GROUND + 26)
    c.moveTo(x + 40, GROUND + 26)
    c.lineTo(x + 40, GROUND + 74)
  }
  c.stroke()
  // Ukiran belah ketupat ala batik kawung
  for (let x = L + 20; x < R; x += 80) {
    c.fillStyle = 'rgba(242, 182, 50, 0.28)'
    for (const [dx, dy] of [[-10, 0], [10, 0], [0, -10], [0, 10]]) {
      c.beginPath()
      c.ellipse(x + dx, GROUND + 50 + dy, dx ? 9 : 5, dx ? 5 : 9, 0, 0, Math.PI * 2)
      c.fill()
    }
  }

  if (!props) return
  // Batu melayang
  c.lineJoin = 'round'
  for (const p of PLATFORMS) {
    c.save()
    c.translate(p.x, p.y)
    shape(c, `M4 8L22 34L48 40L70 58L104 60L124 42L160 36L${p.w - 6} 8Z`, '#5E4156', 5)
    shape(c, 'M22 34L48 40L70 58L104 60L124 42L160 36L150 22H34Z', '#4A3148', 0)
    shape(c, `M-4 0H${p.w + 4}V14H-4Z`, '#C69A74', 5)
    c.fillStyle = '#E9C499'
    c.fillRect(-2, 0, p.w + 4, 4)
    c.fillStyle = GOLD
    for (let x = 16; x < p.w - 6; x += 24) poly(c, [[x, 5.5], [x + 5, 9], [x, 12.5], [x - 5, 9]], GOLD)
    // Rumput menjuntai
    for (const x of [6, 52, 128, 170]) shape(c, `M${x} 13C${x} 24 ${x + 6} 26 ${x + 5} 13Z`, '#6FA04A', 2)
    c.restore()
  }
  // Tiang obor
  for (const x of TORCHES) {
    c.save()
    c.translate(x, GROUND - 6)
    shape(c, 'M-4 0L-3 -92H3L4 0Z', '#6B4226', 4)
    shape(c, 'M-11 -104H11L6 -88H-6Z', GOLD, 4)
    c.restore()
  }
}

