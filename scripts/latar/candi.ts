/** Candi Malam: kompleks candi di hutan, bulan sabit, gapura berpenjaga, dan dua pohon besar berselimut batik. */
import * as A from './alat.ts'

const PIJAKAN = ['#5d5a5c', '#3c3b45', '#a0967f']
const BATU = ['#6f6a62', '#3f3d44', '#938b7c']
const JAUH = ['#4b4c6b', '#2f3152', '#6a6c8d']
const DAUN = ['#17402f', '#255a3a', '#3d7a42', '#79b356']
const AWAN = ['#6a74b8', '#454c92', '#a9b4ea']

/** Gapura paduraksa berpintu, tengah di x */
function gapura(x: number, y: number): string {
  const [isi, gelap, terang] = BATU
  const kotak2 = (w: number, a: number, h: number) => A.kotak(x - w, y - a, w * 2, h, isi, 6) + A.kotak(x - w, y - a, w * 0.3, h, terang, 0, 'opacity="0.35"') + A.kotak(x + w * 0.45, y - a, w * 0.55, h, gelap, 0, 'opacity="0.45"')
  const pelipit = (w: number, a: number) => A.kotak(x - w, y - a, w * 2, 20, terang, 5) + A.kotak(x - w + 8, y - a + 20, w * 2 - 16, 10, gelap, 3)
  let out = ''
  // Sayap kiri-kanan, makin rendah ke luar
  for (const [w, a] of [[290, 290], [222, 420]]) {
    out += kotak2(w, a, a) + pelipit(w + 16, a + 14) + [1, -1].map((m) => A.ukel(x + m * (w - 6), y - a - 10, 1.05, isi, m < 0)).join('')
    out += [1, -1].map((m) => A.kotak(x + m * (w - 34) - 22, y - a + 60, 44, a * 0.42, gelap, 4, 'fill-opacity="0.5"')).join('')
  }
  out += kotak2(150, 500, 500) + pelipit(196, 512)
  // Atap bertingkat dengan antefiks
  let a = 512
  for (const [w, h] of [[168, 78], [136, 72], [106, 64], [76, 56]]) {
    out += kotak2(w, a + h, h) + [1, -1].map((m) => A.ukel(x + m * (w - 4), y - a - h + 26, 0.62 + w / 340, isi, m < 0)).join('')
    out += A.jalur(`M${x - 22} ${y - a - 6}V${y - a - h * 0.5}Q${x} ${y - a - h * 0.86} ${x + 22} ${y - a - h * 0.5}V${y - a - 6}Z`, '#191722', 4) + pelipit(w + 16, a + h + 10)
    out += [-0.8, -0.27, 0.27, 0.8].map((k) => A.poli([[x + k * w - 17, y - a - h + 12], [x + k * w - 17, y - a - h - 14], [x + k * w, y - a - h - 32], [x + k * w + 17, y - a - h - 14], [x + k * w + 17, y - a - h + 12]], terang, 4)).join('')
    a += h
  }
  out += A.di(x, y - a - 6, 1.05, A.jalur('M-44 0C-52 -44 -30 -72 0 -78C30 -72 52 -44 44 0Z', isi, 6) + A.coret(A.pilin(-16, -34, 16, 1, 3) + A.pilin(16, -34, 16, -1, 0), terang, 4) + A.jalur('M-16 -76L-10 -112Q-10 -128 0 -146Q10 -128 10 -112L16 -76Z', terang, 5))
  // Pintu & kepala kala
  out += A.kotak(x - 92, y - 350, 184, 350, terang, 6) + A.kotak(x - 62, y - 324, 124, 324, '#1b3554', 6) + A.kotak(x - 62, y - 324, 34, 324, '#4a3a34') + A.pendar(x + 10, y - 120, 120, 'kabut') + A.kotak(x - 62, y - 324, 124, 26, '#5b3423', 4)
  out += A.jalur(`M${x - 124} ${y - 306}C${x - 150} ${y - 380} ${x - 96} ${y - 400} ${x - 74} ${y - 408}C${x - 50} ${y - 450} ${x - 20} ${y - 450} ${x} ${y - 482}C${x + 20} ${y - 450} ${x + 50} ${y - 450} ${x + 74} ${y - 408}C${x + 96} ${y - 400} ${x + 150} ${y - 380} ${x + 124} ${y - 306}C${x + 92} ${y - 318} ${x + 76} ${y - 344} ${x + 50} ${y - 346}H${x - 50}C${x - 76} ${y - 344} ${x - 92} ${y - 318} ${x - 124} ${y - 306}Z`, terang, 6)
  out += A.coret(A.pilin(x - 92, y - 356, 24, 1, 3) + A.pilin(x + 92, y - 356, 24, -1, 0) + `M${x - 32} ${y - 368}Q${x} ${y - 350} ${x + 32} ${y - 368}M${x - 34} ${y - 414}q18 -14 28 2M${x + 34} ${y - 414}q-18 -14 -28 2`, A.GARIS, 5) + A.lonjong(x - 20, y - 396, 11, 9, '#f0e2c0', 4) + A.lonjong(x + 20, y - 396, 11, 9, '#f0e2c0', 4) + A.lonjong(x, y - 382, 10, 7, isi, 3)
  // Tangga
  for (let k = 0; k < 4; k++) out += A.kotak(x - 84 - k * 8, y - 76 + k * 22, 168 + k * 16, 24, k % 2 ? isi : terang, 5)
  return out
}

