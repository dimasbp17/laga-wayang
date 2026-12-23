/** Alat gambar SVG untuk latar arena. Semua ukuran memakai piksel gambar rujukan (2576 x 1449), y ke bawah. */
import { LATAR } from '../../src/art/latar/ukuran.ts'
import { PLATFORMS } from '../../src/core/logic.ts'

export type Pt = [number, number]
/** Satuan dunia per piksel rujukan */
export const SKALA = 960 / 2576
/** Batas gambar: lebih luas dari arena supaya layar lebar & tegak tetap terisi */
export const KIRI = -1300
export const KANAN = 3880
export const ATAS = -1350
export const BAWAH = 4600
export const GARIS = '#211a1f'

// Acak yang selalu sama, supaya hasilnya tidak berubah setiap kali dibuat ulang
let benih = 1
export const mulai = (n: number) => void (benih = n)
export function acak(a = 0, b = 1): number {
  benih = (benih * 16807) % 2147483647
  return a + (benih / 2147483647) * (b - a)
}
const i = (v: number) => String(Math.round(v))
export const deret = <T>(n: number, buat: (n: number) => T): T[] => Array.from({ length: n }, (_, k) => buat(k))

/** Bidang dari data path; `garis` = tebal garis tepi */
export const jalur = (d: string, isi: string, garis = 0, warna = GARIS, lain = '') =>
  `<path d="${d}" fill="${isi}"${garis ? ` stroke="${warna}" stroke-width="${garis}"` : ''}${lain && ` ${lain}`}/>`
export const coret = (d: string, warna: string, tebal: number, alfa = 1) =>
  `<path d="${d}" fill="none" stroke="${warna}" stroke-width="${tebal}"${alfa < 1 ? ` opacity="${alfa}"` : ''}/>`
export const titik = (pts: Pt[]) => `M${pts.map(([x, y]) => `${i(x)} ${i(y)}`).join('L')}`
export const poli = (pts: Pt[], isi: string, garis = 0, lain = '') => jalur(`${titik(pts)}Z`, isi, garis, GARIS, lain)
export const kotak = (x: number, y: number, w: number, h: number, isi: string, garis = 0, lain = '') =>
  jalur(`M${i(x)} ${i(y)}h${i(w)}v${i(h)}h${i(-w)}Z`, isi, garis, GARIS, lain)
export const lonjong = (x: number, y: number, rx: number, ry: number, isi: string, garis = 0, lain = '') =>
  `<ellipse cx="${i(x)}" cy="${i(y)}" rx="${i(rx)}" ry="${i(ry)}" fill="${isi}"${garis ? ` stroke="${GARIS}" stroke-width="${garis}"` : ''}${lain && ` ${lain}`}/>`
export const di = (x: number, y: number, s: number, isi: string, balik = false) => `<g transform="translate(${i(x)} ${i(y)}) scale(${(balik ? -s : s).toFixed(3)} ${s.toFixed(3)})">${isi}</g>`
export const redup = (alfa: number, isi: string) => `<g opacity="${alfa}">${isi}</g>`

/** Lengkung halus melewati semua titik */
export function lengkung(pts: Pt[], tutup = false): string {
  const n = pts.length
  const at = (k: number) => (tutup ? pts[(k + n) % n] : pts[Math.max(0, Math.min(n - 1, k))])
  let d = `M${i(pts[0][0])} ${i(pts[0][1])}`
  for (let k = 0; k < (tutup ? n : n - 1); k++) {
    const [a, b, c, e] = [at(k - 1), at(k), at(k + 1), at(k + 2)]
    d += `C${i(b[0] + (c[0] - a[0]) / 6)} ${i(b[1] + (c[1] - a[1]) / 6)} ${i(c[0] - (e[0] - b[0]) / 6)} ${i(c[1] - (e[1] - b[1]) / 6)} ${i(c[0])} ${i(c[1])}`
  }
  return tutup ? `${d}Z` : d
}

