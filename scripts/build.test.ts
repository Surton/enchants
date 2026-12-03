import { describe, expect, it } from "vitest"

import { buildSiteData, iconsOf } from "./build.ts"
import type { ListedEnchant } from "./pages.ts"
import { readCatalog, type GameRecipe } from "./savedvars.ts"
import type { Cache } from "./wowhead.ts"

const recipe = (
  id: number,
  name: string,
  slot: GameRecipe["slot"],
  desc: string,
  items: number[] = []
): GameRecipe => ({
  id,
  name,
  desc,
  slot,
  reagents: items.map((item) => ({ item, qty: 2 })),
})

const RECIPES: GameRecipe[] = [
  recipe(
    13815,
    "Enchant Gloves - Agility",
    "GLOVES",
    "Permanently enchant gloves to grant +7 Agility.",
    [11176]
  ),
  recipe(
    20012,
    "Enchant Gloves - Greater Agility",
    "GLOVES",
    "Permanently enchant gloves to grant +10 Agility.",
    [16204]
  ),
  recipe(
    13887,
    "Enchant Gloves - Strength",
    "GLOVES",
    "Permanently enchant gloves to grant +7 Strength.",
    [11176]
  ),
  recipe(
    13644,
    "Enchant Boots - Lesser Stamina",
    "BOOTS",
    "Permanently enchant boots to give +4 Stamina.",
    [11083]
  ),
  recipe(
    7426,
    "Enchant Chest - Minor Absorption",
    "CHEST",
    "Enchant a piece of chest armor so it has a 2% chance.",
    []
  ),
]

const CACHE: Cache = {
  spell: {
    "20012": {
      en: {
        name: "Enchant Gloves - Greater Agility",
        icon: "inv_enchant_formulagood_01",
        quality: null,
        desc: "Permanently enchant gloves to grant +10 Agility.",
      },
      ru: {
        name: "Чары для перчаток: ловкость III",
        icon: "inv_enchant_formulagood_01",
        quality: null,
        desc: "Применяет к перчаткам чары, повышающие ловкость на 10.",
      },
    },
    "13887": {
      en: {
        name: "Enchant Gloves - Strength",
        icon: "spell_holy_greaterheal",
        quality: null,
        desc: "Permanently enchant gloves to grant +7 Strength.",
      },
      ru: {
        name: "Чары для перчаток: сила",
        icon: "spell_holy_greaterheal",
        quality: null,
        desc: "Применяет к перчаткам чары, повышающие силу на 7.",
      },
    },
    "13815": {
      en: {
        name: "Enchant Gloves - Agility",
        icon: "spell_holy_greaterheal",
        quality: null,
        desc: "Permanently enchant gloves to grant +7 Agility.",
      },
      ru: {
        name: "Чары для перчаток: ловкость",
        icon: "spell_holy_greaterheal",
        quality: null,
        desc: "Применяет к перчаткам чары, повышающие ловкость на 7.",
      },
    },
  },
  item: {
    "11176": {
      en: {
        name: "Dream Dust",
        icon: "inv_enchant_dustdream",
        quality: 1,
        desc: null,
      },
      ru: {
        name: "Сонная пыль",
        icon: "inv_enchant_dustdream",
        quality: 1,
        desc: null,
      },
    },
    "16204": {
      en: {
        name: "Illusion Dust",
        icon: "inv_enchant_dustillusion",
        quality: 1,
        desc: null,
      },
    },
  },
}

describe("buildSiteData", () => {
  const data = buildSiteData(RECIPES, CACHE)
  const byId = new Map(data.enchants.map((e) => [e.id, e]))

  it("takes names and effects from Wowhead in both languages", () => {
    const e = byId.get(20012)!
    expect(e.name).toEqual({
      en: "Enchant Gloves - Greater Agility",
      ru: "Чары для перчаток: ловкость III",
    })
    expect(e.short).toEqual({ en: "Greater Agility", ru: "Ловкость III" })
    expect(e.effect).toEqual({ en: "+10 Agility", ru: "Ловкость +10" })
    expect(e.icon).toBe("inv_enchant_formulagood_01")
    expect(e.reagents).toEqual([{ item: 16204, qty: 2 }])
  })

  it("falls back to the game's English when Wowhead has nothing", () => {
    const e = byId.get(13644)!
    expect(e.name).toEqual({
      en: "Enchant Boots - Lesser Stamina",
      ru: "Enchant Boots - Lesser Stamina",
    })
    expect(e.short.ru).toBe("Lesser Stamina")
    expect(e.effect).toEqual({ en: "+4 Stamina", ru: "+4 Stamina" })
    expect(e.icon).toBeNull()
  })

  it("orders slots as on the character sheet, one stat together, the strongest first", () => {
    const list = (lang: "en" | "ru") =>
      [...data.enchants]
        .sort((a, b) => a.order[lang] - b.order[lang])
        .map((e) => e.id)
    expect(list("en")).toEqual([7426, 20012, 13815, 13887, 13644])
    expect(list("ru")).toEqual([7426, 20012, 13815, 13887, 13644])
  })

  it("lists every reagent once, falling back to English and to the ID", () => {
    expect(Object.keys(data.items)).toEqual(["11083", "11176", "16204"])
    expect(data.items["11176"]).toEqual({
      name: { en: "Dream Dust", ru: "Сонная пыль" },
      icon: "inv_enchant_dustdream",
      quality: 1,
    })
    expect(data.items["16204"].name).toEqual({
      en: "Illusion Dust",
      ru: "Illusion Dust",
    })
    expect(data.items["11083"]).toEqual({
      name: { en: "#11083", ru: "#11083" },
      icon: null,
      quality: 1,
    })
  })

  it("names the icons to download", () => {
    expect(iconsOf(data)).toEqual([
      "inv_enchant_dustdream",
      "inv_enchant_dustillusion",
      "inv_enchant_formulagood_01",
      "spell_holy_greaterheal",
    ])
  })

  it("has only learned enchants without others", () => {
    expect(data.enchants.every((e) => e.learned)).toBe(true)
  })
})

