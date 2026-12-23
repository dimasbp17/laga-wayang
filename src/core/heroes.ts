/** Data pahlawan: sifat, jurus, dan kotak serangan. Satuan waktu = frame (60 per detik). */
export type HeroId = 'gatotkaca' | 'arjuna' | 'bima' | 'hanoman' | 'rahwana' | 'karna'
export type MoveId = 'light1' | 'light2' | 'light3' | 'air' | 'skill' | 'skill2' | 'ulti'
export type SkillId = 'skill' | 'skill2'
export type ShotKind = 'sarotama' | 'pasopati' | 'wave' | 'surya' | 'kunta' | 'muka'

export interface Hit {
  from: number
  to: number
  /** Kotak serangan relatif terhadap kaki; x ke arah hadap */
  x: number
  y: number
  w: number
  h: number
  dmg: number
  stun: number
  /** Dorongan mendatar & ke atas */
  kb: [number, number]
  /** Menjatuhkan lawan */
  knock?: boolean
  /** Bagian damage yang menembus tangkisan (0–1); 1 = tangkisan tidak berguna */
  pierce?: number
  /** Membakar lawan selama sekian frame */
  burn?: number
  /** Mengenai berulang setiap sekian frame */
  every?: number
}

/** Efek berjangka pada pemakainya. Satu petarung hanya punya satu efek pada satu waktu. */
export interface Buff {
  id: 'otot' | 'hilang' | 'raksasa' | 'bandung' | 'pancasona' | 'zirah'
  /** Frame jurus saat efek mulai */
  at: number
  /** Lama efek (frame) */
  dur: number
  /** Pengali damage yang diterima */
  taken?: number
  /** Tidak bisa terpental atau dijatuhkan */
  sturdy?: boolean
  /** Pengali damage yang diberikan */
  power?: number
  /** Pengali ukuran badan sekaligus jangkauan */
  size?: number
  /** Pengali kecepatan jalan */
  pace?: number
  /** Tidak terlihat; angkanya pengali damage serangan pertama, yang sekaligus mengakhiri efek */
  hidden?: number
  /** Bangkit dengan sebagian darah (0–1) kalau tumbang selama efek */
  revive?: number
}

export interface Move {
  name: string
  dur: number
  hits: Hit[]
  /** Gerakan paksa selama rentang frame. `float` = tanpa gravitasi */
  motion?: { from: number; to: number; vx?: number; vy?: number; float?: boolean }[]
  /** Tidak terhenti saat terkena serangan */
  armor?: [number, number]
  /** Tidak bisa terkena serangan */
  inv?: [number, number]
  shots?: { at: number; kind: ShotKind }[]
  /** Menukik ke lawan mulai frame `at`; begitu mendarat, gerakan lanjut dari frame `land`. `slam` = tanah berguncang */
  dive?: { at: number; land: number; speed: number; slam?: boolean }
  buff?: Buff
  /** Hanya bisa dipakai sekali per ronde */
  once?: boolean
  groundOnly?: boolean
}

export interface Hero {
  id: HeroId
  name: string
  title: string
  /** Kelebihan khas, tampil di layar pilih */
  trait: string
  color: string
  hp: number
  speed: number
  jump: number
  /** Loncatan tambahan di udara */
  airJumps: number
  /** Bisa melayang dengan menahan tombol loncat */
  glide?: boolean
  w: number
  h: number
  /** Jeda tiap skill (frame) */
  cooldown: Record<SkillId, number>
  moves: Record<MoveId, Move>
  /** Jarak pakai untuk lawan komputer. `ultiBelow`: simpan pamungkas sampai darah tinggal sekian (0–1) */
  ai: { light: number; skill: [number, number]; skill2: [number, number]; ulti: [number, number]; keep: number; ultiBelow?: number }
  /** Nilai 1–5 untuk layar pilih */
  stats: { kuat: number; cepat: number; tahan: number }
}

/** Tiga pukulan beruntun + pukulan udara. `slow` memperpanjang tiap gerakan. */
function lights(dmg: number, reach: number, slow = 0): Pick<Record<MoveId, Move>, 'light1' | 'light2' | 'light3' | 'air'> {
  const box = { x: 0, w: reach, y: -92, h: 62 }
  return {
    light1: { name: 'Pukul', dur: 20 + slow, hits: [{ ...box, from: 6 + slow / 2, to: 10 + slow / 2, dmg, stun: 18 + slow, kb: [2.5, 0] }] },
    light2: { name: 'Pukul', dur: 20 + slow, hits: [{ ...box, from: 6 + slow / 2, to: 10 + slow / 2, dmg, stun: 19 + slow, kb: [2.5, 0] }] },
    light3: { name: 'Pukul', dur: 32 + slow, hits: [{ ...box, w: reach + 8, from: 10 + slow / 2, to: 15 + slow / 2, dmg: Math.round(dmg * 1.7), stun: 26, kb: [8, -6], knock: true }] },
    air: { name: 'Pukul', dur: 24, hits: [{ x: -6, w: reach + 8, y: -80, h: 86, from: 5, to: 16, dmg: dmg + 1, stun: 20, kb: [4, -2] }] },
  }
}