export const gradasi = (id: string, stop: [number, string, number?][], arah = 'x1="0" y1="0" x2="0" y2="1"') =>
  `<linearGradient id="${id}" ${arah}>${stop.map(([k, c, a]) => `<stop offset="${k}" stop-color="${c}"${a === undefined ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`
/** Gradasi tegak dengan batas y yang pasti */
export const langit = (id: string, y0: number, y1: number, stop: [number, string, number?][]) => gradasi(id, stop, `gradientUnits="userSpaceOnUse" x1="0" y1="${y0}" x2="0" y2="${y1}"`)
export const sorot = (id: string, warna: string, alfa = 1) =>
  `<radialGradient id="${id}"><stop offset="0" stop-color="${warna}" stop-opacity="${alfa}"/><stop offset="0.35" stop-color="${warna}" stop-opacity="${alfa * 0.45}"/><stop offset="1" stop-color="${warna}" stop-opacity="0"/></radialGradient>`
export const pendar = (x: number, y: number, r: number, id: string, ry = r) => lonjong(x, y, r, ry, `url(#${id})`)
export const penuh = (y: number, h: number, isi: string) => kotak(KIRI, y, KANAN - KIRI, h, isi)
/** Kabut jarak: memudarkan latar di setinggi badan pahlawan supaya mereka menonjol. Digambar setelah semua latar & lantai, sebelum sisi atas pijakan. */
export const jarak = (warna: string, alfa: number) => `<defs>${langit('jarak', 420, 1420, [[0, warna, 0], [0.34, warna, alfa], [0.74, warna, alfa], [0.86, warna, alfa * 0.6], [1, warna, alfa * 0.5]])}</defs>` + penuh(420, 1000, 'url(#jarak)')

// --- Alam -------------------------------------------------------------------
/** Tepi bergerigi lembut seperti rumpun daun atau awan */
export function gumpal(cx: number, cy: number, rx: number, ry: number, gigi: number, liar = 0.1): string {
  const n = Math.max(7, Math.round((Math.PI * (rx + ry)) / gigi))
  const pts = deret(n, (k): Pt => {
    const a = (k / n) * Math.PI * 2
    const r = 1 + acak(-liar, liar)
    return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]
  })
  return `M${i(pts[0][0])} ${i(pts[0][1])}${pts.map(([x, y], k) => {
    const [u, v] = pts[(k + 1) % n]
    const [mx, my] = [(x + u) / 2, (y + v) / 2]
    const [ox, oy] = [(mx - cx) / rx, (my - cy) / ry]
    const q = Math.hypot(ox, oy) || 1
    return `Q${i(mx + (ox / q) * gigi * 0.62)} ${i(my + (oy / q) * gigi * 0.62)} ${i(u)} ${i(v)}`
  }).join('')}Z`
}
/** Helai daun kecil bertebaran, satu path */
export function helai(n: number, cx: number, cy: number, rx: number, ry: number, s: number): string {
  return deret(n, () => {
    const [a, r] = [acak(0, 6.28), Math.sqrt(acak())]
    const [x, y, t] = [cx + Math.cos(a) * r * rx, cy + Math.sin(a) * r * ry, acak(-0.7, 0.9)]
    const [dx, dy] = [Math.cos(t) * s, Math.sin(t) * s]
    return `M${i(x)} ${i(y)}q${i(dx * 0.5 - dy * 0.45)} ${i(dy * 0.5 + dx * 0.45)} ${i(dx)} ${i(dy)}q${i(-dx * 0.5 + dy * 0.45)} ${i(-dy * 0.5 - dx * 0.45)} ${i(-dx)} ${i(-dy)}`
  }).join('')
}
/** Rumpun daun: [gelap, sedang, terang, kilau] */
export function rimbun(cx: number, cy: number, rx: number, ry: number, [a, b, c, e]: string[], gigi = 34, garis = 5): string {
  const n = Math.round(rx / 34) + 2
  return (
    jalur(gumpal(cx, cy, rx, ry, gigi), a, garis) +
    jalur(deret(n, () => gumpal(cx + acak(-0.58, 0.5) * rx, cy + acak(-0.62, 0.25) * ry, rx * acak(0.24, 0.4), ry * acak(0.24, 0.4), gigi * 0.8)).join(''), b) +
    jalur(deret(n, () => gumpal(cx + acak(-0.6, 0.42) * rx, cy + acak(-0.72, -0.12) * ry, rx * acak(0.12, 0.24), ry * acak(0.12, 0.22), gigi * 0.62)).join(''), c) +
    jalur(helai(n * 5, cx - rx * 0.08, cy - ry * 0.22, rx * 0.78, ry * 0.66, gigi * 0.75), e, 0, GARIS, 'opacity="0.75"') +
    jalur(helai(n * 4, cx, cy + ry * 0.25, rx * 0.8, ry * 0.6, gigi * 0.75), a, 0, GARIS, 'opacity="0.6"')
  )
}
/** Barisan pohon jauh dari ujung ke ujung */
export const hutan = (y: number, tinggi: number, warna: string, sampai: number, garis = 0, x0 = KIRI, x1 = KANAN) => {
  const n = Math.round((x1 - x0) / (tinggi * 1.15))
  return jalur(`${deret(n + 1, (k) => gumpal(x0 + (k * (x1 - x0)) / n, y + acak(-0.35, 0.35) * tinggi, tinggi * acak(0.75, 1.1), tinggi * acak(0.6, 0.95), tinggi * 0.32)).join('')}M${x0} ${i(y)}H${x1}V${i(sampai)}H${x0}Z`, warna, garis)
}

/** Dahan meruncing mengikuti titik-titik; [bentuk, sisi gelap] */
function dahan(pts: Pt[], w0: number, w1: number): [string, string, string] {
  const s: Pt[] = []
  for (let k = 0; k < pts.length - 1; k++) {
    const [a, b, c, e] = [pts[Math.max(0, k - 1)], pts[k], pts[k + 1], pts[Math.min(pts.length - 1, k + 2)]]
    for (let t = 0; t < 1; t += 0.2) {
      const f = (m: 0 | 1) => 0.5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - e[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + e[m]) * t ** 3)
      s.push([f(0), f(1)])
    }
  }
  s.push(pts[pts.length - 1])
  const sisi = (m: number) => s.map(([x, y], k): Pt => {
    const [p, q] = [s[Math.max(0, k - 1)], s[Math.min(s.length - 1, k + 1)]]
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    const w = ((w0 + ((w1 - w0) * k) / (s.length - 1)) / 2) * m
    return [x - ((q[1] - p[1]) / l) * w, y + ((q[0] - p[0]) / l) * w]
  })
  const [l, r] = [sisi(1), sisi(-1)]
  return [`${titik([...l, ...r.reverse()])}Z`, `${titik([...sisi(-1), ...sisi(-0.25).reverse()])}Z`, titik(sisi(0.3)) + titik(sisi(-0.35))]
}
/** Pohon tanpa daun: garis tepi semua dahan dulu, lalu isinya, jadi sambungannya menyatu. */
export function kayu(list: [Pt[], number, number][], isi: string, gelap: string, garis = 9): string {
  const d = list.map((l) => dahan(...l))
  return jalur(d.map((x) => x[0]).join(''), isi, garis, GARIS, 'stroke-linejoin="round"') + jalur(d.map((x) => x[0]).join(''), isi) + jalur(d.map((x) => x[1]).join(''), gelap, 0, GARIS, 'opacity="0.55"') + coret(d.map((x) => x[2]).join(''), GARIS, 3, 0.4)
}
export function rumput(x: number, y: number, s: number, warna: string, n = 9): string {
  return jalur(deret(n, (k) => {
    const [bx, t] = [x + (k / n - 0.5) * s * 1.5, (k / (n - 1) - 0.5) * s + acak(-0.2, 0.2) * s]
    return `M${i(bx - s * 0.05)} ${i(y)}Q${i(bx + t * 0.3)} ${i(y - s * 0.5)} ${i(bx + t)} ${i(y - s * acak(0.55, 1))}Q${i(bx + t * 0.4 + s * 0.08)} ${i(y - s * 0.4)} ${i(bx + s * 0.07)} ${i(y)}Z`
  }).join(''), warna)
}
/** Tanaman berdaun lebar */
export const talas = (x: number, y: number, s: number, isi: string, urat: string) =>
  [-70, -38, -8, 24, 58].map((a, k) => `<g transform="translate(${i(x)} ${i(y)}) rotate(${a})">${jalur(`M0 0C${i(-s * 0.2)} ${i(-s * 0.35)} ${i(-s * 0.16)} ${i(-s * 0.8)} 0 ${i(-s * (k % 2 ? 1 : 0.85))}C${i(s * 0.16)} ${i(-s * 0.8)} ${i(s * 0.2)} ${i(-s * 0.35)} 0 0Z`, isi, 4)}${coret(`M0 0V${i(-s * 0.75)}`, urat, 3)}</g>`).join('')

