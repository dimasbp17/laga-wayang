/** Padepokan Bambu: tempat berlatih di hutan bambu, balai beratap genteng & ijuk, kendang besar, dan tiang pukul. */
import * as A from './alat.ts'
import { PLATFORMS } from '../../src/core/logic.ts'

const BATU = ['#74797a', '#4a5054', '#9aa09c']
const DAUN = ['#3c6335', '#558040', '#7da24c', '#b9cc6c']
const KAYU = ['#a8713c', '#6d4526', '#d0a05a']
const BAMBU = ['#c9a24e', '#8a6a2e', '#e8cd80']

function batang(x: number, y: number, h: number, miring: number, w: number, [isi, gelap, terang]: string[]): string {
  const n = Math.round(h / 130)
  const at = (t: number): A.Pt => [x + miring * t * t, y - h * t]
  const sisi = (m: number) => A.deret(n + 1, (k): A.Pt => [at(k / n)[0] + (w / 2) * m * (1 - (k / n) * 0.35), at(k / n)[1]])
  return A.poli([...sisi(-1), ...sisi(1).reverse()], isi, 5) + A.poli([...sisi(0.2), ...sisi(0.85).reverse()], gelap, 0, 'opacity="0.55"') + A.poli([...sisi(-0.65), ...sisi(-0.3).reverse()], terang, 0, 'opacity="0.7"') +
    A.coret(A.deret(n, (k) => { const [a, b] = at((k + 0.6) / n); return `M${Math.round(a - w * 0.5)} ${Math.round(b)}q${Math.round(w * 0.5)} 8 ${Math.round(w)} 0` }).join(''), A.GARIS, 5)
}
/** Kipas daun bambu yang menjuntai */
const daunBambu = (x: number, y: number, s: number, n: number, warna: string, garis = 0) => A.jalur(A.deret(n, (k) => {
  const [cx, cy] = [x + A.acak(-1, 1) * s * 1.5, y + A.acak(-0.7, 0.7) * s]
  return A.deret(5, (q) => {
    const a = 0.5 + q * 0.52 + (k % 2 ? 0.2 : -0.1)
    const [l, c, t] = [s * A.acak(0.6, 1), Math.cos(a), Math.sin(a)]
    return `M${Math.round(cx)} ${Math.round(cy)}q${Math.round(c * l * 0.4 - t * l * 0.12)} ${Math.round(t * l * 0.4 + c * l * 0.12)} ${Math.round(c * l)} ${Math.round(t * l)}q${Math.round(-c * l * 0.6 + t * l * 0.12)} ${Math.round(-t * l * 0.6 - c * l * 0.12)} ${Math.round(-c * l)} ${Math.round(-t * l)}Z`
  }).join('')
}).join(''), warna, garis)

function pagar(x0: number, x1: number, y: number, h: number, tebal = 20): string {
  const [isi, gelap, terang] = BAMBU
  const n = Math.round((x1 - x0) / (h * 0.28))
  const pos = A.deret(n + 1, (k) => x0 + ((x1 - x0) * k) / n)
  return [0.28, 0.72].map((k) => A.kotak(x0 - 14, y - h * k - tebal * 0.4, x1 - x0 + 28, tebal * 0.8, isi, 4)).join('') +
    pos.map((x, k) => { const t = h * (0.94 + (k % 3) * 0.05); return A.kotak(x - tebal / 2, y - t, tebal, t, isi, 4) + A.kotak(x + tebal * 0.12, y - t, tebal * 0.32, t, gelap, 0, 'opacity="0.6"') + A.lonjong(x, y - t, tebal / 2, tebal * 0.2, terang, 3) }).join('') +
    A.coret(pos.map((x) => [0.28, 0.72].map((k) => `M${Math.round(x - tebal * 0.7)} ${Math.round(y - h * k - tebal * 0.7)}l${Math.round(tebal * 1.4)} ${Math.round(tebal * 1.4)}m0 ${Math.round(-tebal * 1.4)}l${Math.round(-tebal * 1.4)} ${Math.round(tebal * 1.4)}`).join('')).join(''), '#5a3a20', tebal * 0.26)
}