/** Jurus yang memberi efek pada diri sendiri: singkat untuk skill, lebih megah untuk pamungkas */
const cast = (name: string, buff: Omit<Buff, 'at'>): Move => ({ name, dur: 24, hits: [], buff: { at: 10, ...buff } })
const castUlti = (name: string, buff: Omit<Buff, 'at'>): Move => ({ name, dur: 40, hits: [], inv: [0, 24], motion: [{ from: 0, to: 24, vx: 0 }], buff: { at: 22, ...buff } })

export const HEROES: Record<HeroId, Hero> = {
  gatotkaca: {
    id: 'gatotkaca', name: 'Gatotkaca', title: 'Otot kawat, tulang besi', color: '#E8A020',
    trait: 'Bisa melayang: tahan loncat di udara',
    hp: 180, speed: 4.7, jump: 13.6, airJumps: 0, glide: true, w: 46, h: 104, cooldown: { skill: 330, skill2: 765 },
    moves: {
      ...lights(4, 67, 2),
      skill: {
        name: 'Kutang Antakusuma', dur: 86, inv: [0, 14], dive: { at: 26, land: 60, speed: 21, slam: true },
        motion: [{ from: 0, to: 25, vx: 0, vy: -11, float: true }],
        hits: [{ from: 60, to: 65, x: -90, w: 180, y: -110, h: 125, dmg: 14, stun: 32, kb: [9, -8], knock: true }],
      },
      skill2: cast('Otot Kawat Balung Wesi', { id: 'otot', dur: 180, taken: 0.6, sturdy: true }),
      ulti: {
        name: 'Brajamusti', dur: 50, armor: [4, 22],
        motion: [{ from: 0, to: 11, vx: 0 }, { from: 12, to: 21, vx: 11, vy: 0, float: true }],
        hits: [{ from: 12, to: 22, x: -5, w: 78, y: -92, h: 66, dmg: 43, stun: 36, kb: [15, -8], knock: true }],
      },
    },
    ai: { light: 63, skill: [60, 420], skill2: [0, 220], ulti: [40, 150], keep: 0 },
    stats: { kuat: 4, cepat: 3, tahan: 4 },
  },
  arjuna: {
    id: 'arjuna', name: 'Arjuna', title: 'Pemanah tanpa tanding', color: '#3B82E0',
    trait: 'Menyerang dari jauh, panahnya membidik',
    hp: 153, speed: 5, jump: 13.8, airJumps: 0, w: 40, h: 102, cooldown: { skill: 180, skill2: 440 },
    moves: {
      ...lights(5, 62, 2),
      skill: { name: 'Gandiwa', dur: 46, hits: [], shots: [13, 21, 29].map((at) => ({ at, kind: 'sarotama' as const })) },
      skill2: cast('Panglimunan', { id: 'hilang', dur: 90, hidden: 1.6 }),
      ulti: { name: 'Pasopati', dur: 62, hits: [], inv: [0, 26], motion: [{ from: 0, to: 40, vx: 0, vy: 0, float: true }], shots: [{ at: 30, kind: 'pasopati' }] },
    },
    ai: { light: 58, skill: [130, 700], skill2: [60, 420], ulti: [90, 800], keep: 250 },
    stats: { kuat: 3, cepat: 4, tahan: 2 },
  },
  bima: {
    id: 'bima', name: 'Bima', title: 'Kesatria Pandawa terkuat', color: '#3A3A46',
    trait: 'Pancanaka menembus separuh tangkisan',
    hp: 203, speed: 3.65, jump: 12.8, airJumps: 0, w: 56, h: 118, cooldown: { skill: 165, skill2: 285 },
    moves: {
      ...lights(6, 62, 8),
      skill: {
        name: 'Kuku Pancanaka', dur: 44,
        motion: [{ from: 0, to: 12, vx: 0 }, { from: 13, to: 21, vx: 10 }],
        hits: [{ from: 13, to: 23, x: 0, w: 82, y: -100, h: 62, dmg: 20, stun: 34, kb: [7, -4], knock: true, pierce: 0.5 }],
      },
      skill2: {
        name: 'Gada Rujakpala', dur: 74, armor: [0, 40], groundOnly: true,
        motion: [{ from: 0, to: 7, vx: 0 }, { from: 8, to: 8, vy: -8.6 }],
        hits: [{ from: 36, to: 41, x: -40, w: 150, y: -120, h: 130, dmg: 7, stun: 34, kb: [6, -9], knock: true }],
        shots: [{ at: 36, kind: 'wave' }],
      },
      ulti: castUlti('Bandung Bandawasa', { id: 'bandung', dur: 360, power: 1.5 }),
    },
    ai: { light: 58, skill: [50, 160], skill2: [0, 230], ulti: [0, 260], keep: 0 },
    stats: { kuat: 5, cepat: 2, tahan: 5 },
  },
  hanoman: {
    id: 'hanoman', name: 'Hanoman', title: 'Kera putih putra angin', color: '#D94A4A',
    trait: 'Paling lincah, bisa loncat dua kali',
    hp: 169, speed: 5.8, jump: 13.8, airJumps: 1, w: 42, h: 98, cooldown: { skill: 295, skill2: 265 },
    moves: {
      ...lights(5, 70, 2),
      // Loncat tinggi, lalu tendangan menukik ke lawan
      skill: {
        name: 'Lompatan Bayu', dur: 58, dive: { at: 18, land: 42, speed: 19 },
        motion: [{ from: 0, to: 3, vx: 0 }, { from: 4, to: 17, vx: 2.5, vy: -11.5, float: true }],
        hits: [{ from: 18, to: 44, x: -24, w: 78, y: -80, h: 88, dmg: 13, stun: 28, kb: [8, -6], knock: true }],
      },
      skill2: {
        name: 'Hanoman Obong', dur: 46, armor: [10, 24], motion: [{ from: 0, to: 34, vx: 0 }],
        hits: [
          { from: 12, to: 19, x: -82, w: 164, y: -110, h: 116, dmg: 4, stun: 16, kb: [1.5, -1], burn: 180 },
          { from: 24, to: 31, x: -88, w: 176, y: -115, h: 121, dmg: 6, stun: 28, kb: [8, -7], knock: true, burn: 180 },
        ],
      },
      ulti: castUlti('Triwikrama', { id: 'raksasa', dur: 360, power: 1.4, size: 1.4, pace: 0.6 }),
    },
    ai: { light: 66, skill: [70, 330], skill2: [0, 85], ulti: [0, 260], keep: 0 },
    stats: { kuat: 3, cepat: 5, tahan: 3 },
  },
  rahwana: {
    id: 'rahwana', name: 'Rahwana', title: 'Raja raksasa Alengka', color: '#8A3FC0',
    trait: 'Pancasona: bangkit lagi kalau tumbang',
    hp: 176, speed: 3.65, jump: 12.8, airJumps: 0, w: 56, h: 118, cooldown: { skill: 285, skill2: 595 },
    moves: {
      ...lights(5, 76, 8),
      skill: {
        name: 'Pedang Candrasa', dur: 60,
        motion: [{ from: 0, to: 10, vx: 0 }, { from: 11, to: 17, vx: 8 }, { from: 25, to: 31, vx: 8 }],
        hits: [
          { from: 12, to: 17, x: -5, w: 108, y: -125, h: 115, dmg: 4, stun: 24, kb: [3, 0] },
          { from: 27, to: 33, x: -5, w: 112, y: -140, h: 125, dmg: 7, stun: 30, kb: [8, -8], knock: true },
        ],
      },
      // Sepuluh wajah melesat satu per satu dan membelok ke arah lawan
      skill2: {
        name: 'Dasamuka', dur: 98, hits: [], armor: [20, 80], motion: [{ from: 0, to: 80, vx: 0, vy: 0, float: true }],
        shots: Array.from({ length: 10 }, (_, n) => ({ at: 30 + n * 5, kind: 'muka' as const })),
      },
      ulti: { ...castUlti('Pancasona', { id: 'pancasona', dur: 480, revive: 0.3 }), once: true },
    },
    ai: { light: 72, skill: [50, 190], skill2: [90, 330], ulti: [0, 900], keep: 0, ultiBelow: 0.24 },
    stats: { kuat: 5, cepat: 2, tahan: 4 },
  },
  karna: {
    id: 'karna', name: 'Karna', title: 'Putra Dewa Surya', color: '#F2722B',
    trait: 'Kunta: satu tembakan maut tiap ronde',
    hp: 158, speed: 4.5, jump: 13.2, airJumps: 0, w: 44, h: 104, cooldown: { skill: 190, skill2: 415 },
    moves: {
      ...lights(5, 62, 4),
      skill: { name: 'Panah Surya', dur: 38, hits: [], shots: [{ at: 17, kind: 'surya' }] },
      skill2: cast('Baju Zirah', { id: 'zirah', dur: 180, taken: 0.5 }),
      // Satu tembakan maut: membidik satu detik tanpa kebal, batal kalau terkena serangan
      ulti: { name: 'Kunta Wijayadanu', dur: 98, hits: [], once: true, motion: [{ from: 0, to: 70, vx: 0, vy: 0, float: true }], shots: [{ at: 60, kind: 'kunta' }] },
    },
    ai: { light: 58, skill: [120, 700], skill2: [0, 330], ulti: [330, 900], keep: 230 },
    stats: { kuat: 4, cepat: 3, tahan: 3 },
  },
}

export const HERO_LIST = Object.values(HEROES)