export function pilin(cx: number, cy: number, r: number, arah = 1, awal = 0, putar = 1.55): string {
  return lengkung(deret(14, (k): Pt => {
    const a = awal + arah * (k / 13) * putar * Math.PI * 2
    const q = r * (1 - (k / 13) * 0.86)
    return [cx + Math.cos(a) * q, cy + Math.sin(a) * q]
  }))
}
/** Awan mega mendung: [badan, bayangan, tepi], lebar `w` */
export function mega(x: number, y: number, w: number, [isi, gelap, tepi]: string[], balik = false, alfa = 1): string {
  const b = 'M0 152C70 156 92 134 122 124C104 82 152 46 196 74C202 4 306 -14 330 54C376 30 432 66 414 114C462 108 500 140 600 118C540 154 486 172 430 160C410 190 346 190 322 166C286 196 214 190 202 164C150 184 80 172 0 152Z'
  const s = w / 600
  return redup(alfa, di(x - (balik ? -w : w) / 2, y - 95 * s, s,
    jalur(b, isi, 5 / Math.max(0.6, s), tepi) +
    jalur('M60 156C150 150 190 140 250 150C330 138 420 150 540 136C500 160 470 168 430 160C410 190 346 190 322 166C286 196 214 190 202 164C150 184 100 172 60 156Z', gelap, 0, GARIS, 'opacity="0.7"') +
    coret([pilin(172, 104, 30, 1, 3.1), pilin(272, 66, 50, 1, 2.8, 1.8), pilin(378, 100, 34, -1, 0.2), pilin(236, 148, 22, -1, 0), pilin(318, 140, 24, 1, 3)].join(''), tepi, 5 / Math.max(0.6, s)), balik))
}
/** Awan lukisan tanpa garis tepi */
export const awan = (x: number, y: number, w: number, h: number, warna: string, alfa: number, n = 6) =>
  jalur(deret(n, (k) => gumpal(x + ((k + 0.5) / n - 0.5) * w, y + acak(-0.2, 0.2) * h, (w / n) * acak(0.7, 1.2), h * acak(0.32, 0.55), h * 0.3)).join(''), warna, 0, GARIS, `opacity="${alfa}"`)
export function gunung(cx: number, puncak: number, kaki: number, lebar: number, isi: string, alur: string, terang: string, kawah = 60): string {
  const h = kaki - puncak
  const [l, r] = [cx - lebar / 2, cx + lebar / 2]
  return (
    jalur(`M${i(l)} ${kaki}Q${i(cx - lebar * 0.2)} ${i(kaki - h * 0.44)} ${i(cx - kawah)} ${puncak}L${i(cx - kawah * 0.4)} ${puncak + 14}L${i(cx + kawah * 0.2)} ${puncak + 2}L${i(cx + kawah)} ${puncak + 10}Q${i(cx + lebar * 0.2)} ${i(kaki - h * 0.44)} ${i(r)} ${kaki}Z`, isi, 4, alur) +
    jalur(deret(7, (k) => {
      const [x, u] = [cx + (k / 6 - 0.5) * kawah * 1.7, (k / 6 - 0.55) * lebar * 0.5]
      return `M${i(x)} ${puncak + 20}Q${i(x + u * 0.3)} ${i(puncak + h * 0.4)} ${i(x + u)} ${i(kaki - h * 0.2)}Q${i(x + u * 0.25)} ${i(puncak + h * 0.45)} ${i(x + 14)} ${puncak + 22}Z`
    }).join(''), alur, 0, GARIS, 'opacity="0.5"') +
    jalur(`M${i(cx + kawah)} ${puncak + 10}Q${i(cx + lebar * 0.2)} ${i(kaki - h * 0.44)} ${i(r)} ${kaki}H${i(cx + lebar * 0.24)}Q${i(cx + lebar * 0.1)} ${i(kaki - h * 0.4)} ${i(cx + kawah * 0.5)} ${puncak + 6}Z`, terang, 0, GARIS, 'opacity="0.5"')
  )
}