const lampion = (x: number, y: number) => A.pendar(x, y, 120, 'lampu') + A.coret(`M${x} ${y - 90}v44`, A.GARIS, 5) + A.jalur(`M${x - 14} ${y - 46}C${x - 34} ${y - 30} ${x - 34} ${y + 24} ${x - 14} ${y + 42}H${x + 14}C${x + 34} ${y + 24} ${x + 34} ${y - 30} ${x + 14} ${y - 46}Z`, '#ffe3a0', 5) + A.coret(`M${x - 28} ${y - 16}h56M${x - 28} ${y + 12}h56M${x} ${y - 46}v88`, '#c98a3a', 3) + A.kotak(x - 16, y - 52, 32, 10, '#8a4a2a', 4) + A.kotak(x - 16, y + 40, 32, 10, '#8a4a2a', 4) + A.coret(`M${x} ${y + 50}v28`, '#a8402a', 7)
const panji = (x: number, y: number) => A.poli([[x, y], [x + 66, y], [x + 66, y + 104], [x + 33, y + 130], [x, y + 104]], '#f6ecd2', 5) + A.coret(`M${x + 7} ${y + 7}h52v92l-26 21l-26 -21Z`, '#d99a35', 4) + A.jalur(`M${x + 33} ${y + 26}C${x + 46} ${y + 46} ${x + 56} ${y + 60} ${x + 50} ${y + 76}L${x + 42} ${y + 92}H${x + 24}L${x + 16} ${y + 76}C${x + 10} ${y + 60} ${x + 20} ${y + 46} ${x + 33} ${y + 26}Z`, '#5a3a2a')

function balai(): string {
  const [isi, gelap] = KAYU
  const pasak = [1318, 1510, 1786, 2024, 2196]
  let g = A.kotak(1290, 780, 930, 210, '#7d5530', 5) + A.kotak(1600, 780, 420, 200, '#5f3f25', 4) + A.coret(A.deret(30, (k) => `M${1300 + k * 31} 790v196`).join(''), '#4a2f1c', 3, 0.7)
  g += A.jalur('M1666 820C1690 856 1700 880 1690 906H1642C1632 880 1642 856 1666 820ZM2084 820C2108 856 2118 880 2108 906H2060C2050 880 2060 856 2084 820Z', '#c99a4a', 0, A.GARIS, 'opacity="0.55"')
  g += A.kotak(1610, 912, 94, 14, isi, 4) + A.kotak(1620, 926, 10, 46, gelap, 3) + A.kotak(1684, 926, 10, 46, gelap, 3)
  g += A.kotak(1290, 716, 930, 34, gelap, 5) + pasak.map((x) => A.kotak(x - 16, 690, 32, 300, isi, 5) + A.kotak(x + 3, 690, 10, 300, gelap, 0, 'opacity="0.6"') + A.coret(`M${x - 16} 800q16 7 32 0M${x - 16} 880q16 7 32 0`, A.GARIS, 4) + A.coret(`M${x + 14} 800L${x + 78} 730M${x - 14} 800L${x - 78} 730`, A.GARIS, 18) + A.coret(`M${x + 14} 800L${x + 78} 730M${x - 14} 800L${x - 78} 730`, isi, 10)).join('')
  // Dinding pendek & lantai panggung
  for (const [a, b] of [[1334, 1494], [1802, 2008], [2040, 2180]]) g += A.kotak(a, 900, b - a, 88, '#b9813f', 5) + A.coret(A.deret(Math.round((b - a) / 22), (k) => `M${a + 14 + k * 22} 912v74`).join(''), gelap, 3) + A.kotak(a - 4, 894, b - a + 8, 14, '#d0a05a', 4)
  g += pasak.map((x) => A.kotak(x - 14, 1010, 28, 46, gelap, 4) + A.poli([[x - 20, 1048], [x + 20, 1048], [x + 28, 1078], [x - 28, 1078]], BATU[0], 4)).join('')
  g += A.kotak(1270, 984, 960, 32, '#c08a48', 6) + A.kotak(1270, 1004, 960, 12, gelap, 0, 'opacity="0.6"')
  g += [0, 1, 2].map((k) => A.kotak(1510 - k * 18, 1012 + k * 24, 210 + k * 22, 18, k % 2 ? '#a8713c' : '#c08a48', 5)).join('')
  g += A.atap({ cx: 1752, puncak: 376, cucuran: 640, rp: 112, rc: 420, warna: ['#b8602f', '#7a3520', '#dd8f52'], bubung: '#a04e2a', baris: 14, ujung: 1.2 })
  // Ijuk di bawah genteng
  g += A.jalur(`M1350 626H2154L2300 704${A.deret(56, (k) => `L${2300 - k * 19 - 9} ${Math.round(712 + A.acak(4, 26))}L${2300 - (k + 1) * 19} 712`).join('')}L1214 704Z`, '#c9a24e', 6) + A.coret(A.deret(70, (k) => { const t = k / 69; return `M${Math.round(1360 + t * 786)} ${Math.round(634 + A.acak(0, 30))}L${Math.round(1236 + t * 1044)} ${Math.round(690 + A.acak(0, 18))}` }).join(''), '#8a6a2e', 4, 0.7)
  g += A.ukel(1222, 706, 0.9, '#a04e2a', true) + A.ukel(2292, 706, 0.9, '#a04e2a')
  return g + panji(1376, 722) + panji(1868, 696) + lampion(1258, 800) + lampion(2078, 770) + lampion(2254, 800)
}

