/** Latar arena: SVG buatan `scripts/latar/` (jalankan `pnpm latar` setelah mengubahnya) + letak api & suasananya. */
import candi from './latar/candi.svg'
import keraton from './latar/keraton.svg'
import padepokan from './latar/padepokan.svg'
import pesisir from './latar/pesisir.svg'
import { LATAR } from './latar/ukuran'

export type ArenaId = 'keraton' | 'candi' | 'padepokan' | 'pesisir'
export interface ArenaArt {
  id: ArenaId
  name: string
  url: string
  /** Mulut anglo: x, y */
  flames: [number, number][]
  /** Yang beterbangan di udara */
  air?: 'daun' | 'kunang'
}
export const ARENAS: ArenaArt[] = [
  { id: 'keraton', name: 'Keraton Senja', url: keraton, flames: [[372.7, 359], [587.3, 359]] },
  { id: 'candi', name: 'Candi Malam', url: candi, flames: [[402.5, 325], [559, 325]], air: 'kunang' },
  { id: 'padepokan', name: 'Padepokan Bambu', url: padepokan, flames: [], air: 'daun' },
  { id: 'pesisir', name: 'Pantai Karang', url: pesisir, flames: [[88, 323], [873.6, 323]] },
]

const images = new Map<ArenaId, HTMLImageElement>()
/** Dimuat sekali di awal, jadi tidak ada permintaan jaringan saat bermain */
export const loadArenas = () => Promise.all(ARENAS.map(async ({ id, url }) => {
  const img = new Image()
  img.src = url
  await img.decode()
  images.set(id, img)
}))
export const drawArena = (c: CanvasRenderingContext2D, id: ArenaId) => c.drawImage(images.get(id)!, LATAR.x, LATAR.y, LATAR.w, LATAR.h)
