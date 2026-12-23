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
  /** Menembus tangkisan */
  pierce?: boolean
  /** Mengenai berulang setiap sekian frame */
  every?: number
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
  /** Terbang lalu menukik ke lawan mulai frame ini */
  dive?: number
  /** Bisa dikendalikan sambil menyerang (kecepatan) */
  steer?: number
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
  /** Baju zirah: pengali damage yang diterima (0.8 = berkurang 20%) */
  shield?: number
  /** Bangkit sekali per laga dengan sebagian darah (0–1) */
  revive?: { name: string; hp: number }
  w: number
  h: number
  /** Jeda tiap skill (frame) */
  cooldown: Record<SkillId, number>
  moves: Record<MoveId, Move>
  /** Jarak pakai untuk lawan komputer */
  ai: { light: number; skill: [number, number]; skill2: [number, number]; ulti: [number, number]; keep: number }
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

/** Pengisi slot skill 2 sampai jurus aslinya dibuat */
const SEMENTARA: Move = { name: 'Jurus 2', dur: 36, hits: [{ from: 10, to: 15, x: 0, w: 90, y: -92, h: 62, dmg: 8, stun: 26, kb: [8, -6], knock: true }] }

export const HEROES: Record<HeroId, Hero> = {
  gatotkaca: {
    id: 'gatotkaca', name: 'Gatotkaca', title: 'Otot kawat, tulang besi', color: '#E8A020',
    trait: 'Bisa melayang: tahan loncat di udara',
    hp: 202, speed: 4.7, jump: 13.6, airJumps: 0, glide: true, w: 46, h: 104, cooldown: { skill: 230, skill2: 300 },
    moves: {
      ...lights(6, 70),
      skill: {
        name: 'Brajamusti', dur: 42, armor: [4, 24],
        motion: [{ from: 0, to: 9, vx: 0 }, { from: 10, to: 23, vx: 13, vy: 0, float: true }],
        hits: [{ from: 10, to: 24, x: -5, w: 74, y: -90, h: 60, dmg: 16, stun: 28, kb: [10, -5], knock: true }],
      },
      skill2: SEMENTARA,
      ulti: {
        name: 'Sambaran Angkasa', dur: 86, inv: [0, 26], dive: 26,
        motion: [{ from: 0, to: 25, vx: 0, vy: -11, float: true }],
        // Hantaman saat mendarat (frame 60+, lihat logic.ts)
        hits: [{ from: 60, to: 65, x: -105, w: 210, y: -110, h: 125, dmg: 32, stun: 34, kb: [10, -9], knock: true }],
      },
    },
    ai: { light: 66, skill: [70, 230], skill2: [0, 90], ulti: [0, 420], keep: 0 },
    stats: { kuat: 4, cepat: 3, tahan: 4 },
  },
  arjuna: {
    id: 'arjuna', name: 'Arjuna', title: 'Pemanah tanpa tanding', color: '#3B82E0',
    trait: 'Menyerang dari jauh, panahnya membidik',
    hp: 184, speed: 5, jump: 13.8, airJumps: 0, w: 40, h: 102, cooldown: { skill: 105, skill2: 300 },
    moves: {
      ...lights(5, 64),
      skill: { name: 'Panah Sarotama', dur: 32, hits: [], shots: [{ at: 13, kind: 'sarotama' }] },
      skill2: SEMENTARA,
      ulti: { name: 'Panah Pasopati', dur: 62, hits: [], inv: [0, 26], motion: [{ from: 0, to: 40, vx: 0, vy: 0, float: true }], shots: [{ at: 30, kind: 'pasopati' }] },
    },
    ai: { light: 60, skill: [130, 700], skill2: [0, 90], ulti: [90, 800], keep: 250 },
    stats: { kuat: 3, cepat: 4, tahan: 2 },
  },
  bima: {
    id: 'bima', name: 'Bima', title: 'Kesatria Pandawa terkuat', color: '#3A3A46',
    trait: 'Pancanaka menembus tangkisan',
    hp: 212, speed: 3.6, jump: 12.8, airJumps: 0, w: 56, h: 118, cooldown: { skill: 230, skill2: 300 },
    moves: {
      ...lights(7, 74, 10),
      skill: {
        name: 'Kuku Pancanaka', dur: 44,
        motion: [{ from: 0, to: 12, vx: 0 }, { from: 13, to: 21, vx: 10 }],
        hits: [{ from: 13, to: 23, x: 0, w: 82, y: -100, h: 62, dmg: 15, stun: 34, kb: [7, -4], knock: true, pierce: true }],
      },
      skill2: SEMENTARA,
      ulti: {
        name: 'Gada Rujakpala', dur: 74, armor: [0, 40], groundOnly: true,
        motion: [{ from: 0, to: 7, vx: 0 }, { from: 8, to: 8, vy: -8.6 }],
        hits: [{ from: 36, to: 41, x: -40, w: 150, y: -120, h: 130, dmg: 16, stun: 34, kb: [6, -9], knock: true }],
        shots: [{ at: 36, kind: 'wave' }],
      },
    },
    ai: { light: 70, skill: [50, 160], skill2: [0, 90], ulti: [0, 330], keep: 0 },
    stats: { kuat: 5, cepat: 2, tahan: 5 },
  },
  hanoman: {
    id: 'hanoman', name: 'Hanoman', title: 'Kera putih putra angin', color: '#D94A4A',
    trait: 'Paling lincah, bisa loncat dua kali',
    hp: 184, speed: 5.8, jump: 13.8, airJumps: 1, w: 42, h: 98, cooldown: { skill: 190, skill2: 300 },
    moves: {
      ...lights(6, 62),
      skill: {
        name: 'Tendangan Angin', dur: 38,
        motion: [{ from: 5, to: 27, vx: 9.5, vy: -0.6, float: true }],
        hits: [
          { from: 6, to: 21, x: -30, w: 86, y: -85, h: 70, dmg: 4, stun: 16, kb: [7, -1], every: 8 },
          { from: 22, to: 28, x: -20, w: 84, y: -90, h: 76, dmg: 7, stun: 26, kb: [9, -6], knock: true },
        ],
      },
      skill2: SEMENTARA,
      ulti: {
        name: 'Api Alengka', dur: 84, inv: [0, 14], armor: [14, 72], steer: 6.5,
        hits: [
          { from: 14, to: 63, x: -78, w: 156, y: -120, h: 130, dmg: 5, stun: 14, kb: [1.5, -1], every: 10 },
          { from: 64, to: 72, x: -90, w: 180, y: -125, h: 135, dmg: 9, stun: 30, kb: [10, -8], knock: true },
        ],
      },
    },
    ai: { light: 58, skill: [50, 210], skill2: [0, 90], ulti: [0, 150], keep: 0 },
    stats: { kuat: 3, cepat: 5, tahan: 3 },
  },
  rahwana: {
    id: 'rahwana', name: 'Rahwana', title: 'Raja raksasa Alengka', color: '#8A3FC0',
    trait: 'Pancasona: bangkit lagi sekali tiap laga',
    hp: 140, speed: 3.8, jump: 12.8, airJumps: 0, revive: { name: 'Pancasona', hp: 0.25 }, w: 56, h: 118, cooldown: { skill: 260, skill2: 300 },
    moves: {
      ...lights(7, 84, 8),
      skill: {
        name: 'Pedang Candrasa', dur: 48,
        motion: [{ from: 0, to: 10, vx: 0 }, { from: 11, to: 17, vx: 8 }, { from: 25, to: 31, vx: 8 }],
        hits: [
          { from: 12, to: 17, x: -5, w: 108, y: -125, h: 115, dmg: 5, stun: 24, kb: [3, 0] },
          { from: 27, to: 33, x: -5, w: 112, y: -140, h: 125, dmg: 8, stun: 30, kb: [8, -8], knock: true },
        ],
      },
      // Sepuluh wajah melesat satu per satu dan membelok ke arah lawan
      skill2: SEMENTARA,
      ulti: {
        name: 'Dasamuka', dur: 98, hits: [], inv: [0, 26], armor: [26, 80], motion: [{ from: 0, to: 80, vx: 0, vy: 0, float: true }],
        shots: Array.from({ length: 10 }, (_, n) => ({ at: 30 + n * 5, kind: 'muka' as const })),
      },
    },
    ai: { light: 80, skill: [50, 190], skill2: [0, 90], ulti: [60, 330], keep: 0 },
    stats: { kuat: 5, cepat: 2, tahan: 4 },
  },
  karna: {
    id: 'karna', name: 'Karna', title: 'Putra Dewa Surya', color: '#F2722B',
    trait: 'Baju zirah: damage yang diterima berkurang',
    hp: 142, speed: 4.5, jump: 13.2, airJumps: 0, shield: 0.8, w: 44, h: 104, cooldown: { skill: 135, skill2: 300 },
    moves: {
      ...lights(5, 64),
      skill: { name: 'Panah Surya', dur: 38, hits: [], shots: [{ at: 17, kind: 'surya' }] },
      // Satu tembakan maut: bidikan lama, tetapi paling sakit
      skill2: SEMENTARA,
      ulti: { name: 'Kunta Wijayadanu', dur: 80, hits: [], inv: [0, 24], motion: [{ from: 0, to: 52, vx: 0, vy: 0, float: true }], shots: [{ at: 42, kind: 'kunta' }] },
    },
    ai: { light: 60, skill: [120, 700], skill2: [0, 90], ulti: [110, 800], keep: 230 },
    stats: { kuat: 4, cepat: 3, tahan: 4 },
  },
}

export const HERO_LIST = Object.values(HEROES)