// --- Lantai & batu ----------------------------------------------------------
interface Ubin { y0: number; y1: number; baris: number; petak: number; vx?: number; vy?: number; isi: string; terang: string; gelap: string; garis: string; selang?: boolean; tebal?: number }
/** Lantai berpetak dalam perspektif, titik hilang di (vx, vy) */
export function lantai({ y0, y1, baris, petak, vx = 1288, vy = 250, isi, terang, gelap, garis, selang = false, tebal = 4 }: Ubin): string {
  const y = (k: number) => y0 + (y1 - y0) * (k / baris) ** 1.35
  const x = (n: number, yy: number) => vx + (n * petak * (yy - vy)) / (y1 - vy)
  const [t, g]: [string[], string[]] = [[], []]
  let nat = ''
  for (let k = 0; k < baris; k++) {
    const [a, b] = [y(k), y(k + 1)]
    nat += `M${KIRI} ${i(a)}H${KANAN}`
    const n = Math.ceil((KANAN - vx) / ((petak * (a - vy)) / (y1 - vy))) + 1
    for (let c = -n; c <= n; c++) {
      const m = c + (selang && k % 2 ? 0.5 : 0)
      nat += `M${i(x(m, a))} ${i(a)}L${i(x(m, b))} ${i(b)}`
      const q = acak()
      if (q < 0.62) (q < 0.34 ? t : g).push(`${titik([[x(m, a), a], [x(m + 1, a), a], [x(m + 1, b), b], [x(m, b), b]])}Z`)
    }
  }
  return penuh(y0, y1 - y0 + 2, isi) + jalur(t.join(''), terang, 0, GARIS, 'opacity="0.4"') + jalur(g.join(''), gelap, 0, GARIS, 'opacity="0.32"') + coret(nat, garis, tebal, 0.75)
}
/** Sebaris balok batu: sisi atas (tinggi `atas`) dan sisi depan (tinggi `muka`) */
export function balok(x0: number, x1: number, y: number, atas: number, muka: number, [ia, im, terang]: string[], lebar: [number, number] = [130, 260], garis = 5): string {
  let out = ''
  for (let x = x0; x < x1; ) {
    const w = Math.min(acak(...lebar), x1 - x)
    if (w > 24) {
      const g = Math.min(14, atas * 0.4)
      out += jalur(`M${i(x + 3)} ${i(y + atas)}L${i(x + g)} ${i(y + acak(0, 4))}H${i(x + w - g)}L${i(x + w - 3)} ${i(y + atas)}V${i(y + atas + muka)}H${i(x + 3)}Z`, im, garis, GARIS, 'stroke-linejoin="round"')
      out += poli([[x + 6, y + atas], [x + g + 3, y + 3], [x + w - g - 3, y + 3], [x + w - 6, y + atas]], acak() < 0.4 ? terang : ia)
      if (acak() < 0.4) out += coret(`M${i(x + w * 0.4)} ${i(y + atas)}l${i(acak(-14, 14))} ${i(muka * 0.35)}l${i(acak(-14, 14))} ${i(muka * 0.25)}`, GARIS, 3, 0.6)
    }
    x += w
  }
  return out
}
/** Pinggir depan arena sampai dasar layar tegak: balok, dinding berukir, lalu menggelap */
export function tepiDepan(y: number, warna: string[], ukir: string): string {
  const [, muka] = warna
  return (
    penuh(y + 14, 60, GARIS) + penuh(y + 60, BAWAH - y, muka) + kotak(KIRI, y + 60, KANAN - KIRI, BAWAH - y, 'url(#dasar)') +
    coret(deret(26, (k) => pilin(KIRI + 100 + k * 200, y + 190, 46, k % 2 ? 1 : -1, k % 2 ? 0 : 3.14) + `M${i(KIRI + 146 + k * 200)} ${y + 190}q54 ${k % 2 ? -60 : 60} 108 0`).join(''), ukir, 7, 0.55) +
    coret(`M${KIRI} ${y + 120}H${KANAN}M${KIRI} ${y + 260}H${KANAN}`, GARIS, 6, 0.7) +
    balok(KIRI, KANAN, y, 44, 58, warna, [150, 300], 7)
  )
}
export const dasarGelap = (y: number, warna: string) => langit('dasar', y, y + 700, [[0, warna, 0], [1, warna, 1]])

// --- Bangunan ---------------------------------------------------------------
const UKEL = 'M0 0C34 -4 50 -42 24 -64C6 -76 -14 -60 -6 -45C2 -34 16 -44 10 -53C26 -42 16 -18 -12 -16Z'
/** Ukel: hiasan ujung melengkung khas gapura */
export const ukel = (x: number, y: number, s: number, isi: string, balik = false) => di(x, y, s, jalur(UKEL, isi, 5 / s), balik)

