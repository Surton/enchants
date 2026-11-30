// The enchanting catalog as Enchantoo keeps it in the character's SavedVariables
// (EnchantooCharDB.catalog, written by Catalog.Scan in the addon's Catalog.lua).

import { SLOTS, type Slot } from "../src/lib/types.ts"
import {
  luaList,
  parseSavedVariables,
  type LuaTable,
  type LuaValue,
} from "./lua.ts"

/** One learned enchant, as the game described it (enUS client). */
export interface GameRecipe {
  id: number
  name: string
  desc: string | null
  slot: Slot
  reagents: { item: number; qty: number }[]
}

function isTable(v: LuaValue | undefined): v is LuaTable {
  return typeof v === "object" && v !== null
}

function isSlot(v: LuaValue | undefined): v is Slot {
  return typeof v === "string" && (SLOTS as readonly string[]).includes(v)
}

/** The learned enchants in a character's Enchantoo.lua, by recipe ID. */
export function readCatalog(source: Uint8Array | string): GameRecipe[] {
  const db = parseSavedVariables(source).EnchantooCharDB
  const catalog = isTable(db) ? db.catalog : undefined
  const recipes = isTable(catalog) ? catalog.recipes : undefined
  if (!isTable(recipes)) {
    throw new Error(
      "There is no catalog in this file: open the Enchanting window in the game, then /reload."
    )
  }
  const out: GameRecipe[] = []
  for (const [key, rec] of Object.entries(recipes)) {
    if (!isTable(rec)) continue
    const id = typeof rec.id === "number" ? rec.id : Number(key)
    if (!Number.isInteger(id) || typeof rec.name !== "string") continue
    const reagents = isTable(rec.reagents)
      ? luaList(rec.reagents).flatMap((r) =>
          isTable(r) && typeof r.item === "number" && typeof r.qty === "number"
            ? [{ item: r.item, qty: r.qty }]
            : []
        )
      : []
    out.push({
      id,
      name: rec.name,
      desc: typeof rec.desc === "string" && rec.desc !== "" ? rec.desc : null,
      slot: isSlot(rec.slot) ? rec.slot : "OTHER",
      reagents,
    })
  }
  return out.sort((a, b) => a.id - b.id)
}