function pohon(): string {
  const kain = (x: number, y: number, h: number, warna: string, ujung: string) => A.jalur(`M${x} ${y}C${x - 6} ${y + h * 0.4} ${x + 10} ${y + h * 0.7} ${x} ${y + h}H${x + 44}C${x + 36} ${y + h * 0.6} ${x + 48} ${y + h * 0.3} ${x + 40} ${y}Z`, warna, 5) + A.kotak(x + 2, y + h - 30, 41, 24, ujung, 3)
  return [[300, 60, 330, 210], [640, 80, 330, 200], [860, 220, 180, 120], [120, 160, 220, 170]].map(([x, y, rx, ry]) => A.rimbun(x, y, rx, ry, DAUN, 44)).join('') +
    A.kayu([
      [[[460, 990], [452, 800], [450, 620], [470, 440], [500, 260], [540, 90]], 190, 60], [[[490, 520], [580, 430], [720, 380], [880, 300]], 90, 14], [[[440, 560], [370, 480], [280, 450]], 70, 16], [[[480, 400], [420, 250], [390, 110]], 70, 20], [[[640, 420], [680, 300], [700, 160]], 40, 12],
      [[[430, 900], [370, 970], [330, 1010]], 90, 18], [[[490, 900], [560, 980], [690, 1030]], 100, 14], [[[470, 920], [500, 1000], [540, 1040]], 80, 16], [[[440, 930], [430, 1000], [400, 1040]], 70, 16],
    ], '#86653f', '#4f3a26') +
    [[420, 30, 260, 120], [760, 110, 230, 110], [900, 280, 130, 62], [240, 110, 170, 90], [610, 210, 150, 74]].map(([x, y, rx, ry]) => A.rimbun(x, y, rx, ry, ['#4d7a3a', '#6d9a45', '#95b854', '#cfdc7c'], 42)).join('') +
    kain(556, 420, 220, '#cdb87a', '#c98a45') + kain(646, 398, 200, '#d8a27a', '#a8483a') + A.jalur('M600 424C600 600 652 600 650 408H630C634 560 622 560 622 420Z', '#c9b67c', 5) + kain(312, 470, 160, '#a9b8c4', '#8fa0b0') +
    A.coret('M282 450V540', A.GARIS, 5) + A.jalur('M282 536C254 556 254 590 276 606C254 620 256 656 282 668C308 656 310 620 288 606C310 590 310 556 282 536Z', '#c98a4a', 5) + A.coret('M282 668v44', '#8e3a2a', 9)
}

