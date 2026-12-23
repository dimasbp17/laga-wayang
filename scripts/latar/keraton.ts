/** Keraton Senja: candi bentar di depan gunung berapi, dua pendopo, gamelan, dan beringin tua. */
import * as A from './alat.ts'

const PIJAKAN = ['#7d6a64', '#54464a', '#c4ae90']
const BATU = ['#8a8078', '#5a5254', '#aca092']
const BENTAR = ['#77706e', '#4a4548', '#9b9188', '#b8613a']
const DAUN = ['#3f5a2e', '#5f7f38', '#8ba544', '#c9d06a']
const JAUH = ['#66774a', '#7f9256', '#9fae68', '#c4c784']
const KAYU = ['#8a4a2a', '#5a2c1c', '#d99a35']
const GENTENG: [string, string, string] = ['#a8502f', '#6d2c20', '#d47f4a']
const EMAS = '#e0a63a'

function pendopo(x: number, balik: boolean): string {
  // Digambar utuh supaya layar lebar tidak melihat potongannya
  let g = A.kotak(-560, 1040, 1010, 170, '#8d857c', 6) + A.kotak(-560, 1040, 1010, 26, '#b3a898', 5) + A.kotak(-560, 1186, 1010, 24, '#a29787', 5)
  g += [-470, -240, -10].map((p) => A.kotak(p, 1090, 190, 74, '#6b6460', 4, 'fill-opacity="0.6"') + A.coret(A.pilin(p + 50, 1127, 24, 1, 3) + A.pilin(p + 140, 1127, 24, -1, 0), '#b3a898', 4, 0.7)).join('')
  g += A.kotak(-500, 700, 890, 340, '#4a2a22', 0, 'opacity="0.35"')
  g += [-420, 74, 300].map((p) => A.tiang(p, 690, 1000, 40, KAYU, '#6e6866')).join('')
  g += A.kotak(-560, 640, 990, 76, '#5a2c1c', 6) + A.lisplang(-590, 470, 600, 40, '#6d3a22', EMAS)
  g += A.atap({ cx: -60, puncak: 236, cucuran: 610, rp: 150, rc: 640, warna: GENTENG, bubung: EMAS, baris: 15, ujung: 1.5, garis: 7 })
  g += [-300, 168, 408].map((p) => A.tiang(p, 640, 1020, 56, KAYU, '#79726f')).join('')
  // Lampu gantung
  g += A.pendar(280, 775, 130, 'lampu') + A.coret('M280 650V726', A.GARIS, 5) + A.jalur('M258 742L280 722L302 742L296 806H264Z', '#ffdf8e', 6) + A.jalur('M250 744H310L280 718ZM264 804H296L280 826Z', EMAS, 4)
  // Tangga di sisi arena
  g += [0, 1, 2, 3].map((k) => A.kotak(330, 1056 + k * 32, 96 + k * 24, 34, k % 2 ? '#8d857c' : '#aca092', 5)).join('') + A.jalur('M284 1070C330 1064 350 1110 410 1146V1204H284Z', '#998f84', 6) + A.coret(A.pilin(330, 1160, 24, 1, 3), '#5a5254', 4)
  return A.di(x, 0, 1, g, balik)
}

const gong = (x: number, y: number, r: number) => A.coret(`M${x - r * 0.4} ${y - r * 0.8}L${x - 4} ${y - r - 46}M${x + r * 0.4} ${y - r * 0.8}L${x + 4} ${y - r - 46}`, A.GARIS, 4) + A.lonjong(x, y, r, r, '#8e7a3c', 5) + A.lonjong(x, y, r * 0.72, r * 0.72, '#b79a4a', 3) + A.lonjong(x - r * 0.06, y - r * 0.06, r * 0.26, r * 0.26, '#dcc06a', 3)
function gamelan(): string {
  let g = A.kotak(262, 1030, 540, 74, '#8e2c28', 6) + A.jalur(`M262 1034${'q45 60 90 0'.repeat(6)}Z`, '#b9402f', 4) + A.coret(`M262 1040${'q45 60 90 0'.repeat(6)}`, EMAS, 5) + A.kotak(256, 1018, 552, 20, '#a83a2c', 5)
  g += [326, 612].map((x) => A.kotak(x - 11, 850, 22, 172, '#8e2c28', 5)).join('') + A.kotak(290, 848, 356, 20, '#a83a2c', 5)
  g += A.coret('M300 838Q340 800 380 836T460 836T540 836T640 836', A.GARIS, 20) + A.coret('M300 838Q340 800 380 836T460 836T540 836T640 836', EMAS, 11) + A.jalur('M440 836C430 800 462 786 470 770C478 786 510 800 500 836Z', EMAS, 5)
  g += gong(366, 946, 48) + gong(442, 930, 32) + gong(500, 930, 30) + gong(566, 930, 30)
  g += A.jalur('M430 980H580L560 1024H452Z', '#7a2f22', 5) + A.kotak(424, 970, 162, 14, EMAS, 4) + A.kotak(624, 974, 122, 50, '#7a2f22', 5) + A.kotak(634, 984, 102, 32, '#e6c878', 3) + A.coret(A.deret(6, (k) => `M${650 + k * 15} 984v32`).join(''), A.GARIS, 3)
  return g
}

