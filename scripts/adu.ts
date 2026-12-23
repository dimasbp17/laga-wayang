/**
 * Adu komputer lawan komputer untuk memeriksa keseimbangan pahlawan: `pnpm adu [laga per pasangan] [mudah|sedang|sulit]`.
 * Tiap pahlawan sebaiknya menang 40–60% secara keseluruhan.
 */
import { LEVELS, newMind, think } from '../src/core/ai.ts'
import { HERO_LIST } from '../src/core/heroes.ts'
import { newMatch, step } from '../src/core/logic.ts'

const games = Number(process.argv[2]) || 40
const levels = LEVELS.filter((l) => !process.argv[3] || l.id === process.argv[3])
const rows: Record<string, Record<string, string>> = {}
for (const { id: level } of levels) {
  const score = new Map(HERO_LIST.map((h) => [h.id, { win: 0, all: 0 }]))
  for (const a of HERO_LIST)
    for (const b of HERO_LIST) {
      if (a === b) continue
      for (let n = 0; n < games; n++) {
        const w = newMatch(a.id, b.id)
        const minds = [newMind(), newMind()]
        while (w.phase !== 'over') step(w, [think(w, 0, level, minds[0]), think(w, 1, level, minds[1])])
        score.get(w.wins[0] > w.wins[1] ? a.id : b.id)!.win++
        score.get(a.id)!.all++
        score.get(b.id)!.all++
      }
    }
  for (const [id, s] of score) (rows[id] ??= {})[level] = `${Math.round((s.win / s.all) * 100)}%`
}
console.table(rows)