function kendang(): string {
  return A.coret('M196 1104L330 960M360 1100L220 960', A.GARIS, 28) + A.coret('M196 1104L330 960M360 1100L220 960', '#8a3f28', 18) + A.kotak(226, 1040, 106, 16, '#8a3f28', 5) +
    A.jalur('M206 876C166 890 164 976 206 996L322 1006C370 1000 370 872 322 866Z', '#a8542f', 7) + A.coret('M206 880L240 992L262 872L294 1002L318 868', '#6d2c20', 5) + A.jalur('M206 876C166 890 164 976 206 996C190 960 190 910 206 876Z', '#6d2c20', 5) +
    A.lonjong(328, 936, 46, 70, '#ecd6a4', 7) + A.lonjong(330, 936, 30, 50, '#f8eac4') + A.coret('M352 938L392 988', A.GARIS, 13) + A.coret('M352 938L392 988', '#a8713c', 7)
}
const tiangPukul = (x: number, y: number) => A.kotak(x - 20, y - 212, 40, 212, '#9a5a32', 6) + A.kotak(x + 4, y - 212, 14, 212, '#5f3420', 0, 'opacity="0.6"') + A.lonjong(x, y - 212, 20, 7, '#cf8f55', 5) + A.kotak(x - 56, y - 172, 112, 18, '#a8653a', 5) + A.kotak(x - 40, y - 100, 92, 17, '#a8653a', 5) + A.coret(`M${x - 20} ${y - 60}h40M${x - 20} ${y - 40}h40`, '#e0c890', 9)
const dupa = (x: number, y: number) => A.coret(`M${x} ${y - 96}C${x - 36} ${y - 140} ${x + 32} ${y - 164} ${x} ${y - 214}M${x + 8} ${y - 96}C${x + 40} ${y - 130} ${x - 14} ${y - 160} ${x + 22} ${y - 196}`, '#ffffff', 8, 0.45) + A.jalur(`M${x - 36} ${y - 84}Q${x - 44} ${y - 34} ${x - 12} ${y - 24}L${x - 26} ${y}H${x + 26}L${x + 12} ${y - 24}Q${x + 44} ${y - 34} ${x + 36} ${y - 84}Z`, BATU[0], 6) + A.lonjong(x, y - 84, 38, 9, BATU[1], 5) + A.lonjong(x, y - 52, 9, 9, BATU[2], 3)
const nisan = (x: number, y: number, s: number) => A.di(x, y, s, A.kotak(-46, -30, 92, 30, BATU[0], 6) + A.jalur('M-34 -30V-106L0 -136L34 -106V-30Z', BATU[0], 6) + A.jalur('M8 -30V-128L34 -106V-30Z', BATU[1], 0, A.GARIS, 'opacity="0.6"') + A.coret('M-18 -96Q0 -116 18 -96V-70Q0 -56 -18 -70ZM-16 -50H16M-12 -40H12', BATU[1], 5))
const tikar = (x: number, y: number, w: number, h: number, serong: number) => A.poli([[x, y], [x + w, y], [x + w + serong, y + h], [x + serong, y + h]], '#cdb06a', 5) + A.coret(A.deret(Math.round(w / 26), (k) => `M${x + 14 + k * 26} ${y + 3}L${Math.round(x + 14 + k * 26 + serong)} ${y + h - 3}`).join(''), '#94763a', 3, 0.7)

