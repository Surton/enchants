// The site's data (src/data/enchants.json): written by `npm run import`, read by the page.

export const LANGS = ["ru", "en"] as const
export type Lang = (typeof LANGS)[number]

/** A text in each language of the site. */
export type Text = Record<Lang, string>

/** Enchant slots in the order of the character sheet: the order the site lists them in. */
export const SLOTS = [
  "NECK",
  "CLOAK",
  "CHEST",
  "BRACER",
  "GLOVES",
  "BOOTS",
  "WEAPON",
  "WEAPON2H",
  "SHIELD",
  "OFFHAND",
  "OTHER",
] as const
export type Slot = (typeof SLOTS)[number]

export interface Reagent {
  item: number
  qty: number
}

export interface Enchant {
  /** Spell ID: the recipe in the game and the spell page on Wowhead. */
  id: number
  slot: Slot
  /** Full name: "Enchant Gloves - Greater Agility" / "Чары для перчаток: ловкость III". */
  name: Text
  /** The name without its slot part: "Greater Agility" / "Ловкость III". */
  short: Text
  /** What it gives, in short: "+10 Agility" / "Ловкость +10"; else the description's gist. */
  effect: Text
  /** The full description. */
  desc: Text
  /** Wowhead icon name: public/icons/<icon>.jpg. */
  icon: string | null
  /** Place in the list per language: slot by slot, one stat together, the strongest first. */
  order: Record<Lang, number>
  reagents: Reagent[]
  /** The enchanter knows it. false: Forever characters already have it, the enchanter not yet. */
  learned: boolean
}

export interface Item {
  name: Text
  icon: string | null
  /** 0 poor … 5 legendary: the colour of the name in the game. */
  quality: number
}

export interface SiteData {
  enchants: Enchant[]
  /** Reagents by item ID. */
  items: Record<string, Item>
}