interface Atap { cx: number; puncak: number; cucuran: number; rp: number; rc: number; warna: [string, string, string]; bubung: string; baris?: number; lipat?: number; ujung?: number; garis?: number }
/** Atap joglo cekung bersusun genteng. `rp`/`rc` = setengah lebar bubungan/cucuran */
export function atap({ cx, puncak, cucuran, rp, rc, warna: [isi, gelap, terang], bubung, baris = 12, lipat = 0.62, ujung = 1, garis = 6 }: Atap): string {
  const h = cucuran - puncak
  const sisi = (t: number): Pt => [(1 - t) ** 2 * rp + 2 * t * (1 - t) * (rp + (rc - rp) * 0.24) + t * t * rc, puncak + 2 * t * (1 - t) * h * lipat + t * t * h]
  const s = deret(13, (k) => sisi(k / 12))
  const muka = `${titik([...s.map(([x, y]): Pt => [cx - x, y]), ...s.slice().reverse().map(([x, y]): Pt => [cx + x, y])])}Z`
  let [genteng, kilau] = ['', '']
  for (let k = 1; k <= baris; k++) {
    const [x, y] = sisi(k / baris)
    const w = Math.max(14, h / baris) * 1.15
    const n = Math.max(2, Math.round((x * 2) / w))
    genteng += `M${i(cx - x)} ${i(y - 5)}${`q${(x / n).toFixed(1)} 9 ${((x * 2) / n).toFixed(1)} 0`.repeat(n)}`
    if (k < baris) kilau += deret(Math.ceil(n / 3), () => {
      const m = Math.floor(acak(0, n))
      return `M${i(cx - x + ((m + 0.15) * x * 2) / n)} ${i(y - 9)}h${((x * 1.4) / n).toFixed(1)}`
    }).join('')
  }
  const tulang = (m: number) => titik(s.map(([x, y]): Pt => [cx + x * m, y]))
  return (
    jalur(muka, isi, garis) +
    jalur(`${titik([...s.map(([x, y]): Pt => [cx + x * 0.2, y]), ...s.slice().reverse().map(([x, y]): Pt => [cx + x, y])])}Z`, gelap, 0, GARIS, 'opacity="0.45"') +
    coret(genteng, gelap, 4) + coret(kilau, terang, 5, 0.6) +
    coret(tulang(-1) + tulang(1), GARIS, garis * 3.4) + coret(tulang(-1) + tulang(1), bubung, garis * 1.7) +
    jalur(`M${i(cx - rp - 14)} ${puncak - 10}H${i(cx + rp + 14)}V${puncak + 14}H${i(cx - rp - 14)}Z`, bubung, garis) +
    [1, -1].map((m) => ukel(cx + m * (rp + 4), puncak + 2, 0.62 * ujung, bubung, m < 0) + ukel(cx + m * (rc - 10), cucuran + 8, 0.72 * ujung, bubung, m < 0)).join('') +
    jalur(`M${i(cx - 26 * ujung)} ${puncak - 8}Q${i(cx - 30 * ujung)} ${i(puncak - 34 * ujung)} ${cx} ${i(puncak - 60 * ujung)}Q${i(cx + 30 * ujung)} ${i(puncak - 34 * ujung)} ${i(cx + 26 * ujung)} ${puncak - 8}Z`, bubung, garis * 0.8)
  )
}
/** Lisplang berukir di bawah cucuran */
export const lisplang = (x0: number, x1: number, y: number, h: number, isi: string, hias: string) => {
  const n = Math.max(3, Math.round((x1 - x0) / 30))
  const w = (x1 - x0) / n
  return kotak(x0, y, x1 - x0, h, isi, 5) + jalur(`M${i(x0)} ${i(y + h * 0.55)}${`q${(w / 2).toFixed(1)} ${i(h * 0.95)} ${w.toFixed(1)} 0`.repeat(n)}Z`, hias, 3)
}
export const tiang = (x: number, y0: number, y1: number, w: number, [isi, gelap, hias]: string[], umpak = '#7d7a78') =>
  kotak(x - w / 2, y0, w, y1 - y0, isi, 5) + kotak(x + w * 0.14, y0, w * 0.36, y1 - y0, gelap, 0, 'opacity="0.6"') +
  (hias ? poli([[x - w / 2, y0], [x + w / 2, y0], [x + w / 2, y0 + 44], [x, y0 + 74], [x - w / 2, y0 + 44]], hias, 3) + poli([[x - w / 2, y1], [x + w / 2, y1], [x + w / 2, y1 - 28], [x, y1 - 58], [x - w / 2, y1 - 28]], hias, 3) : '') +
  poli([[x - w * 0.62, y1 - 6], [x + w * 0.62, y1 - 6], [x + w * 0.95, y1 + 42], [x - w * 0.95, y1 + 42]], umpak, 5)

