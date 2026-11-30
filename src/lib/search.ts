// Search over enchants in both languages at once: names, effects, descriptions, slots, and the
// slang players write in whispers (the word lists of Enchantoo's Recognize.lua). Every word of
// the query must match; a word matches the start of a word in the texts. Text typed with the
// other keyboard layout is retried ("kjdrjcnm" → "ловкость").

import { SLOT_LABELS } from "./i18n"
import type { Enchant, Slot } from "./types"

/** Lowercase, ё → е, no punctuation ("+10" → "10"): typed text and the data compare alike. */
export function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/ё/g, "е")
    .replace(/[^\p{L}\p{N}%]+/gu, " ")
    .trim()
}

// Keys of the English and the Russian layout, in the same places.
const LATIN_KEYS = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`{}:\"<>~"
const CYRILLIC_KEYS = "йцукенгшщзхъфывапролджэячсмитьбюёхъжэбюё"

/** The text as if typed with the other layout; null when it mixes both alphabets or has none. */
export function switchLayout(text: string): string | null {
  const lower = text.toLowerCase()
  const latin = /[a-z]/.test(lower)
  const cyrillic = /[а-яё]/.test(lower)
  if (latin === cyrillic) return null
  const [from, to] = latin
    ? [LATIN_KEYS, CYRILLIC_KEYS]
    : [CYRILLIC_KEYS, LATIN_KEYS]
  return [...lower]
    .map((c) => {
      const i = from.indexOf(c)
      return i >= 0 ? to[i] : c
    })
    .join("")
}

interface Alias {
  /** "=word" matches only the whole word; other words match by their start ("перчат" — "перчатки"). */
  words: string[]
  slot?: Slot
  /** Word starts to look for in the texts instead. */
  terms?: string[]
}

const ALIASES: Alias[] = [
  { slot: "WEAPON2H", words: ["=2h", "2hand", "twohand", "=2х", "двуруч"] },
  {
    slot: "WEAPON",
    words: [
      "weapon",
      "=wep",
      "=weap",
      "=1h",
      "оружи",
      "=пуха",
      "=пуху",
      "=пушка",
      "пушку",
      "одноруч",
    ],
  },
  { slot: "CHEST", words: ["chest", "=robe", "груд", "нагрудн", "=чест"] },
  {
    slot: "BRACER",
    words: ["bracer", "wrist", "наруч", "браслет", "=брасы", "=брас"],
  },
  { slot: "GLOVES", words: ["glove", "=hands", "перчат", "=перчи", "=перч"] },
  {
    slot: "BOOTS",
    words: ["boot", "=feet", "сапог", "=боты", "ботин", "обув"],
  },
  { slot: "CLOAK", words: ["cloak", "=cape", "плащ", "=клок"] },
  { slot: "SHIELD", words: ["shield", "=щит", "=щите", "=щита"] },
  {
    slot: "NECK",
    words: ["neck", "amulet", "=шея", "=шею", "амулет", "ожерел"],
  },
  { slot: "OFFHAND", words: ["offhand", "оффхенд", "=офхенд"] },
  { terms: ["agility"], words: ["agi", "ловк", "агил"] },
  {
    terms: ["strength"],
    words: ["=str", "strength", "=сила", "=силу", "=силы", "=стр"],
  },
  { terms: ["stamina"], words: ["stam", "=sta", "вынос", "стам"] },
  {
    terms: ["intellect"],
    words: ["=int", "intel", "=инт", "=инта", "=инты", "интел"],
  },
  { terms: ["spirit"], words: ["spirit", "=spi", "=дух", "=духа", "спирит"] },
  {
    terms: ["spell"],
    words: ["=sp", "spellpower", "=спд", "=сп", "спелпав", "спеллпав"],
  },
  { terms: ["heal"], words: ["heal", "=хил", "хилл", "лечен"] },
  { terms: ["stats"], words: ["stats", "=stat", "=статы", "=статов", "=стат"] },
  { terms: ["speed"], words: ["speed", "=ms", "скорост", "=спид", "=бег"] },
  { terms: ["haste"], words: ["haste", "хаст"] },
  { terms: ["defense", "deflect"], words: ["defense", "=def", "защит"] },
  { terms: ["resist"], words: ["resist", "резист", "сопротив"] },
  { terms: ["absorb"], words: ["absorb"] },
  {
    terms: ["armor", "protection"],
    words: ["protection", "=armor", "брон", "армор"],
  },
  {
    terms: ["damage", "striking", "impact"],
    words: ["striking", "=dmg", "damage", "урон", "=дмг"],
  },
  { terms: ["mana"], words: ["mana", "=мана", "=маны"] },
  { terms: ["health"], words: ["health", "=hp", "=хп", "здоров"] },
  { terms: ["skinning"], words: ["skinn", "скинн", "свежев"] },
  { terms: ["mining"], words: ["mining", "горн"] },
  { terms: ["herb"], words: ["herbal", "травн"] },
  { terms: ["fishing"], words: ["fishing", "рыбал"] },
  { terms: ["wisdom"], words: ["wisdom", "мудр"] },
  {
    terms: ["crusader"],
    words: ["crusader", "=crus", "крусейд", "крусад", "крестонос", "=крус"],
  },
  { terms: ["lifestealing"], words: ["lifesteal", "вампир"] },
  { terms: ["revelation"], words: ["revelation", "откровен", "ревелейш"] },
  { terms: ["demonslaying"], words: ["demonslay", "демонобо"] },
  { terms: ["unholy"], words: ["unholy", "нечестив"] },
  { terms: ["fiery"], words: ["fiery", "огнен", "=фаер", "=фаери"] },
  { terms: ["icy"], words: ["=icy", "ледян"] },
  { terms: ["recovery"], words: ["recovery", "восстановл", "рековер"] },
  { terms: ["insight"], words: ["insight", "прозрен", "инсайт"] },
  { terms: ["minor"], words: ["minor", "минор"] },
  { terms: ["lesser"], words: ["lesser", "лессер", "лесер"] },
  { terms: ["greater"], words: ["greater", "грейтер"] },
  { terms: ["superior"], words: ["superior", "супериор"] },
  { terms: ["major"], words: ["major", "мажор"] },
]

/** A typed word against an alias word; a word being typed matches from its third letter. */
function aliasMatches(aliasWord: string, typed: string): boolean {
  if (aliasWord.startsWith("=")) return typed === aliasWord.slice(1)
  return (
    typed.startsWith(aliasWord) ||
    (typed.length >= 3 && aliasWord.startsWith(typed))
  )
}

interface Term {
  starts: string[]
  slots: Slot[]
}

function termsOf(query: string): Term[] {
  return normalize(query)
    .split(" ")
    .filter((word) => word !== "")
    .map((word) => {
      const term: Term = { starts: [word], slots: [] }
      for (const alias of ALIASES) {
        if (!alias.words.some((w) => aliasMatches(w, word))) continue
        if (alias.slot) term.slots.push(alias.slot)
        if (alias.terms) term.starts.push(...alias.terms)
      }
      return term
    })
}

export interface SearchIndex {
  entries: { id: number; slot: Slot; words: string[] }[]
}

export function buildIndex(enchants: readonly Enchant[]): SearchIndex {
  return {
    entries: enchants.map((e) => {
      const texts = [
        e.name,
        e.short,
        e.effect,
        e.desc,
        SLOT_LABELS[e.slot],
      ].flatMap((t) => [t.ru, t.en])
      return {
        id: e.id,
        slot: e.slot,
        words: [...new Set(normalize(texts.join(" ")).split(" "))],
      }
    }),
  }
}

function matching(index: SearchIndex, terms: Term[]): Set<number> {
  const ids = new Set<number>()
  for (const entry of index.entries) {
    const all = terms.every(
      (term) =>
        term.slots.includes(entry.slot) ||
        term.starts.some((s) => entry.words.some((w) => w.startsWith(s)))
    )
    if (all) ids.add(entry.id)
  }
  return ids
}

export interface SearchResult {
  /** The enchants found; null for an empty query (everything shows). */
  ids: Set<number> | null
  /** The query in the other layout, when only that found something. */
  switched: string | null
}

export function search(index: SearchIndex, query: string): SearchResult {
  const terms = termsOf(query)
  if (terms.length === 0) return { ids: null, switched: null }
  const ids = matching(index, terms)
  if (ids.size > 0) return { ids, switched: null }
  const other = switchLayout(query)
  if (other !== null) {
    const otherTerms = termsOf(other)
    const otherIds =
      otherTerms.length > 0 ? matching(index, otherTerms) : new Set<number>()
    if (otherIds.size > 0) return { ids: otherIds, switched: normalize(other) }
  }
  return { ids, switched: null }
}