function pohon(x: number, balik: boolean): string {
  const m = balik ? -1 : 1
  const X = (v: number) => x + m * v
  const [pola, kain] = A.kainBatik(balik ? 'batik2' : 'batik1', [[X(-118), 556], [X(92), 572], [X(100), 716], [X(-128), 734]], `M${X(-120)} 640L${X(96)} 690M${X(-126)} 700Q${X(-10)} 640 ${X(94)} 600`, '#6b2f22', '#e3cda6')
  return `<defs>${pola}</defs>` +
    [[-250, 40, 330, 210], [80, -10, 380, 190], [440, 60, 300, 150], [-420, 120, 260, 210], [330, 250, 150, 84]].map(([a, b, rx, ry]) => A.rimbun(X(a), b - 60, rx, ry, DAUN, 46)).join('') +
    A.kayu([
      [[[X(-10), 1010], [X(-16), 760], [X(-20), 540], [X(10), 330], [X(-30), 90], [X(-60), -80]], 250, 90],
      [[[X(20), 420], [X(130), 270], [X(300), 190], [X(560), 90]], 120, 20], [[[X(-40), 420], [X(-160), 280], [X(-290), 200]], 90, 20], [[[X(20), 300], [X(110), 120], [X(160), -40]], 80, 24],
      [[[X(-70), 860], [X(-190), 960], [X(-330), 1030]], 120, 20], [[[X(50), 860], [X(170), 960], [X(330), 1030]], 120, 18], [[[X(0), 900], [X(50), 990], [X(110), 1064]], 90, 20], [[[X(-40), 900], [X(-70), 1000], [X(-100), 1064]], 90, 20], [[[X(80), 900], [X(220), 930], [X(400), 1000]], 70, 14],
    ], '#6a5138', '#38291f') + kain +
    [[-60, -30, 220, 110], [190, -20, 230, 110], [450, 20, 200, 84]].map(([a, b, rx, ry]) => A.rimbun(X(a), b - 40, rx, ry, ['#1d4a34', '#2f6b40', '#4c8a48', '#8cc463'], 42)).join('') +
    A.coret(`M${X(150)} 260Q${X(170)} 420 ${X(100)} 520M${X(210)} 230Q${X(220)} 470 ${X(20)} 560M${X(300)} 200Q${X(290)} 380 ${X(330)} 480`, A.GARIS, 13) + A.coret(`M${X(150)} 260Q${X(170)} 420 ${X(100)} 520M${X(210)} 230Q${X(220)} 470 ${X(20)} 560M${X(300)} 200Q${X(290)} 380 ${X(330)} 480`, '#5d7a3c', 7)
}

