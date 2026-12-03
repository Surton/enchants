import { describe, expect, it } from "vitest"

import { buildIndex, normalize, search, switchLayout } from "./search"
import type { Enchant, Slot } from "./types"

function enchant(
  id: number,
  slot: Slot,
  en: string,
  ru: string,
  effectEn: string,
  effectRu: string
): Enchant {
  return {
    id,
    slot,
    name: { en, ru },
    short: {
      en: en.replace(/^Enchant .+? - /, ""),
      ru: ru.replace(/^Чары для .+?: /, ""),
    },
    effect: { en: effectEn, ru: effectRu },
    desc: { en: "", ru: "" },
    icon: null,
    order: { en: id, ru: id },
    reagents: [],
    learned: true,
  }
}

const ENCHANTS = [
  enchant(
    1,
    "GLOVES",
    "Enchant Gloves - Greater Agility",
    "Чары для перчаток: ловкость III",
    "+10 Agility",
    "Ловкость +10"
  ),
  enchant(
    2,
    "BOOTS",
    "Enchant Boots - Greater Agility",
    "Чары для обуви: ловкость IV",
    "+7 Agility",
    "Ловкость +7"
  ),
  enchant(
    3,
    "WEAPON",
    "Enchant Weapon - Crusader",
    "Чары для оружия: рыцарь",
    "Often heals",
    "Часто исцеляет"
  ),
  enchant(
    4,
    "GLOVES",
    "Enchant Gloves - Strength",
    "Чары для перчаток: сила",
    "+7 Strength",
    "Сила +7"
  ),
  enchant(
    5,
    "BRACER",
    "Enchant Bracer - Greater Spellpower",
    "Чары для наручей: сила заклинаний II",
    "+16 Spell power",
    "Сила заклинаний +16"
  ),
  enchant(
    6,
    "CHEST",
    "Enchant Chest - Greater Stamina",
    "Чары для нагрудника: большая выносливость",
    "+6 Stamina",
    "Выносливость +6"
  ),
]
const INDEX = buildIndex(ENCHANTS)
const found = (query: string) =>
  [...(search(INDEX, query).ids ?? [])].sort((a, b) => a - b)

describe("search", () => {
  it("shows everything for an empty query", () => {
    expect(search(INDEX, "  ").ids).toBeNull()
  })

  it("finds by either language whatever the page's language", () => {
    expect(found("agility")).toEqual([1, 2])
    expect(found("ловкость")).toEqual([1, 2])
    expect(found("Рыцарь")).toEqual([3])
  })

  it("needs every word, in any order, each from its start", () => {
    expect(found("ловк перчат")).toEqual([1])
    expect(found("перчатки сила")).toEqual([4])
    expect(found("agi 10")).toEqual([1])
    expect(found("+10")).toEqual([1])
    expect(found("gility")).toEqual([])
  })

  it("knows the slang of whispers", () => {
    expect(found("перчи")).toEqual([1, 4])
    expect(found("крусейдер")).toEqual([3])
    expect(found("агила")).toEqual([1, 2])
    expect(found("спд")).toEqual([5])
    expect(found("стам")).toEqual([6])
    expect(found("2h")).toEqual([])
  })

  it("matches the slot by its name in either language", () => {
    expect(found("сапоги")).toEqual([2])
    expect(found("boots")).toEqual([2])
  })

  it("treats ё as е", () => {
    const index = buildIndex([
      enchant(
        7,
        "SHIELD",
        "Enchant Shield - Spirit",
        "Чары для щита: дух",
        "",
        "Ещё дух"
      ),
    ])
    expect([...(search(index, "еще").ids ?? [])]).toEqual([7])
    expect([...(search(index, "ЕЩЁ").ids ?? [])]).toEqual([7])
  })

  it("retries a query typed with the other layout and says so", () => {
    expect(search(INDEX, "kjdrjcnm")).toEqual({
      ids: new Set([1, 2]),
      switched: "ловкость",
    })
    expect(search(INDEX, "фпшдшен")).toEqual({
      ids: new Set([1, 2]),
      switched: "agility",
    })
    expect(search(INDEX, "ловкость").switched).toBeNull()
  })
})

describe("normalize", () => {
  it("lowercases, folds ё, drops punctuation but keeps %", () => {
    expect(normalize("  +10 Ловкость, «ЁЖ» 4%! ")).toBe("10 ловкость еж 4%")
  })
})

describe("switchLayout", () => {
  it("maps keys both ways, the shifted ones too", () => {
    expect(switchLayout("ghbdtn")).toBe("привет")
    expect(switchLayout("руддщ")).toBe("hello")
    expect(switchLayout("J,hf,jnrf")).toBe("обработка")
  })

  it("leaves mixed and letterless text alone", () => {
    expect(switchLayout("agi ловк")).toBeNull()
    expect(switchLayout("+10")).toBeNull()
  })
})
