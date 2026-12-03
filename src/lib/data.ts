import config from "../../site.config.json"
import raw from "@/data/enchants.json"

import type { Enchant, Item, SiteData } from "./types"

const data = raw as unknown as SiteData

/** The enchanter's name in the game: the page's title. */
export const CHARACTER: string = config.character

export const ENCHANTS: readonly Enchant[] = data.enchants
export const ITEMS: Readonly<Record<string, Item>> = data.items

const BY_ID = new Map(ENCHANTS.map((e) => [e.id, e]))

export function enchantById(id: number | null): Enchant | null {
  return id === null ? null : (BY_ID.get(id) ?? null)
}

export function isKnownEnchant(id: number): boolean {
  return BY_ID.has(id)
}

/** The list shows one at a time: the enchants the enchanter knows, or those WoW Forever players
 *  already have and the enchanter not ("Нет"). */
export const VIEWS = ["learned", "missing"] as const
export type View = (typeof VIEWS)[number]

export function viewOf(enchant: Enchant): View {
  return enchant.learned ? "learned" : "missing"
}

export const VIEW_COUNTS: Readonly<Record<View, number>> = {
  learned: ENCHANTS.filter((e) => viewOf(e) === "learned").length,
  missing: ENCHANTS.filter((e) => viewOf(e) === "missing").length,
}