export function candi(): string {
  A.mulai(11)
  const pola = A.langit('langit', -1100, 860, [[0, '#0f1033'], [0.55, '#1f2059'], [0.8, '#43358c'], [0.95, '#8a56a8'], [1, '#b06fae']]) + A.dasarGelap(1420, '#14141f') +
    A.sorot('bulan', '#cfeaff', 0.8) + A.sorot('api', '#ff9b3d', 0.55) + A.sorot('lampu', '#ffc861', 0.5) + A.sorot('kabut', '#a9c9dc', 0.42)
  let g = A.penuh(A.ATAS, 2400, 'url(#langit)')
  g += A.jalur(A.deret(90, () => { const [x, y, r] = [A.acak(A.KIRI, A.KANAN), A.acak(-1200, 380), A.acak(1.5, 4)]; return `M${(x - r).toFixed(0)} ${y.toFixed(0)}a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(r * 2).toFixed(1)} 0a${r.toFixed(1)} ${r.toFixed(1)} 0 1 0 ${(-r * 2).toFixed(1)} 0` }).join(''), '#e8ecff', 0, A.GARIS, 'opacity="0.8"')
  g += A.pendar(1085, 228, 260, 'bulan') + A.jalur('M1092 172C1040 176 1022 212 1030 244C1042 290 1104 300 1138 246C1106 266 1068 246 1066 214C1066 196 1076 180 1092 172Z', '#e4f6f4', 4, '#9cc4d8')
  g += A.awan(1500, 420, 1500, 90, '#6a5bb0', 0.35) + A.awan(300, 330, 1100, 100, '#4a4aa0', 0.4)
  g += A.mega(930, 380, 620, AWAN, false, 0.85) + A.mega(1570, 230, 690, AWAN, false, 0.9) + A.mega(-560, 300, 620, AWAN, true, 0.7) + A.mega(3100, 330, 620, AWAN, false, 0.7)
  g += A.gunung(1090, 520, 900, 900, '#3a3a72', '#2a2a5a', '#4b4b88', 40) + A.gunung(1400, 424, 900, 1300, '#34386a', '#242852', '#474d86', 56)
  g += A.hutan(690, 120, '#24485a', 1000) + A.prambanan(1212, 812, 300, 76, JAUH, 3) + A.hutan(770, 90, '#1d3f4c', 1000, 0, 900, 1700)
  g += A.prambanan(512, 830, 410, 104, JAUH) + A.penuh(740, 300, 'none') + A.hutan(800, 80, '#1b3b45', 1000, 0, A.KIRI, 460) + A.hutan(780, 90, '#1b3b45', 1000, 0, 2040, A.KANAN)
  g += A.penuh(900, 260, '#2c4a35') + A.pendar(980, 900, 700, 'kabut', 110)
  g += A.prambanan(850, 916, 660, 170, ['#56566a', '#33334c', '#7c7b8c'], 5)
  g += A.pendar(700, 930, 600, 'kabut', 90) + A.pendar(1300, 880, 500, 'kabut', 80)
  g += A.tembok(A.KIRI, 720, 820, 180, BATU) + A.pilar(756, 996, 96, 220, BATU) + A.tembok(1200, 1560, 826, 176, BATU) + A.tembok(1980, A.KANAN, 826, 176, BATU) + A.pilar(1200, 996, 96, 220, BATU)
  // Halaman rumput & jalan tanah
  g += A.penuh(990, 180, '#35573a') + A.jalur('M820 990C900 1000 1100 1000 1140 990C1250 1020 1300 1060 1700 1010L1830 1010L1720 1180H820C900 1100 900 1040 820 990Z', '#7c6a4c') + A.jalur('M1640 1016H1880L1760 1180H1500Z', '#8d8168', 4)
  g += gapura(1764, 1020) + A.arca(1626, 1030, 0.86, BATU) + A.arca(1902, 1030, 0.86, BATU)
  g += A.anglo(1080, 1064, 1, BATU) + A.anglo(1500, 1064, 1, BATU)
  g += pohon(238, false) + pohon(2408, true)
  g += A.talas(430, 1010, 130, '#2f6b45', '#1b4030') + A.talas(2190, 1010, 130, '#2f6b45', '#1b4030') + A.talas(-60, 1040, 170, '#28603f', '#1b4030') + A.talas(2700, 1040, 170, '#28603f', '#1b4030')
  g += A.lentera(392, 1090, 1.05, BATU) + A.lentera(2214, 1090, 1.05, BATU)
  g += [500, 700, 860, 1090, 1260, 1500, 2060, 2260, -300, -700, 2900, 3300].map((x) => A.rumput(x, 1084, A.acak(40, 66), A.acak() < 0.5 ? '#4f8a4a' : '#3b6f42')).join('')
  g += A.lantai({ y0: 1112, y1: 1400, baris: 6, petak: 236, isi: '#8b8371', terang: '#b0a68c', gelap: '#5f5b58', garis: '#2d2b31' })
  g += A.balok(A.KIRI, 960, 1062, 26, 34, BATU) + A.balok(1620, A.KANAN, 1062, 26, 34, BATU) + A.balok(850, 962, 1050, 30, 44, BATU, [112, 112]) + A.balok(1616, 1728, 1050, 30, 44, BATU, [112, 112])
  g += A.pendar(300, 1130, 620, 'kabut', 90) + A.pendar(2350, 1130, 620, 'kabut', 90) + A.pendar(1080, 1180, 330, 'api', 70) + A.pendar(1500, 1180, 330, 'api', 70)
  g += A.pijakanBatu('badan', PIJAKAN) + A.jarak('#4a5f96', 0.32) + A.tepiDepan(1380, BATU, '#8d8778') + [120, 560, 1010, 1660, 2050, 2480].map((x) => A.rumput(x, 1392, 46, '#4f8a4a')).join('')
  return A.berkas(pola, g + A.pijakanBatu('atas', PIJAKAN, '#5a8f4c'))
}
