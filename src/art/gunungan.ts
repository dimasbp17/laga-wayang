/** Gunungan (kayon): pembuka pertunjukan wayang. Titik (0,0) = tengah alas, tinggi 300, setengah lebar ±100. */
import { GOLD, LINE, shape } from './hero'

type C = CanvasRenderingContext2D
type Curve = [number, number, number, number, number, number]

/** Sisi kanan dari puncak ke alas; sisi kiri dicerminkan */
const SIDE: Curve[] = [
  [8, -268, 26, -240, 52, -206],
  [84, -164, 106, -126, 98, -90],
  [92, -62, 64, -50, 50, -36],
  [42, -26, 44, -12, 48, 0],
]
function outline(k: number, lift: number): string {
  const p = (x: number, y: number) => `${(x * k).toFixed(1)} ${(y * k - lift).toFixed(1)}`
  const right = SIDE.map(([a, b, c, d, x, y]) => `C${p(a, b)} ${p(c, d)} ${p(x, y)}`).join('')
  const left = SIDE.map(([a, b, c, d], i) => {
    const [x, y] = i ? SIDE[i - 1].slice(4) : [0, -300]
    return `C${p(-c, d)} ${p(-a, b)} ${p(-x, y)}`
  }).reverse().join('')
  return `M${p(0, -300)}${right}L${p(-48, 0)}${left}Z`
}
export const KAYON = outline(1, 0)
const INNER = outline(0.86, 14)

export function drawGunungan(c: C) {
  c.lineCap = 'round'
  c.lineJoin = 'round'
  shape(c, KAYON, GOLD, 9)
  shape(c, INNER, '#7D1322', 3)
  const both = (draw: () => void) => {
    for (const s of [1, -1]) {
      c.save()
      c.scale(s, 1)
      draw()
      c.restore()
    }
  }
  const line = (d: string, color: string, w: number) => {
    c.strokeStyle = color
    c.lineWidth = w
    c.stroke(new Path2D(d))
  }
  // Pohon hayat: batang & dahan bersulur
  const boughs = [
    'M0 -112C22 -116 34 -100 52 -98C74 -96 78 -120 62 -124C50 -126 48 -110 58 -110',
    'M0 -146C20 -152 34 -140 48 -140C68 -142 68 -164 54 -166C42 -166 42 -152 51 -152',
    'M0 -180C14 -186 24 -178 34 -178C50 -180 48 -200 37 -200C27 -199 28 -188 35 -189',
    'M0 -210C8 -216 14 -210 20 -212C30 -214 28 -228 20 -227',
  ]
  both(() => boughs.forEach((d) => line(d, LINE, 9)))
  shape(c, 'M-8 -70C-5 -120 -4 -190 0 -258C4 -190 5 -120 8 -70Z', GOLD, 4)
  both(() => {
    boughs.forEach((d) => line(d, GOLD, 4.4))
    for (const [x, y, r] of [[30, -122, 0.5], [30, -158, 0.4], [20, -194, 0.3], [84, -104, 1.2], [72, -146, 0.9], [52, -184, 0.7], [32, -218, 0.5]]) {
      c.save()
      c.translate(x, y)
      c.rotate(r)
      shape(c, 'M0 -9C7 -4 7 4 0 9C-7 4 -7 -4 0 -9Z', '#3F8F5A', 2.4)
      c.restore()
    }
    // Naga penjaga di kaki gunungan
    line('M30 -22C44 -40 70 -52 80 -72C88 -90 70 -96 66 -84', LINE, 9)
    line('M30 -22C44 -40 70 -52 80 -72C88 -90 70 -96 66 -84', '#FFE99A', 4)
  })
  // Gapura
  shape(c, 'M-34 -14V-54H34V-14Z', '#C5282F', 3.4)
  shape(c, 'M-42 -52L-26 -64H26L42 -52ZM-26 -64L-14 -78H14L26 -64Z', GOLD, 3.4)
  shape(c, 'M-12 -14V-38Q0 -52 12 -38V-14Z', LINE, 0)
  line('M0 -14V-42', GOLD, 2)
  both(() => line('M22 -18V-48', GOLD, 3))
  shape(c, 'M-40 -14H40V-6H-40Z', GOLD, 3)
  // Mustika di puncak
  c.fillStyle = '#FFE99A'
  c.beginPath()
  c.arc(0, -256, 5, 0, Math.PI * 2)
  c.fill()
}
