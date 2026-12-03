// Short names and one-line effects of enchants, and their place in the list: the same stat
// together, the strongest first. Works on Wowhead's texts in English and Russian.

import type { Lang, Slot } from "../src/lib/types.ts"

// The slot by the English name, as Enchantoo tells it when the game gives no category (NAME_SLOT
// in its Catalog.lua). "2H Weapon" goes before "Weapon".
const NAME_SLOTS: readonly [RegExp, Slot][] = [
  [/^Enchant 2H Weapon\b/, "WEAPON2H"],
  [/^Enchant Weapon\b/, "WEAPON"],
  [/^Enchant Chest\b/, "CHEST"],
  [/^Enchant Bracer\b/, "BRACER"],
  [/^Enchant Gloves\b/, "GLOVES"],
  [/^Enchant Boots\b/, "BOOTS"],
  [/^Enchant Cloak\b/, "CLOAK"],
  [/^Enchant Shield\b/, "SHIELD"],
  [/^Enchant Necklace\b/, "NECK"],
  [/^Enchant Off-Hand\b/, "OFFHAND"],
]

/** "Enchant 2H Weapon - Lesser Spirit" → WEAPON2H; OTHER for a name of no slot. */
export function slotOfName(nameEn: string): Slot {
  return NAME_SLOTS.find(([re]) => re.test(nameEn))?.[1] ?? "OTHER"
}

const EN_PREFIX = /^Enchant .+? - /
// Wowhead names one enchant in Russian as its recipe: "Формула: зачаровывание щита: малый блок".
const RU_PREFIX = /^(?:Чары для|Формула: зачаровывание) .+?(?::\s*|\s+[-–—]\s+)/

export function capitalize(s: string): string {
  return s.charAt(0).toLocaleUpperCase() + s.slice(1)
}

/** "Enchant Gloves - Greater Agility" → "Greater Agility"; "Чары для перчаток: ловкость III" →
 *  "Ловкость III". A Russian name Wowhead has only in English loses its English prefix. */
export function shortName(name: string): string {
  const rest = name.replace(RU_PREFIX, "").replace(EN_PREFIX, "").trim()
  return capitalize(rest === "" ? name : rest)
}

/** An effect as a line for the list. A plain "stat by N" also tells the stat and the amount. */
export interface Effect {
  text: string
  /** The (first) stat as the line names it ("Agility", "Ловкость"); null when not plain. */
  stat: string | null
  amount: number | null
}

const NONE: Effect = { text: "", stat: null, amount: null }

// --- English ---------------------------------------------------------------------------------

const EN_LEAD =
  /^(?:permanently )?enchant (?:a |an )?(?:pair of |piece of )?.+? (?:to|so that|so) (?:it |they )?/i