/** Separuh candi bentar. Titik (0,0) = kaki sisi dalam; badannya melebar ke kanan. */
export function bentar(h: number, [isi, gelap, terang, bata]: string[], sayap = true): string {
  const susun: [number, number][] = [[0.13, 0.33], [0.29, 0.27], [0.12, 0.235], [0.105, 0.195], [0.095, 0.16], [0.085, 0.125], [0.07, 0.092], [0.055, 0.06]]
  let out = sayap ? di(h * 0.24, 0, 0.56, bentar(h, [isi, gelap, terang, bata], false)) : ''
  let y = 0
  susun.forEach(([th, tw], k) => {
    const [a, w] = [h * th, h * tw]
    out += kotak(0, y - a, w, a + 2, isi, 5) + kotak(w * 0.62, y - a, w * 0.38, a, gelap, 0, 'opacity="0.45"')
    // Panel bata atau ukiran di tengah tiap tingkat
    out += kotak(w * 0.16, y - a * 0.74, w * 0.6, a * 0.5, bata || gelap, 4, bata ? '' : 'fill-opacity="0.55"')
    if (bata && k === 1) out += coret(deret(9, (n) => `M${i(w * 0.16)} ${i(y - a * 0.74 + (n * a * 0.5) / 9)}h${i(w * 0.6)}`).join(''), GARIS, 2, 0.35)
    if (k > 1) out += poli([[w * 0.34, y - a * 0.5], [w * 0.46, y - a * 0.8], [w * 0.58, y - a * 0.5], [w * 0.46, y - a * 0.2]], terang, 3)
    out += ukel(w + 2, y - a + 4, Math.max(0.42, (h / 760) * (0.95 - k * 0.07)), isi)
    out += kotak(-3, y - a - 12, w + 20, 17, terang, 4) + kotak(-3, y - a + 5, w + 10, 9, gelap, 3)
    y -= a
  })
  return out + jalur(`M0 ${i(y - 10)}L4 ${i(y - h * 0.09)}Q${i(h * 0.03)} ${i(y - h * 0.05)} ${i(h * 0.05)} ${i(y - 10)}Z`, isi, 5) + poli([[-14, 0], [0, 0], [0, y - h * 0.05], [-14, y - h * 0.03]], terang, 5)
}
const RATNA = 'M-10 0C-12 -14 -5 -18 0 -30C5 -18 12 -14 10 0Z'
/** Candi menjulang ala Prambanan; `w` = setengah lebar kaki */
export function prambanan(cx: number, kaki: number, h: number, w: number, [isi, gelap, terang]: string[], garis = 4): string {
  let y = kaki
  let out = ''
  const lapis = (th: number, tw: number, warna = isi) => {
    out += kotak(cx - tw, y - th, tw * 2, th + 1, warna, garis)
    out += kotak(cx - tw, y - th, tw * 0.3, th, terang, 0, 'opacity="0.35"') + kotak(cx + tw * 0.35, y - th, tw * 0.65, th, gelap, 0, 'opacity="0.5"')
    y -= th
  }
  lapis(h * 0.05, w); lapis(h * 0.035, w * 0.93); lapis(h * 0.045, w * 0.96)
  const badan = y
  lapis(h * 0.25, w * 0.72); lapis(h * 0.022, w * 0.8, terang)
  out += kotak(cx - w * 0.56, badan - h * 0.2, w * 0.2, h * 0.14, gelap, 3) + kotak(cx + w * 0.36, badan - h * 0.2, w * 0.2, h * 0.14, gelap, 3)
  out += jalur(`M${i(cx - w * 0.17)} ${i(badan)}V${i(badan - h * 0.13)}Q${cx} ${i(badan - h * 0.2)} ${i(cx + w * 0.17)} ${i(badan - h * 0.13)}V${i(badan)}Z`, '#0f0d16', garis + 2, terang)
  const n = 7
  for (let k = 0; k < n; k++) {
    const tw = w * 0.74 * (1 - k / (n + 0.6))
    lapis(h * 0.052, tw); lapis(h * 0.014, tw * 1.08, terang)
    const m = Math.max(3, 9 - k)
    const s = h / 760
    out += deret(m, (q) => di(cx - tw + (q * tw * 2) / (m - 1), y + 2, s * (1.25 - k * 0.06), jalur(RATNA, isi, garis / s))).join('')
  }
  return out + di(cx, y + 4, h / 560, jalur('M-22 0C-26 -30 -12 -36 -10 -52C-9 -74 -6 -92 0 -112C6 -92 9 -74 10 -52C12 -36 26 -30 22 0Z', isi, 7) + coret('M-18 -26H18M-11 -50H11', GARIS, 4, 0.7))
}
/** Arca dwarapala duduk di atas alas; tinggi kira-kira 270 */
export const arca = (x: number, y: number, s: number, [isi, gelap, terang]: string[]) => di(x, y, s,
  kotak(-52, -100, 104, 100, isi, 6) + kotak(-34, -80, 68, 58, gelap, 4, 'fill-opacity="0.5"') + kotak(-60, -110, 120, 18, terang, 5) + kotak(-60, -12, 120, 14, terang, 5) +
  jalur('M-46 -110C-56 -140 -40 -160 -22 -152L0 -140L22 -152C40 -160 56 -140 46 -110Z', isi, 6) +
  jalur('M-34 -148C-44 -190 -30 -214 0 -214C30 -214 44 -190 34 -148Q0 -132 -34 -148Z', isi, 6) +
  jalur('M-34 -200C-58 -190 -56 -160 -30 -158L4 -164L2 -178L-26 -176ZM34 -200C58 -190 56 -160 30 -158L-4 -164L-2 -178L26 -176Z', terang, 5) +
  jalur('M-12 -146H12L8 -112H-8Z', gelap, 4) +
  jalur('M-28 -212C-36 -246 -20 -262 0 -262C20 -262 36 -246 28 -212Q0 -200 -28 -212Z', terang, 6) + jalur('M-30 -248L-24 -272L-10 -262L0 -284L10 -262L24 -272L30 -248Q0 -258 -30 -248Z', isi, 5) +
  lonjong(-11, -238, 7, 6, '#f3ead6', 3) + lonjong(11, -238, 7, 6, '#f3ead6', 3) + lonjong(-10, -237, 2.5, 3, GARIS) + lonjong(10, -237, 2.5, 3, GARIS) +
  jalur('M-14 -222Q0 -210 14 -222Q0 -218 -14 -222Z', '#5b2a26', 3))