function beringin(): string {
  const [pola, kain] = A.kainBatik('parang', [[1956, 730], [2214, 730], [2246, 944], [1932, 932]], 'M1954 770Q2080 850 2238 890M1936 890Q2080 850 2216 770', '#7a3a22', '#ecd6a8')
  const gelap = ['#24402a', '#365a30', '#54763a', '#8ea34c']
  const akar = 'M1602 280Q1596 400 1604 500M1770 310Q1756 460 1776 560M1832 320Q1850 520 1838 700M1916 400Q1908 520 1924 600M2300 330Q2290 420 2306 470M2380 330Q2390 430 2376 500'
  return `<defs>${pola}</defs>` + [[1900, 60, 420, 210], [2330, 60, 420, 260], [1500, 110, 260, 130], [2700, 80, 380, 260], [1620, 250, 190, 90]].map(([x, y, rx, ry]) => A.rimbun(x, y - 40, rx, ry, gelap, 48)).join('') +
    A.coret(akar, A.GARIS, 13) + A.coret(akar, '#7a5c40', 7) +
    A.kayu([
      [[[2090, 1010], [2084, 820], [2080, 620], [2070, 440], [2040, 250], [1990, 60]], 280, 90],
      [[[2060, 460], [1930, 340], [1760, 270], [1560, 190], [1410, 150]], 130, 16], [[[2100, 440], [2240, 300], [2420, 230], [2640, 160]], 130, 20], [[[2080, 360], [2170, 180], [2230, 20]], 110, 30], [[[1880, 320], [1800, 180], [1740, 60]], 50, 14],
      [[[2010, 930], [1900, 1000], [1760, 1050]], 110, 16], [[[2040, 940], [1960, 1040], [1840, 1108]], 90, 16], [[[2090, 950], [2080, 1040], [2030, 1118]], 90, 18], [[[2150, 940], [2230, 1030], [2350, 1090]], 110, 18], [[[2190, 920], [2300, 980], [2440, 1030]], 90, 14],
    ], '#7f5f43', '#4a3328', 10) + kain +
    [[1690, 40, 320, 130], [2090, 0, 330, 140], [2480, 20, 330, 150], [1390, 130, 190, 86], [1500, 250, 130, 60], [1800, 380, 130, 60]].map(([x, y, rx, ry]) => A.rimbun(x, y - 30, rx, ry, DAUN, 46)).join('')
}