describe("buildSiteData with the enchants the enchanter lacks", () => {
  const others: ListedEnchant[] = [
    {
      id: 13935,
      name: "Enchant Boots - Agility",
      reagents: [{ item: 11176, qty: 2 }],
    },
    {
      id: 20034,
      name: "Enchant Weapon - Crusader",
      reagents: [{ item: 14344, qty: 4 }],
    },
  ]
  const cache: Cache = {
    ...CACHE,
    spell: {
      ...CACHE.spell,
      "20034": {
        en: {
          name: "Enchant Weapon - Crusader",
          icon: "spell_holy_weaponmastery",
          quality: null,
          desc: "Permanently enchant a melee weapon so that often when attacking in melee it heals for 75 to 125 and increases Strength by 100 for 15 sec.",
        },
        ru: {
          name: "Чары для оружия: рыцарь",
          icon: "spell_holy_weaponmastery",
          quality: null,
          desc: null,
        },
      },
    },
  }
  const data = buildSiteData(RECIPES, cache, others)
  const byId = new Map(data.enchants.map((e) => [e.id, e]))

  it("marks them not learned and finds their slot by the English name", () => {
    expect(byId.get(13935)).toMatchObject({
      slot: "BOOTS",
      name: { en: "Enchant Boots - Agility", ru: "Enchant Boots - Agility" },
      reagents: [{ item: 11176, qty: 2 }],
      learned: false,
    })
    expect(byId.get(20034)).toMatchObject({
      slot: "WEAPON",
      name: { en: "Enchant Weapon - Crusader", ru: "Чары для оружия: рыцарь" },
      icon: "spell_holy_weaponmastery",
      learned: false,
    })
    expect(byId.get(20012)?.learned).toBe(true)
  })

  it("lists their reagents with the others", () => {
    expect(Object.keys(data.items)).toEqual([
      "11083",
      "11176",
      "14344",
      "16204",
    ])
  })

  it("puts them in the list's order with the learned ones", () => {
    const list = [...data.enchants]
      .sort((a, b) => a.order.en - b.order.en)
      .map((e) => e.id)
    expect(list).toEqual([7426, 20012, 13815, 13887, 13935, 13644, 20034])
  })
})

describe("readCatalog", () => {
  it("reads the recipes Enchantoo saved, skipping what is not a recipe", () => {
    const recipes = readCatalog(`
EnchantooCharDB = {
["catalog"] = {
["recipes"] = {
[13644] = {
["id"] = 13644,
["name"] = "Enchant Boots - Lesser Stamina",
["desc"] = "Permanently enchant boots to give +4 Stamina.",
["slot"] = "BOOTS",
["reagents"] = {
{
["item"] = 11083,
["qty"] = 2,
}, -- [1]
},
},
[1] = "junk",
[7426] = {
["name"] = "Enchant Chest - Minor Absorption",
["slot"] = "SOMETHING",
},
},
},
}
`)
    expect(recipes).toEqual([
      {
        id: 7426,
        name: "Enchant Chest - Minor Absorption",
        desc: null,
        slot: "OTHER",
        reagents: [],
      },
      {
        id: 13644,
        name: "Enchant Boots - Lesser Stamina",
        desc: "Permanently enchant boots to give +4 Stamina.",
        slot: "BOOTS",
        reagents: [{ item: 11083, qty: 2 }],
      },
    ])
  })

  it("says what to do when there is no catalog yet", () => {
    expect(() => readCatalog("EnchantooCharDB = { }")).toThrow(
      /open the Enchanting window/
    )
  })
})