/** Lentera batu menyala, tinggi kira-kira 300 */
export const lentera = (x: number, y: number, s: number, [isi, gelap, terang]: string[]) => pendar(x, y - 190 * s, 190 * s, 'lampu') + di(x, y, s,
  poli([[-64, 0], [64, 0], [48, -34], [-48, -34]], isi, 6) + poli([[-26, -34], [26, -34], [20, -128], [-20, -128]], isi, 6) + poli([[4, -34], [26, -34], [20, -128], [4, -128]], gelap, 0, 'opacity="0.5"') +
  poli([[-46, -146], [46, -146], [34, -126], [-34, -126]], terang, 6) + kotak(-40, -220, 80, 76, isi, 6) + kotak(-27, -210, 23, 56, '#ffcf6b', 4) + kotak(5, -210, 23, 56, '#ffe7a3', 4) +
  jalur('M-84 -214Q-50 -224 -30 -262H30Q50 -224 84 -214Q60 -204 0 -206Q-60 -204 -84 -214Z', isi, 6) + jalur('M0 -262H30Q50 -224 84 -214Q50 -206 10 -206Z', gelap, 0, GARIS, 'opacity="0.45"') +
  jalur('M-14 -262Q-16 -284 0 -300Q16 -284 14 -262Z', terang, 5))
/** Anglo di atas alas batu. Apinya digambar game supaya bergerak; mulutnya di y - 190 * s. */
export const anglo = (x: number, y: number, s: number, [isi, gelap, terang]: string[], alas = true) => pendar(x, y - 220 * s, 260 * s, 'api') + di(x, y, s,
  (alas ? kotak(-54, -110, 108, 110, isi, 6) + kotak(18, -110, 36, 110, gelap, 0, 'opacity="0.5"') + kotak(-30, -88, 60, 60, gelap, 4, 'fill-opacity="0.6"') + poli([[0, -82], [22, -58], [0, -34], [-22, -58]], terang, 3) + kotak(-64, -124, 128, 20, terang, 6) + kotak(-64, -14, 128, 16, terang, 6) : '') +
  jalur('M-30 -124L-22 -146H22L30 -124', '#5a3a26', 6) + jalur('M-62 -192Q-56 -142 0 -140Q56 -142 62 -192Z', '#8a4a2a', 6) + jalur('M10 -140Q56 -142 62 -192H36Q34 -152 10 -140Z', '#54291b', 0, GARIS, 'opacity="0.7"') +
  lonjong(0, -192, 62, 13, '#c9742f', 5) + lonjong(0, -191, 48, 8, '#ffd76a'))
/** Umbul-umbul melengkung; `arah` 1 = ujungnya ke kanan */
export function umbul(x: number, y: number, h: number, arah: 1 | -1, kain: string, strip: string): string {
  const q = (t: number): Pt => [3 * t * t * (1 - t) * 0.03 * h + t ** 3 * 0.3 * h, -(3 * t * (1 - t) ** 2 * 0.45 * h + 3 * t * t * (1 - t) * 0.98 * h + t ** 3 * h)]
  const p = deret(15, (k) => q(0.3 + k * 0.05))
  const lebar = (k: number, m: number): Pt => [p[k][0] + (h * 0.115 * m * (1 - (k / 14) ** 2.2) + 3) + Math.sin(k * 1.1) * 5 * m, p[k][1] + 12 * m + k * 0.8]
  const tepi = (m: number) => p.map((_, k) => lebar(k, m)).reverse()
  const [ux, uy] = p[14]
  return di(x, y, 1,
    coret(lengkung(deret(8, (k) => q(k / 7))), GARIS, 15) + coret(lengkung(deret(8, (k) => q(k / 7))), '#7a4a2a', 8) +
    jalur(`${titik([...p, ...tepi(1)])}Z`, kain, 5) + jalur(`${titik([...p, ...tepi(0.42)])}Z`, strip) +
    coret(titik(tepi(0.72)), GARIS, 3, 0.25) + coret(`M${i(ux)} ${i(uy)}q26 20 16 76`, GARIS, 5) + jalur(`M${i(ux + 8)} ${i(uy + 72)}h16l6 44h-28Z`, strip, 4), arah < 0)
}
export function pagarBatu(x0: number, x1: number, y: number, h: number, [isi, gelap, terang]: string[]): string {
  const n = Math.round((x1 - x0) / 72)
  const w = (x1 - x0) / n
  const t = h - 74
  return deret(n, (k) => di(x0 + (k + 0.5) * w, y + 34, 1, jalur(`M-14 0H14L10 ${i(t * 0.16)}Q26 ${i(t * 0.42)} 11 ${i(t * 0.74)}L16 ${t}H-16L-11 ${i(t * 0.74)}Q-26 ${i(t * 0.42)} -10 ${i(t * 0.16)}Z`, isi, 5) + jalur(`M4 4H12L9 ${i(t * 0.16)}Q24 ${i(t * 0.42)} 10 ${i(t * 0.74)}L14 ${t - 3}H4Z`, gelap, 0, GARIS, 'opacity="0.55"'))).join('') +
    kotak(x0, y, x1 - x0, 34, terang, 6) + kotak(x0, y + 22, x1 - x0, 12, gelap, 0, 'opacity="0.5"') + kotak(x0, y + h - 42, x1 - x0, 42, isi, 6)
}
export const pilar = (x: number, y: number, w: number, h: number, [isi, gelap, terang]: string[], pucuk = true) =>
  kotak(x - w / 2, y - h, w, h, isi, 6) + kotak(x + w * 0.18, y - h, w * 0.32, h, gelap, 0, 'opacity="0.5"') + kotak(x - w * 0.27, y - h * 0.78, w * 0.54, h * 0.52, gelap, 4, 'fill-opacity="0.35"') +
  kotak(x - w * 0.64, y - h - 16, w * 1.28, 26, terang, 6) + kotak(x - w * 0.62, y - 24, w * 1.24, 26, terang, 6) +
  (pucuk ? poli([[x - w * 0.46, y - h - 16], [x + w * 0.46, y - h - 16], [x + w * 0.26, y - h - 44], [x - w * 0.26, y - h - 44]], isi, 5) + jalur(`M${i(x - w * 0.24)} ${i(y - h - 44)}Q${i(x - w * 0.3)} ${i(y - h - 72)} ${i(x)} ${i(y - h - 98)}Q${i(x + w * 0.3)} ${i(y - h - 72)} ${i(x + w * 0.24)} ${i(y - h - 44)}Z`, terang, 5) : '')
