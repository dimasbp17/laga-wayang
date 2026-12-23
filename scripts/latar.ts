/** Membuat gambar latar arena (SVG) di `src/art/latar/`: `pnpm latar`. Ubah adegannya di `scripts/latar/`, bukan SVG-nya. */
import { writeFileSync } from 'node:fs'
import { candi } from './latar/candi.ts'
import { keraton } from './latar/keraton.ts'
import { padepokan } from './latar/padepokan.ts'
import { pesisir } from './latar/pesisir.ts'

for (const [nama, buat] of Object.entries({ pesisir, padepokan, candi, keraton })) {
  const svg = buat()
  writeFileSync(new URL(`../src/art/latar/${nama}.svg`, import.meta.url), svg)
  console.log(`${nama}.svg ${Math.round(svg.length / 1024)} KB`)
}