export function padepokan(): string {
  A.mulai(37)
  const pola = A.langit('langit', -1100, 720, [[0, '#5fa79c'], [0.6, '#8ec4b0'], [0.85, '#d4dfae'], [1, '#f6e9b4']]) + A.dasarGelap(1420, '#241a14') + A.sorot('surya', '#fff6cc', 0.8) + A.sorot('lampu', '#ffd77a', 0.6) + A.sorot('kabut', '#e2f0d2', 0.75)
  let g = A.penuh(A.ATAS, 2300, 'url(#langit)') + A.pendar(1050, 480, 700, 'surya')
  const putih = ['#f6f0d6', '#cddcc0', '#a89a72']
  g += A.mega(1130, 220, 520, putih) + A.mega(1690, 150, 640, putih) + A.mega(1240, 416, 240, putih, false, 0.7) + A.mega(-600, 200, 620, putih, true, 0.9) + A.mega(3100, 230, 620, putih, false, 0.9)
  g += A.gunung(1330, 500, 860, 900, '#a3c8b8', '#93bbab', '#b6d5c0', 40) + A.gunung(1000, 430, 860, 1200, '#86b3a6', '#74a396', '#9dc4b0', 34) + A.hutan(700, 100, '#8db99c', 1000) + A.pendar(1050, 760, 800, 'kabut', 130) + A.hutan(790, 80, '#78a986', 1000)
  // Rumah jauh
  for (const [x, y, s] of [[850, 930, 1], [1130, 890, 0.72], [990, 880, 0.5]]) g += A.di(x, y, s, A.kotak(-130, -110, 260, 110, '#9a7a54', 4) + A.kotak(-26, -90, 52, 90, '#6d5238', 4) + [-124, -60, 60, 124].map((p) => A.kotak(p - 6, -120, 12, 120, '#7d5f3e', 3)).join('') + A.atap({ cx: 0, puncak: -232, cucuran: -108, rp: 70, rc: 176, warna: ['#a97a58', '#7d5840', '#c49a72'], bubung: '#8a6044', baris: 8, ujung: 0.5, garis: 4 }))
  // Rumpun bambu belakang
  const redup = ['#86ad7c', '#6b9670', '#a9c78f']
  for (const x of [-1200, -1080, -940, -800, -640, -500, -360, -230, -100, 40, 170, 560, 640, 712, 770, 1420, 1500, 1580, 2050, 2140, 2230, 2330, 2420, 2520, 2640, 2760, 2900, 3040, 3200, 3340, 3500, 3640, 3800]) g += batang(x, 960, A.acak(2380, 2600), A.acak(-90, 100), 22, redup)
  g += [[640, 330], [760, 420], [1450, 420], [1560, 500], [2100, 240], [2260, 180], [2000, 380], [2420, 320], [-300, 300], [-700, 260], [-1100, 320], [2900, 280], [3300, 260], [3700, 320]].map(([x, y]) => daunBambu(x, y, 90, 12, '#7da86c') + daunBambu(x + 40, y + 70, 80, 9, '#a3c47c')).join('')
  // Daun di atas, hanya terlihat di layar tegak
  for (let y = -90; y > -1300; y -= 150) g += [-60, 130, 330, 640, 1500, 2060, 2300, 2540].map((x) => daunBambu(x + A.acak(-70, 70), y + A.acak(-60, 60), 96, 6, A.acak() < 0.5 ? '#6f9f68' : '#93bb78')).join('')
  g += A.pendar(500, 860, 700, 'kabut', 100) + A.pendar(2300, 860, 700, 'kabut', 100)
  g += A.penuh(940, 240, '#8a9a52') + A.jalur('M930 940H1060C1080 990 1260 1020 1460 1040L1900 1130H560C760 1090 930 1020 930 940Z', '#d6b47c') + A.jalur('M620 1130C900 1090 1500 1080 2000 1130Z', '#c9a46a')
  g += [[30, 960, 190, 90], [240, 980, 130, 70], [720, 950, 130, 60], [2480, 960, 190, 100], [2350, 990, 120, 60], [-300, 960, 260, 120], [-800, 950, 300, 130], [2900, 950, 280, 130], [3400, 950, 300, 130]].map(([x, y, rx, ry]) => A.rimbun(x, y, rx, ry, DAUN, 36)).join('')
  g += pagar(660, 910, 1024, 96, 13) + pagar(1070, 1290, 1024, 96, 13)
  g += pohon() + balai() + kendang() + tiangPukul(625, 1092) + tiangPukul(796, 1074)
  // Rak keris & tombak
  g += A.kotak(1290, 962, 156, 12, '#7a3a26', 5) + A.kotak(1286, 952, 14, 104, '#7a3a26', 5) + A.kotak(1436, 952, 14, 104, '#7a3a26', 5) + [1322, 1352, 1382, 1412].map((x) => A.poli([[x - 6, 966], [x + 6, 966], [x, 1040]], '#c9ced0', 4) + A.jalur(`M${x - 12} 964q4 -30 18 -36l6 10q-8 8 -6 26Z`, '#8a5a32', 4)).join('')
  g += [1838, 1868, 1896].map((x, k) => A.kotak(x - 4, 870 + k * 10, 8, 200 - k * 10, '#7a4a2a', 3) + A.poli([[x, 812 + k * 24], [x + 11, 850 + k * 20], [x, 876 + k * 12], [x - 11, 850 + k * 20]], '#d8dedf', 4)).join('') + [1930, 1956, 1982].map((x) => A.kotak(x - 6, 840, 12, 232, BAMBU[0], 3)).join('') + A.kotak(1812, 1000, 190, 13, '#7a3a26', 5) + A.kotak(1808, 966, 14, 120, '#7a3a26', 5) + A.kotak(1994, 966, 14, 120, '#7a3a26', 5)
  g += dupa(1230, 1056) + dupa(1746, 1088) + nisan(496, 1136, 0.76) + nisan(2078, 1136, 0.76)
  g += A.jalur('M2180 1010H2238L2230 1076H2188Z', '#a8653a', 5) + A.lonjong(2209, 1010, 29, 8, '#5f3420', 4)
  // Umbul-umbul & bambu di kedua sisi
  g += A.umbul(76, 950, 580, 1, '#f5edda', '#e6d9bd') + A.umbul(2430, 970, 560, -1, '#f5edda', '#e6d9bd')
  const segar = ['#6f9a42', '#45702f', '#a5c662']
  for (const [x, h, m, w] of [[60, 2420, 40, 40], [130, 2420, 230, 44], [-60, 2420, 20, 44], [2470, 2420, -240, 46], [2520, 2420, -60, 42], [2610, 2420, 30, 46], [-190, 2420, -60, 42], [-520, 2420, 60, 44], [-900, 2420, -60, 44], [2760, 2420, 100, 44], [3100, 2420, -50, 44], [3500, 2420, 60, 44]]) g += batang(x, 1010, h, m, w, segar)
  g += [[60, 60], [240, 150], [360, 40], [-120, 160], [2360, 120], [2520, 60], [2200, 60], [2480, 330], [90, 330], [-500, 100], [-900, 120], [2900, 120], [3300, 100]].map(([x, y]) => daunBambu(x, y, 118, 9, '#3f6b33', 1.5) + daunBambu(x + 20, y + 50, 104, 7, '#7da548', 1.5)).join('')
  g += pagar(-1290, 176, 1176, 176) + pagar(2316, 3870, 1160, 176)
  g += [220, 420, 700, 940, 1500, 1900, 2150, 2280].map((x) => A.rumput(x, 1130, 40, '#6d8a3c')).join('')
  // Gelanggang papan kayu
  g += A.penuh(1120, 400, '#b08a58') + A.poli([[592, 1128], [1984, 1128], [2900, 1480], [-324, 1480]], '#b08f6c', 6)
  A.mulai(5)
  let papan = ''
  for (let k = 0; k < 9; k++) {
    const y = 1132 + 320 * (k / 9) ** 1.3
    const y2 = 1132 + 320 * ((k + 1) / 9) ** 1.3
    const [l, r] = [592 - (y - 1128) * 2.6, 1984 + (y - 1128) * 2.6]
    papan += `M${Math.round(l)} ${Math.round(y)}H${Math.round(r)}`
    for (let x = l + A.acak(60, 400); x < r; x += A.acak(380, 620)) {
      papan += `M${Math.round(x)} ${Math.round(y)}V${Math.round(y2)}`
      if (A.acak() < 0.6) g += A.kotak(x, y, Math.min(r - x, A.acak(200, 420)), y2 - y, A.acak() < 0.6 ? '#c8aa84' : '#987757', 0, 'opacity="0.5"')
    }
  }
  g += A.coret(papan, '#6d5138', 4, 0.7) + A.coret('M592 1128H1984L2900 1480M592 1128L-324 1480', A.GARIS, 22) + A.coret('M592 1128H1984L2900 1480M592 1128L-324 1480', '#7a4a2c', 12)
  g += tikar(190, 1150, 270, 62, -110) + tikar(2116, 1150, 260, 62, 110) + tikar(250, 1312, 690, 90, -120) + tikar(1640, 1312, 690, 90, 120) + A.jalur(A.helai(14, 1288, 1240, 1100, 110, 34), '#5f8a3c', 3)
  g += A.tepiDepan(1412, ['#a8713c', '#5f3f28', '#c9924f'], '#a8713c') + nisan(490, 1450, 1.3) + nisan(2050, 1450, 1.3) + pagar(-1290, 380, 1470, 200, 26) + pagar(2170, 3870, 1470, 200, 26)
  // Pijakan: panggung papan di atas tiang bambu. Tiangnya ikut memudar, papannya tidak.
  let papanAtas = ''
  for (const p of PLATFORMS) {
    const [x, y, w] = [p.x / A.SKALA, p.y / A.SKALA, p.w / A.SKALA]
    g += [44, w - 44].map((k) => batang(x + k, 1206, 1206 - y - 20, 0, 34, BAMBU)).join('')
    papanAtas += A.kotak(x - 12, y, w + 24, 40, '#b9813f', 12) + A.kotak(x - 8, y + 2, w + 16, 12, '#e0b46c') + A.coret(A.deret(6, (k) => `M${Math.round(x + ((k + 0.7) * w) / 6)} ${Math.round(y + 14)}v24`).join(''), A.GARIS, 4) + A.kotak(x + 24, y - 4, 40, 50, '#7a5a34', 5) + A.kotak(x + w - 64, y - 4, 40, 50, '#7a5a34', 5)
  }
  return A.berkas(pola, g + A.jarak('#c4dccb', 0.42) + papanAtas)
}
