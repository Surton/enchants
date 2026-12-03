// What an import changed for a visitor, as the import prints it.

import type { SiteData } from "../src/lib/types.ts"

// Data from before "Нет" has no `learned`: everything there was learned.
const isLearned = (e: { learned?: boolean }) => e.learned !== false

/** Learned and forgotten enchants, changed reagents, enchants that came to "Нет" (Forever
 *  characters have them, the enchanter not) or left it. */
export function changes(old: SiteData | null, next: SiteData): string[] {
  if (!old) {
    const known = next.enchants.filter(isLearned).length
    return [
      `Первый импорт: ${known} чантов, в «Нет» ${next.enchants.length - known}.`,
    ]
  }
  const before = new Map(old.enchants.map((e) => [e.id, e]))
  const after = new Map(next.enchants.map((e) => [e.id, e]))
  const lines: string[] = []
  for (const e of next.enchants) {
    const was = before.get(e.id)
    if (!was || isLearned(was) !== isLearned(e))
      lines.push(
        isLearned(e)
          ? `+ ${e.name.en}${was ? " (был в «Нет»)" : ""}`
          : `+ в «Нет»: ${e.name.en}`
      )
    else if (JSON.stringify(was.reagents) !== JSON.stringify(e.reagents))
      lines.push(`~ ${e.name.en}: другие реагенты`)
  }
  for (const e of old.enchants) {
    if (!after.has(e.id))
      lines.push(isLearned(e) ? `− ${e.name.en}` : `− из «Нет»: ${e.name.en}`)
  }
  return lines
}