/** Tembok rendah dengan panel ukir */
export function tembok(x0: number, x1: number, y: number, h: number, [isi, gelap, terang]: string[]): string {
  const n = Math.max(1, Math.round((x1 - x0) / 330))
  const w = (x1 - x0) / n
  return kotak(x0, y, x1 - x0, h, isi, 5) + deret(n, (k) => kotak(x0 + k * w + 26, y + 48, w - 52, h - 92, gelap, 4, 'fill-opacity="0.45"') + coret(pilin(x0 + (k + 0.32) * w, y + h * 0.52, h * 0.15, 1, 3.1) + pilin(x0 + (k + 0.68) * w, y + h * 0.52, h * 0.15, -1, 0), terang, 4, 0.5)).join('') + kotak(x0 - 6, y - 14, x1 - x0 + 12, 30, terang, 5)
}
/** Kain batik melilit batang, sudut-sudutnya bebas */
export function kainBatik(id: string, pts: Pt[], lipat: string, dasar: string, motif: string): [string, string] {
  return [
    `<pattern id="${id}" width="44" height="44" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)">${kotak(0, 0, 44, 44, dasar)}${jalur('M4 22C4 8 18 8 22 18C26 8 40 8 40 22C40 34 28 36 22 28C16 36 4 34 4 22Z', motif)}${lonjong(22, 22, 4, 4, dasar)}</pattern>`,
    poli(pts, `url(#${id})`, 8) + coret(lipat, GARIS, 6),
  ]
}

/** Pijakan melayang dari batu berlumut, tepat di letak `PLATFORMS` */
/** Pijakan batu melayang. `badan` = batu di bawahnya (ikut memudar bersama latar), `atas` = tempat berdiri. */
export const pijakanBatu = (bagian: 'badan' | 'atas', [isi, gelap, terang]: string[], lumut = '') => PLATFORMS.map((p) => {
  const [x, y, w] = [p.x / SKALA, p.y / SKALA, p.w / SKALA]
  return di(x, y, 1, bagian === 'badan' ?
    jalur(`M12 20L62 92L128 104L186 152L282 158L334 110L432 96L${i(w - 14)} 20Z`, isi, 13, GARIS, 'stroke-linejoin="round"') + jalur(`M62 92L128 104L186 152L282 158L334 110L432 96L400 60H92Z`, gelap) + coret('M130 40l18 46M300 44l-16 60l20 34M410 40l-14 44', GARIS, 4, 0.6) :
    jalur(`M-12 0H${i(w + 12)}V38H-12Z`, terang, 13, GARIS, 'stroke-linejoin="round"') + kotak(-6, 24, w + 12, 14, gelap, 0, 'opacity="0.5"') + coret(`M96 2v34M214 2v34M330 2v34M424 2v34`, GARIS, 4, 0.55) +
    jalur(`M-10 -2H${i(w + 10)}V8${deret(16, (k) => `Q${i(w + 10 - (k + 0.5) * ((w + 20) / 16))} ${i(8 + acak(6, 40))} ${i(w + 10 - (k + 1) * ((w + 20) / 16))} 8`).join('')}Z`, lumut, 4))
}).join('')

export function berkas(pola: string, isi: string): string {
  const { x, y, w, h } = LATAR
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" width="${w}" height="${h}"><defs>${pola}</defs><g transform="scale(${SKALA.toFixed(6)})" stroke-linecap="round">${isi}</g></svg>\n`
}