export function keraton(): string {
  A.mulai(23)
  const pola = A.langit('langit', -1100, 760, [[0, '#54467f'], [0.5, '#7d6699'], [0.7, '#d08a80'], [0.84, '#f4a869'], [1, '#ffdf94']]) + A.dasarGelap(1420, '#2a1f28') +
    A.sorot('surya', '#fff0b0', 0.95) + A.sorot('api', '#ff9b3d', 0.5) + A.sorot('lampu', '#ffd77a', 0.55) + A.sorot('kabut', '#ffe9cc', 0.7) + A.gradasi('teduh', [[0, '#3a2430', 0.35], [1, '#3a2430', 0]])
  let g = A.penuh(A.ATAS, 2300, 'url(#langit)') + A.pendar(1290, 500, 760, 'surya')
  g += A.awan(200, 330, 900, 100, '#b9728a', 0.45) + A.awan(1400, 60, 900, 60, '#9a5f8a', 0.4) + A.awan(1500, 420, 700, 70, '#ffd28a', 0.45) + A.awan(-600, 420, 900, 120, '#c97f86', 0.4) + A.awan(3000, 420, 900, 120, '#c97f86', 0.4)
  const emas = ['#fbcf86', '#dd9268', '#b06a4e']
  g += A.mega(330, 160, 800, emas) + A.mega(760, 106, 420, ['#f8c987', '#dd9268', '#b06a4e'], false, 0.95) + A.mega(1130, 262, 460, emas, false, 0.95) + A.mega(-700, 200, 700, emas, true, 0.9) + A.mega(3000, 180, 700, emas, false, 0.9)
  g += A.gunung(1420, 540, 860, 1700, '#c79a80', '#a67a70', '#dcb48f', 70) + A.gunung(750, 298, 860, 1330, '#94697a', '#6d4a62', '#c98a6c', 78)
  g += A.coret('M1026 344q10 -8 16 4q6 -12 18 -4M996 370q8 -6 12 3q5 -9 13 -3M1066 368q8 -6 12 3q5 -9 13 -3M1302 398q12 -8 20 4q7 -14 22 -6M1350 426q8 -6 12 3q5 -9 13 -3', '#5a3a4a', 5)
  g += A.pendar(700, 640, 700, 'kabut', 110) + A.pendar(1500, 680, 700, 'kabut', 90)
  g += [[480, 600, 130, 110], [600, 690, 120, 90], [880, 740, 130, 90], [1660, 740, 130, 90], [1860, 760, 120, 90], [-500, 660, 260, 160], [-900, 620, 260, 180], [3000, 660, 280, 170], [3400, 640, 280, 180], [2500, 780, 160, 90], [60, 800, 160, 90]].map(([x, y, rx, ry]) => A.rimbun(x, y, rx, ry, JAUH, 34, 4)).join('') + A.hutan(830, 80, '#6f7f50', 1000)
  // Balai jauh
  for (const x of [650, 1900]) g += A.kotak(x - 150, 800, 300, 100, '#7a4a38', 4) + A.atap({ cx: x, puncak: 690, cucuran: 810, rp: 50, rc: 190, warna: ['#a86546', '#7d4436', '#c98a60'], bubung: '#8a4c38', baris: 7, ujung: 0.5, garis: 4 })
  g += A.kotak(1160, 850, 256, 170, '#8a5a40', 4) + A.kotak(1246, 890, 84, 120, '#4a2a24', 4) + [1180, 1226, 1350, 1396].map((x) => A.kotak(x - 7, 846, 14, 160, '#a8703f', 3)).join('')
  g += A.atap({ cx: 1288, puncak: 712, cucuran: 856, rp: 46, rc: 170, warna: ['#b9683f', '#8a4630', '#dd9a62'], bubung: '#c98a45', baris: 9, ujung: 0.55, garis: 4 })
  g += A.tembok(A.KIRI, 960, 896, 150, ['#a08373', '#76594f', '#bda38c']) + A.tembok(1620, A.KANAN, 896, 150, ['#a08373', '#76594f', '#bda38c'])
  g += A.penuh(1040, 160, '#7f8f45') + A.pendar(1288, 1100, 900, 'surya', 90)
  g += A.umbul(780, 1010, 500, -1, '#fbf3e4', '#e0953a') + A.umbul(790, 1020, 560, 1, '#fbf3e4', '#c5372c') + A.umbul(1796, 1010, 560, -1, '#fbf3e4', '#c5372c') + A.umbul(1786, 1010, 500, 1, '#fbf3e4', '#e0953a')
  g += gamelan() + beringin()
  g += A.di(1168, 1070, 1, A.bentar(690, BENTAR), true) + A.di(1410, 1070, 1, A.bentar(690, BENTAR))
  for (let k = 0; k < 3; k++) g += A.kotak(1150 - k * 12, 1010 + k * 22, 276 + k * 24, 24, k % 2 ? '#a89a86' : '#c4b498', 5)
  g += A.lantai({ y0: 1076, y1: 1450, baris: 9, petak: 330, vy: 620, isi: '#a3907c', terang: '#c9b293', gelap: '#7d6c66', garis: '#4a3b3c', selang: true })
  g += A.jalur('M520 1076H1130L960 1186H560L700 1140H520ZM2056 1076H1446L1616 1186H2016L1876 1140H2056Z', '#8b9a48', 6) + A.jalur('M1130 1076L960 1186H1060L1170 1076ZM1446 1076L1616 1186H1516L1406 1076Z', '#b3a088', 5)
  g += [600, 740, 1000, 1600, 1800, 1960].map((x) => A.rumput(x, 1130, 34, '#5f7a34')).join('')
  g += A.arca(1092, 1074, 0.88, BATU) + A.arca(1486, 1074, 0.88, BATU) + A.anglo(1000, 1160, 1.02, BATU) + A.anglo(1576, 1160, 1.02, BATU)
  // Jalur ukir di lantai
  const ukir = (x: number, balik: boolean) => A.di(x, 0, 1, A.jalur('M-2700 1276H958L930 1336H-2700Z', '#8a7a6c', 5) + A.coret(A.deret(24, (k) => `M${860 - k * 150} 1306q-37 -34 -75 0q-37 34 -75 0q37 -34 75 0q37 34 75 0`).join(''), '#c4b096', 5, 0.75), balik)
  g += ukir(0, false) + ukir(2576, true)
  g += pendopo(-20, false) + pendopo(2596, true)
  g += A.penuh(1200, 60, 'url(#teduh)') + A.pijakanBatu('badan', PIJAKAN) + A.jarak('#cdb3bd', 0.34) + A.tepiDepan(1412, ['#a3937f', '#6d5f5a', '#c4b298'], '#a3937f')
  return A.berkas(pola, g + A.pijakanBatu('atas', PIJAKAN, '#8b9a48'))
}