const EN_PLAIN: RegExp[] = [
  // to give +5 Spirit / to grant +2 to all stats / to add 65 Spell Power / to give 30 additional armor
  /^(?:give|grant|add) \+?(?<n>\d+)(?<pct>%?) (?:to )?(?:additional )?(?<stat>[^\d]+)$/i,
  // to increase the Stamina of the wearer by 2 / so they increase the wearer's Agility by 3
  /^increases? (?:the )?(?:wearer's |its )?(?<stat>[^\d]+?)(?: of the (?:wearer|bearer))? by (?:up to )?(?<n>\d+)(?<pct>%?)$/i,
  // so that the defense skill of the wearer is increased by 3
  /^(?:the )?(?<stat>[^\d]+?) of the wearer is increased by (?<n>\d+)(?<pct>%?)$/i,
  // to grant a +1% attack and casting speed bonus
  /^grant a \+?(?<n>\d+)(?<pct>%?) (?<stat>[^\d]+?) bonus$/i,
]
const EN_TWO: RegExp[] = [
  // to increase healing by up to 11 and spell damage by up to 4
  /^increase (?<s1>[^\d]+?) by (?:up to )?(?<n1>\d+) and (?<s2>[^\d]+?) by (?:up to )?(?<n2>\d+)$/i,
  // to add 6 to intellect and 5 to spirit
  /^add (?<n1>\d+) to (?<s1>[^\d]+?) and (?<n2>\d+) to (?<s2>[^\d]+)$/i,
]
const EN_DAMAGE =
  /^do \+?(?<n>\d+) (?:additional )?(?:points? of )?damage(?<rest>[^\d]*)$/i
const EN_MANA = /^restore (?<n>\d+) mana every 5 seconds$/i

/** One name for a stat however the description words it: "Fire Resistance", "Defense",
 *  "Healing" for "the wearer's healing spells" and "the effects of your healing spells". */
function enStat(stat: string): string {
  return capitalize(
    stat
      .trim()
      .replace(/^resistance to all schools of magic$/i, "all resistances")
      .replace(
        /^resistance to (\S+)$/i,
        (_, school: string) => `${capitalize(school)} Resistance`
      )
      .replace(/^defense skill$/i, "Defense")
      .replace(
        /^(?:the )?(?:wearer's |effects of your )?(healing|damage) spells$/i,
        "$1"
      )
  )
}

function effectEn(desc: string): Effect {
  const lead = EN_LEAD.exec(desc)
  if (!lead) return { text: desc, stat: null, amount: null }
  const rest = desc.slice(lead[0].length)
  const sentence = rest.replace(/\.$/, "")
  for (const re of EN_PLAIN) {
    const m = re.exec(sentence)?.groups
    if (m) {
      const stat = enStat(m.stat)
      return {
        text: `+${Number(m.n)}${m.pct} ${stat}`,
        stat,
        amount: Number(m.n),
      }
    }
  }
  for (const re of EN_TWO) {
    const m = re.exec(sentence)?.groups
    if (m) {
      const [s1, s2] = [enStat(m.s1), enStat(m.s2)]
      return {
        text: `+${Number(m.n1)} ${s1}, +${Number(m.n2)} ${s2}`,
        stat: s1,
        amount: Number(m.n1),
      }
    }
  }
  const dmg = EN_DAMAGE.exec(sentence)?.groups
  if (dmg) {
    const stat = `Damage${dmg.rest}`
    return { text: `+${Number(dmg.n)} ${stat}`, stat, amount: Number(dmg.n) }
  }
  const mana = EN_MANA.exec(sentence)?.groups
  if (mana)
    return {
      text: `+${Number(mana.n)} Mana every 5 sec`,
      stat: "Mana every 5 sec",
      amount: Number(mana.n),
    }
  return { text: capitalize(rest), stat: null, amount: null }
}

// --- Russian ---------------------------------------------------------------------------------

// "Применяет к наручам чары, …", "Наложение на щит чар, …"; Wowhead has a broken "нР" once.
const RU_LEAD = /^(?:Обучение наложению|Наложение|Применяет)\S*\s.+? чары?, /
const RU_PLAIN =
  /^(?:повышающ|увеличивающ|укрепляющ|усиливающ)(?:ие|их) (?<stat>[^\d]+?) (?:максимум )?на (?<n>\d+)(?<pct>%?)(?: ед\.?)?\.?$/
const RU_TWO =
  /^(?:повышающ|увеличивающ)(?:ие|их) (?<s1>[^\d]+?) (?:максимум )?на (?<n1>\d+)(?<p1>%?), а (?<s2>[^\d]+?)(?: [–-])? (?:максимум )?на (?<n2>\d+)(?<p2>%?)(?: ед\.?)?\.?$/
const RU_MANA = /^восполняющ(?:ие|их) (?<n>\d+) ед\. маны раз в 5 сек\.?$/
// After "повышающие" the stat is in the accusative: "силу", "броню".
const RU_NOMINATIVE: Record<string, string> = { силу: "сила", броню: "броня" }
// A description that is not a plain stat goes on from "…чары, " with participles about the
// enchantment: as a line of its own they read as verbs ("[чары] восполняют…").
const RU_VERBS: Record<string, string> = {
  восполняющие: "восполняют",
  восполняющих: "восполняют",
  дающие: "дают",
  дающих: "дают",
  поглощающие: "поглощают",
  поглощающих: "поглощают",
  позволяющие: "позволяют",
  позволяющих: "позволяют",
  повышающие: "повышают",
  повышающих: "повышают",
  способные: "способны",
  способных: "способны",
  увеличивающие: "увеличивают",
  увеличивающих: "увеличивают",
  укрепляющие: "укрепляют",
  укрепляющих: "укрепляют",
  усиливающие: "усиливают",
  усиливающих: "усиливают",
}

const quotes = (s: string) => s.replace(/"([^"]*)"/g, "«$1»")

function ruStat(stat: string): string {
  return quotes(
    stat
      .trim()
      .split(" ")
      .map((w) => RU_NOMINATIVE[w] ?? w)
      .join(" ")
      .replace(/^наносимый (\S+) урон$/, "урон по $1")
      .replace(/^наносимый урон$/, "урон")
  )
}

function effectRu(desc: string): Effect {
  const lead = RU_LEAD.exec(desc)
  if (!lead) return { text: quotes(desc), stat: null, amount: null }
  const rest = desc.slice(lead[0].length)
  const m = RU_PLAIN.exec(rest)?.groups
  if (m) {
    const stat = capitalize(ruStat(m.stat))
    return {
      text: `${stat} +${Number(m.n)}${m.pct}`,
      stat,
      amount: Number(m.n),
    }
  }
  const two = RU_TWO.exec(rest)?.groups
  if (two) {
    const s1 = capitalize(ruStat(two.s1))
    const text = `${s1} +${Number(two.n1)}${two.p1}, ${ruStat(two.s2)} +${Number(two.n2)}${two.p2}`
    return { text, stat: s1, amount: Number(two.n1) }
  }
  const mana = RU_MANA.exec(rest)?.groups
  if (mana)
    return {
      text: `Мана +${Number(mana.n)} раз в 5 сек`,
      stat: "Мана",
      amount: Number(mana.n),
    }
  const verbs = rest
    .replace(/^которые\s+/, "")
    .split(" ")
    .map((w) => RU_VERBS[w] ?? w)
    .join(" ")
  return { text: capitalize(quotes(verbs)), stat: null, amount: null }
}

/** The effect of an enchant from its description, in the description's language. */
export function effectOf(desc: string, lang: Lang): Effect {
  const text = desc.trim()
  if (text === "") return NONE
  return lang === "en" ? effectEn(text) : effectRu(text)
}

// --- Place in the list -----------------------------------------------------------------------

// Version words of English names, weakest to strongest; a name without one sits in the middle.
const TIERS: Record<string, number> = {
  inferior: 1,
  minor: 2,
  lesser: 3,
  greater: 5,
  advanced: 5,
  superior: 6,
  major: 7,
  mighty: 8,
}
const BASE_TIER = 4

function withoutTier(shortEn: string): { rest: string; tier: number } {
  const words = shortEn.split(" ")
  const tier = TIERS[words[0].toLowerCase()]
  return tier === undefined || words.length < 2
    ? { rest: shortEn, tier: BASE_TIER }
    : { rest: words.slice(1).join(" "), tier }
}

export interface Placement {
  /** Enchants of one slot with the same group are versions of one effect. */
  group: string
  /** The label the group is sorted by, per language. */
  label: Record<Lang, string>
  /** Higher is stronger within the group. */
  rank: number
}

/** Where an enchant goes in the list, from its English and Russian short names and effects:
 *  versions of one stat share a group ("+3 Defense skill" and "+7 Defense" too), ranked by the
 *  amount; enchants without a plain stat group by name, ranked by its version word. */
export function placementOf(
  short: Record<Lang, string>,
  effect: Record<Lang, Effect>
): Placement {
  const { rest, tier } = withoutTier(short.en)
  const en = effect.en
  return {
    group:
      en.stat !== null
        ? `stat:${en.stat.toLowerCase().replace(/ skill$/, "")}`
        : `name:${rest.toLowerCase()}`,
    label: { en: en.stat ?? rest, ru: effect.ru.stat ?? short.ru },
    rank: en.amount !== null ? 1000 + en.amount : tier,
  }
}
