// The site's data from the game's catalog and Wowhead's texts. English names and descriptions
// fall back to the game's (enUS client), Russian ones to English. The enchants the enchanter has
// not learned come from Wowhead's list instead: their slot by the English name.

import {
  LANGS,
  SLOTS,
  type Enchant,
  type Item,
  type Lang,
  type SiteData,
} from "../src/lib/types.ts"
import {
  effectOf,
  placementOf,
  shortName,
  slotOfName,
  type Effect,
  type Placement,
} from "./enchant-text.ts"
import type { ListedEnchant } from "./pages.ts"
import type { GameRecipe } from "./savedvars.ts"
import type { Cache } from "./wowhead.ts"

type Unordered = Omit<Enchant, "order">

interface Draft {
  enchant: Unordered
  placement: Placement
}

/** An enchant of Wowhead's list as if the game had described it: without a description, which
 *  comes from Wowhead anyway. */
function listedRecipe(e: ListedEnchant, cache: Cache): GameRecipe {
  return {
    id: e.id,
    name: e.name,
    desc: null,
    slot: slotOfName(cache.spell[e.id]?.en?.name ?? e.name),
    reagents: e.reagents,
  }
}

function draft(recipe: GameRecipe, cache: Cache, learned: boolean): Draft {
  const tip = cache.spell[recipe.id] ?? {}
  const nameEn = tip.en?.name ?? recipe.name
  const name = { en: nameEn, ru: tip.ru?.name ?? nameEn }
  const descEn = tip.en?.desc ?? recipe.desc ?? ""
  const desc = { en: descEn, ru: tip.ru?.desc ?? descEn }
  const short = { en: shortName(name.en), ru: shortName(name.ru) }
  const effects: Record<Lang, Effect> = {
    en: effectOf(desc.en, "en"),
    ru: effectOf(desc.ru, "ru"),
  }
  // A Russian description that is the English fallback reads as English.
  if (desc.ru === desc.en) effects.ru = effects.en
  return {
    enchant: {
      id: recipe.id,
      slot: recipe.slot,
      name,
      short,
      effect: { en: effects.en.text, ru: effects.ru.text },
      desc,
      icon: tip.en?.icon ?? tip.ru?.icon ?? null,
      reagents: recipe.reagents.map((r) => ({ item: r.item, qty: r.qty })),
      learned,
    },
    placement: placementOf(short, effects),
  }
}

/** The list in one language: slots as on the character sheet; inside a slot, the groups by
 *  their strongest version's label; inside a group, the strongest first. */
function ordered(drafts: Draft[], lang: Lang): Draft[] {
  const collator = new Intl.Collator(lang)
  const groups = new Map<string, Draft[]>()
  for (const d of drafts) {
    const key = `${d.enchant.slot}\u0000${d.placement.group}`
    groups.set(key, [...(groups.get(key) ?? []), d])
  }
  const sorted = [...groups.values()].map((members) =>
    [...members].sort(
      (a, b) =>
        b.placement.rank - a.placement.rank ||
        collator.compare(a.enchant.short[lang], b.enchant.short[lang]) ||
        a.enchant.id - b.enchant.id
    )
  )
  sorted.sort(
    (a, b) =>
      SLOTS.indexOf(a[0].enchant.slot) - SLOTS.indexOf(b[0].enchant.slot) ||
      collator.compare(
        a[0].placement.label[lang],
        b[0].placement.label[lang]
      ) ||
      a[0].placement.group.localeCompare(b[0].placement.group)
  )
  return sorted.flat()
}

/** recipes: the learned enchants; others: those Forever characters have and the enchanter not. */
export function buildSiteData(
  recipes: GameRecipe[],
  cache: Cache,
  others: readonly ListedEnchant[] = []
): SiteData {
  const drafts = [
    ...recipes.map((r) => draft(r, cache, true)),
    ...others.map((e) => draft(listedRecipe(e, cache), cache, false)),
  ]
  const position = new Map<number, Record<Lang, number>>()
  for (const lang of LANGS) {
    ordered(drafts, lang).forEach(({ enchant }, i) => {
      position.set(enchant.id, {
        ...(position.get(enchant.id) ?? { ru: 0, en: 0 }),
        [lang]: i,
      })
    })
  }
  const enchants: Enchant[] = drafts
    .map(({ enchant }) => ({
      ...enchant,
      order: position.get(enchant.id) ?? { ru: 0, en: 0 },
    }))
    .sort((a, b) => a.id - b.id)

  const items: Record<string, Item> = {}
  const itemIds = [
    ...new Set(enchants.flatMap((e) => e.reagents.map((r) => r.item))),
  ].sort((a, b) => a - b)
  for (const id of itemIds) {
    const tip = cache.item[id] ?? {}
    const en = tip.en?.name ?? `#${id}`
    items[id] = {
      name: { en, ru: tip.ru?.name ?? en },
      icon: tip.en?.icon ?? tip.ru?.icon ?? null,
      quality: tip.en?.quality ?? tip.ru?.quality ?? 1,
    }
  }
  return { enchants, items }
}

/** Every icon the data uses. */
export function iconsOf(data: SiteData): string[] {
  const icons = [
    ...data.enchants.map((e) => e.icon),
    ...Object.values(data.items).map((i) => i.icon),
  ]
  return [...new Set(icons.filter((i): i is string => i !== null))].sort()
}
